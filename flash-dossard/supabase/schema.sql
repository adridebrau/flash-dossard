-- Flash Dossard : base de données Supabase (alertes et bourse d'échange, règles R9 à R12 et R29 à R36).
-- À exécuter une fois dans Supabase > SQL Editor, puis seed.sql, puis cron.sql.
-- Personne n'écrit directement dans les tables d'échange : tout passe par les fonctions ci-dessous,
-- qui appliquent la file d'attente, le délai de 24 h et le plafond de prix.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- Courses suivies par un utilisateur (alertes)
create table public.follows (
  user_id uuid not null references auth.users on delete cascade,
  race_slug text not null,
  push boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, race_slug)
);

-- Courses ouvertes à la bourse d'échange (R29). Rempli par seed.sql, généré depuis data.js.
create table public.exchange_races (
  slug text primary key,
  name text not null,
  distances numeric[] not null,
  deadline date,                       -- date limite de transfert (R35) ; null = pas encore publiée
  organizer_collects boolean not null default false, -- l'organisateur encaisse l'acheteur lui-même (R33)
  procedure text not null,
  url text not null
);

-- Demandes des acheteurs : la file (R32)
create table public.requests (
  id bigint generated always as identity primary key,
  buyer_id uuid not null default auth.uid() references auth.users on delete cascade,
  race_slug text not null references public.exchange_races,
  distance numeric not null,
  status text not null default 'waiting'
    check (status in ('waiting', 'proposed', 'matched', 'done', 'cancelled', 'expired', 'closed')),
  created_at timestamptz not null default now()
);
create unique index requests_one_active on public.requests (buyer_id, race_slug, distance)
  where status in ('waiting', 'proposed', 'matched');
create index requests_queue on public.requests (race_slug, distance, created_at) where status = 'waiting';

-- Dossards proposés par les vendeurs
create table public.offers (
  id bigint generated always as identity primary key,
  seller_id uuid not null default auth.uid() references auth.users on delete cascade,
  race_slug text not null references public.exchange_races,
  distance numeric not null,
  paid_price numeric(7, 2) not null check (paid_price >= 0),
  price numeric(7, 2) not null check (price >= 0),
  status text not null default 'open'
    check (status in ('open', 'proposed', 'matched', 'done', 'cancelled', 'closed')),
  request_id bigint references public.requests,
  proposed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint price_cap check (price <= paid_price)   -- R31
);
create index offers_open on public.offers (race_slug, distance, created_at) where status = 'open';

-- Signalements (R34)
create table public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null default auth.uid() references auth.users on delete cascade,
  offer_id bigint not null references public.offers,
  reason text not null check (char_length(reason) between 1 and 500),
  created_at timestamptz not null default now()
);

-- Comptes suspendus (R34), gérés à la main depuis le tableau de bord
create table public.suspended_users (
  user_id uuid primary key references auth.users on delete cascade,
  reason text,
  created_at timestamptz not null default now()
);

-- Emails à envoyer. La fonction send-emails les envoie via Brevo et remplit sent_at.
create table public.outbox (
  id bigint generated always as identity primary key,
  to_email text not null,
  template text not null,
  data jsonb not null default '{}',
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  error text
);

-- ---------------------------------------------------------------------------
-- Accès (Row Level Security) : chacun ne voit que ses propres lignes
-- ---------------------------------------------------------------------------
alter table public.follows enable row level security;
alter table public.exchange_races enable row level security;
alter table public.requests enable row level security;
alter table public.offers enable row level security;
alter table public.reports enable row level security;
alter table public.suspended_users enable row level security;
alter table public.outbox enable row level security;

create policy follows_own on public.follows for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy races_read on public.exchange_races for select to anon, authenticated using (true);
create policy requests_read_own on public.requests for select to authenticated using (buyer_id = auth.uid());
create policy offers_read_own on public.offers for select to authenticated using (seller_id = auth.uid());
-- Pas de policy d'écriture sur requests, offers, reports, outbox : seules les fonctions écrivent.

-- ---------------------------------------------------------------------------
-- Fonctions internes
-- ---------------------------------------------------------------------------

create function public._email(p_user uuid) returns text
language sql stable security definer set search_path = public, auth as $$
  select email from auth.users where id = p_user
$$;

create function public._mail(p_user uuid, p_template text, p_data jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.outbox (to_email, template, data) select public._email(p_user), p_template, p_data
$$;

create function public._check_user() returns uuid
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  if exists (select 1 from public.suspended_users where user_id = auth.uid()) then
    raise exception 'Compte suspendu';
  end if;
  return auth.uid();
end $$;

create function public._check_race(p_race text, p_distance numeric) returns public.exchange_races
language plpgsql stable security definer set search_path = public as $$
declare r public.exchange_races;
begin
  select * into r from public.exchange_races where slug = p_race;
  if not found then raise exception 'Cette course n''est pas ouverte à la bourse d''échange'; end if;
  if not (p_distance = any (r.distances)) then raise exception 'Distance inconnue pour cette course'; end if;
  if r.deadline is not null and current_date > r.deadline then
    raise exception 'La date limite de transfert est passée';
  end if;
  return r;
end $$;

-- Propose le dossard au premier de la file (R32). Ne fait rien s'il n'y a personne.
create function public._propose(p_offer bigint) returns void
language plpgsql security definer set search_path = public as $$
declare o public.offers; q public.requests;
begin
  select * into o from public.offers where id = p_offer and status = 'open' for update;
  if not found then return; end if;
  select * into q from public.requests
    where race_slug = o.race_slug and distance = o.distance and status = 'waiting' and buyer_id <> o.seller_id
    order by created_at, id limit 1 for update skip locked;
  if not found then return; end if;
  update public.requests set status = 'proposed' where id = q.id;
  update public.offers set status = 'proposed', request_id = q.id, proposed_at = now() where id = o.id;
  perform public._mail(q.buyer_id, 'proposition',
    jsonb_build_object('offer_id', o.id, 'race', (select name from public.exchange_races where slug = o.race_slug),
                       'distance', o.distance, 'price', o.price));
end $$;

-- Remet un dossard en circulation après un refus, une expiration ou une annulation de l'acheteur.
create function public._release(p_offer bigint, p_request_status text) returns void
language plpgsql security definer set search_path = public as $$
declare o public.offers;
begin
  select * into o from public.offers where id = p_offer for update;
  update public.requests set status = p_request_status where id = o.request_id;
  update public.offers set status = 'open', request_id = null, proposed_at = null where id = o.id;
  perform public._propose(o.id);
end $$;

-- ---------------------------------------------------------------------------
-- Fonctions appelées par le site (supabase.rpc)
-- ---------------------------------------------------------------------------

-- Céder un dossard
create function public.create_offer(p_race text, p_distance numeric, p_paid numeric, p_price numeric) returns bigint
language plpgsql security definer set search_path = public as $$
declare u uuid := public._check_user(); new_id bigint;
begin
  perform public._check_race(p_race, p_distance);
  if p_price > p_paid then raise exception 'Le prix ne peut pas dépasser le prix payé'; end if;
  insert into public.offers (seller_id, race_slug, distance, paid_price, price)
    values (u, p_race, p_distance, p_paid, p_price) returning id into new_id;
  perform public._propose(new_id);
  return new_id;
end $$;

-- Chercher un dossard (entrer dans la file)
create function public.create_request(p_race text, p_distance numeric) returns bigint
language plpgsql security definer set search_path = public as $$
declare u uuid := public._check_user(); new_id bigint; o_id bigint;
begin
  perform public._check_race(p_race, p_distance);
  insert into public.requests (buyer_id, race_slug, distance) values (u, p_race, p_distance) returning id into new_id;
  -- Un dossard attend peut-être déjà preneur
  select id into o_id from public.offers
    where race_slug = p_race and distance = p_distance and status = 'open' and seller_id <> u
    order by created_at, id limit 1;
  if o_id is not null then perform public._propose(o_id); end if;
  return new_id;
exception when unique_violation then
  raise exception 'Tu es déjà dans la file pour cette course et cette distance';
end $$;

-- L'acheteur accepte la proposition (R33)
create function public.accept_offer(p_offer bigint) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid := public._check_user(); o public.offers; q public.requests; r public.exchange_races;
begin
  select * into o from public.offers where id = p_offer and status = 'proposed' for update;
  if not found then raise exception 'Cette proposition n''est plus disponible'; end if;
  select * into q from public.requests where id = o.request_id;
  if q.buyer_id <> u then raise exception 'Cette proposition ne t''est pas adressée'; end if;
  if o.proposed_at < now() - interval '24 hours' then raise exception 'Le délai de 24 h est dépassé'; end if;
  select * into r from public.exchange_races where slug = o.race_slug;
  update public.offers set status = 'matched' where id = o.id;
  update public.requests set status = 'matched' where id = q.id;
  perform public._mail(o.seller_id, 'accord_vendeur', jsonb_build_object(
    'offer_id', o.id, 'race', r.name, 'distance', o.distance, 'price', o.price,
    'other_email', public._email(q.buyer_id), 'procedure', r.procedure, 'url', r.url,
    'deadline', r.deadline, 'organizer_collects', r.organizer_collects));
  perform public._mail(q.buyer_id, 'accord_acheteur', jsonb_build_object(
    'offer_id', o.id, 'race', r.name, 'distance', o.distance, 'price', o.price,
    'other_email', public._email(o.seller_id), 'procedure', r.procedure, 'url', r.url,
    'deadline', r.deadline, 'organizer_collects', r.organizer_collects));
end $$;

-- L'acheteur refuse : il sort de la file, le dossard passe au suivant
create function public.decline_offer(p_offer bigint) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid := public._check_user(); o public.offers;
begin
  select * into o from public.offers where id = p_offer and status = 'proposed';
  if not found or (select buyer_id from public.requests where id = o.request_id) <> u then
    raise exception 'Cette proposition ne t''est pas adressée';
  end if;
  perform public._release(o.id, 'cancelled');
end $$;

-- L'acheteur confirme avoir reçu l'inscription à son nom (R34)
create function public.confirm_received(p_offer bigint) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid := public._check_user(); o public.offers;
begin
  select * into o from public.offers where id = p_offer and status = 'matched';
  if not found or (select buyer_id from public.requests where id = o.request_id) <> u then
    raise exception 'Échange introuvable';
  end if;
  update public.offers set status = 'done' where id = o.id;
  update public.requests set status = 'done' where id = o.request_id;
  perform public._mail(o.seller_id, 'echange_termine', jsonb_build_object('offer_id', o.id));
end $$;

-- Le vendeur retire son dossard (tant qu'aucun accord n'est conclu)
create function public.cancel_offer(p_offer bigint) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid := public._check_user(); o public.offers;
begin
  select * into o from public.offers where id = p_offer and seller_id = u and status in ('open', 'proposed') for update;
  if not found then raise exception 'Dossard introuvable ou déjà attribué'; end if;
  update public.offers set status = 'cancelled', request_id = null, proposed_at = null where id = o.id;
  if o.status = 'proposed' then
    -- L'acheteur à qui il était proposé garde sa place et reçoit le prochain dossard disponible
    update public.requests set status = 'waiting' where id = o.request_id;
    perform public._propose(x.id) from (
      select id from public.offers
       where race_slug = o.race_slug and distance = o.distance and status = 'open'
       order by created_at, id limit 1) x;
  end if;
end $$;

-- L'acheteur quitte la file
create function public.cancel_request(p_request bigint) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid := public._check_user(); q public.requests; o_id bigint;
begin
  select * into q from public.requests where id = p_request and buyer_id = u and status in ('waiting', 'proposed') for update;
  if not found then raise exception 'Demande introuvable ou déjà conclue'; end if;
  if q.status = 'proposed' then
    select id into o_id from public.offers where request_id = q.id and status = 'proposed';
    perform public._release(o_id, 'cancelled');
  else
    update public.requests set status = 'cancelled' where id = q.id;
  end if;
end $$;

-- Signaler un échange qui n'a pas abouti (R34)
create function public.report_exchange(p_offer bigint, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid := public._check_user(); o public.offers;
begin
  select * into o from public.offers where id = p_offer and status in ('matched', 'done');
  if not found or (o.seller_id <> u and (select buyer_id from public.requests where id = o.request_id) <> u) then
    raise exception 'Échange introuvable';
  end if;
  insert into public.reports (reporter_id, offer_id, reason) values (u, p_offer, left(p_reason, 500));
end $$;

-- Tout ce qui concerne l'utilisateur connecté, avec l'email de l'autre partie une fois l'accord conclu
create function public.my_exchanges()
returns table (kind text, id bigint, offer_id bigint, race_slug text, distance numeric, price numeric,
               status text, proposed_at timestamptz, other_email text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select 'offer', o.id, o.id, o.race_slug, o.distance, o.price, o.status, o.proposed_at,
         case when o.status in ('matched', 'done') then public._email(q.buyer_id) end, o.created_at
    from public.offers o left join public.requests q on q.id = o.request_id
   where o.seller_id = auth.uid()
  union all
  select 'request', q.id, o.id, q.race_slug, q.distance, o.price, q.status, o.proposed_at,
         case when q.status in ('matched', 'done') then public._email(o.seller_id) end, q.created_at
    from public.requests q left join public.offers o on o.request_id = q.id and o.status in ('proposed', 'matched', 'done')
   where q.buyer_id = auth.uid()
  order by created_at desc
$$;

-- Compteurs publics affichés sur les fiches (aucune donnée personnelle)
create function public.exchange_stats()
returns table (race_slug text, distance numeric, offers_open bigint, buyers_waiting bigint)
language sql stable security definer set search_path = public as $$
  select r.slug, d.distance,
         (select count(*) from public.offers o where o.race_slug = r.slug and o.distance = d.distance and o.status in ('open', 'proposed')),
         (select count(*) from public.requests q where q.race_slug = r.slug and q.distance = d.distance and q.status = 'waiting')
    from public.exchange_races r cross join lateral unnest(r.distances) as d(distance)
$$;

-- ---------------------------------------------------------------------------
-- Tâche planifiée (voir cron.sql) : délai de 24 h (R32) et date limite (R35)
-- ---------------------------------------------------------------------------
create function public.run_housekeeping() returns void
language plpgsql security definer set search_path = public as $$
declare x record;
begin
  -- Propositions sans réponse depuis 24 h : l'acheteur perd sa place
  for x in select id, request_id from public.offers
            where status = 'proposed' and proposed_at < now() - interval '24 hours' loop
    perform public._mail((select buyer_id from public.requests where id = x.request_id), 'proposition_expiree',
      jsonb_build_object('offer_id', x.id));
    perform public._release(x.id, 'expired');
  end loop;
  -- Date limite de transfert passée : la bourse de la course ferme
  update public.offers o set status = 'closed'
    from public.exchange_races r
   where o.race_slug = r.slug and r.deadline < current_date and o.status in ('open', 'proposed');
  update public.requests q set status = 'closed'
    from public.exchange_races r
   where q.race_slug = r.slug and r.deadline < current_date and q.status in ('waiting', 'proposed');
end $$;

-- Les fonctions internes ne sont pas appelables depuis le site
revoke execute on function public._email, public._mail, public._check_user, public._check_race,
  public._propose, public._release, public.run_housekeeping from public, anon, authenticated;
revoke execute on function public.create_offer, public.create_request, public.accept_offer,
  public.decline_offer, public.confirm_received, public.cancel_offer, public.cancel_request,
  public.report_exchange, public.my_exchanges from public, anon;
grant execute on function public.create_offer, public.create_request, public.accept_offer,
  public.decline_offer, public.confirm_received, public.cancel_offer, public.cancel_request,
  public.report_exchange, public.my_exchanges to authenticated;
grant execute on function public.exchange_stats to anon, authenticated;
