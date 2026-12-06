-- Généré par scripts/build.js depuis data.js : ne pas modifier à la main.
insert into public.exchange_races (slug, name, distances, deadline, organizer_collects, procedure, url) values
  ('marseille-cassis', 'Marseille-Cassis', '{20}', null, false, 'Le cédant lance le transfert nominatif sur la plateforme officielle de vente et d''achat de dossards de la course, avec le nom et l''email de l''acheteur.', 'https://www.marseille-cassis.com/en/vente-achat-dossards'),
  ('saintelyon', 'SaintéLyon', '{80}', null, true, 'Le cédant ouvre son inscription depuis l''email de confirmation, choisit le transfert et saisit l''email de l''acheteur. L''acheteur reçoit un lien pour finaliser l''inscription au tarif en vigueur ; l''organisateur rembourse le cédant, moins les frais.', 'https://www.saintelyon.com'),
  ('semi-de-boulogne', 'Semi de Boulogne-Billancourt', '{21.1}', null, false, 'Le cédant utilise l''outil de transfert d''inscription depuis sa fiche personnelle sur Njuko, avec l''email de l''acheteur.', 'https://semi-marathonbb.fr')
on conflict (slug) do update set name = excluded.name, distances = excluded.distances, deadline = excluded.deadline,
  organizer_collects = excluded.organizer_collects, procedure = excluded.procedure, url = excluded.url;
delete from public.exchange_races where slug not in ('marseille-cassis', 'saintelyon', 'semi-de-boulogne')
  and slug not in (select race_slug from public.offers union select race_slug from public.requests);
