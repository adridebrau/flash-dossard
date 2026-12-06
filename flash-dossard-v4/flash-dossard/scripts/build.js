// Génère une fiche HTML statique par course (courses/<slug>/index.html), indexable par les moteurs (R8),
// ainsi que sitemap.xml et robots.txt.
// Usage : node scripts/build.js            (relance-le à chaque modification de data.js)
//         SITE_URL=https://flashdossard.fr node scripts/build.js   (ajoute les URL canoniques et le sitemap)
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const D = require(path.join(ROOT, 'data.js'));
const FD = require(path.join(ROOT, 'core.js'));
const SITE = (process.env.SITE_URL || '').replace(/\/$/, '');
const NOW = new Date();

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function windowText(r) {
  if (r.opens && r.closes) return 'Du ' + FD.fmtFull(r.opens) + ' au ' + FD.fmtFull(r.closes);
  if (r.opens) return 'À partir du ' + FD.fmtFull(r.opens) + ' (clôture non publiée)';
  return 'Non publiée pour 2027' + (r.lastWindow ? ' · ' + r.lastWindow : '');
}

function exchangePanel(r) {
  const x = r.exchange;
  if (!x) return '';
  const opts = x.distances.map((d) => '<option value="' + d + '">' + esc(FD.km(d)) + '</option>').join('');
  const distField = (id) => x.distances.length > 1
    ? '<label for="' + id + '">Distance</label><select id="' + id + '" name="distance">' + opts + '</select>'
    : '<input type="hidden" name="distance" value="' + x.distances[0] + '">';
  const pay = x.organizerCollects
    ? 'L’organisateur encaisse lui-même l’acheteur au tarif en vigueur et rembourse le vendeur : aucun argent ne passe entre vous.'
    : 'Le paiement se fait entre vous, hors du site, par virement ou Lydia, et seulement après que l’acheteur a reçu de l’organisateur la confirmation à son nom.';
  const priceFields = x.organizerCollects ? '' : `
        <label for="paid">Prix que tu as payé (€)</label>
        <input id="paid" name="paid" type="number" min="0" step="0.01" inputmode="decimal" required>
        <label for="price">Prix demandé (€), au maximum le prix payé</label>
        <input id="price" name="price" type="number" min="0" step="0.01" inputmode="decimal" required>`;
  return `
  <section class="panel" id="echange" data-collects="${x.organizerCollects}">
    <h2>Bourse d'échange entre coureurs</h2>
    <p>Le règlement de cette course autorise le transfert à une personne désignée. C'est gratuit : on propose chaque dossard au premier coureur de la file, qui a 24 h pour accepter, puis on vous met en contact.</p>
    <p class="note" id="exStats"></p>
    <p class="ex-who" id="exWho" hidden></p>
    <div class="ex-grid">
      <form class="ex-form" id="sellForm" novalidate>
        <h3>Je cède mon dossard</h3>
        ${distField('sellDist')}${priceFields}
        <label class="ex-mail" for="sellMail">Ton email</label>
        <input class="ex-mail" id="sellMail" name="email" type="email" autocomplete="email" required>
        <label class="check"><input type="checkbox" name="pledge" required> Je ferai le transfert par l’outil officiel de la course et je n’enverrai ni pièce d’identité, ni QR code, ni PPS.</label>
        <button type="submit">Déposer mon dossard</button>
      </form>
      <form class="ex-form" id="buyForm" novalidate>
        <h3>Je cherche un dossard</h3>
        ${distField('buyDist')}
        <label class="ex-mail" for="buyMail">Ton email</label>
        <input class="ex-mail" id="buyMail" name="email" type="email" autocomplete="email" required>
        <p class="note">Tu entres dans la file. Quand un dossard est déposé, il t’est proposé si tu es premier ; sans réponse sous 24 h, tu perds ta place.</p>
        <button type="submit">Entrer dans la file</button>
      </form>
    </div>
    <p class="form-error" id="exError" hidden></p>
    <p class="ex-msg" id="exMsg" hidden></p>
    <dl class="facts">
      <div><dt>Transfert</dt><dd>${esc(x.procedure)}</dd></div>
      <div><dt>Paiement</dt><dd>${esc(pay)}</dd></div>
      <div><dt>Date limite</dt><dd>${x.deadline ? esc(FD.fmtFull(x.deadline)) : 'Pas encore publiée pour 2027'}</dd></div>
    </dl>
  </section>
`;
}

function page(r) {
  const m = FD.MECH[r.mech];
  const st = FD.status(r, NOW);
  const title = r.name + ' : revente officielle de dossards | Flash Dossard';
  const desc = 'Course complète ? ' + r.name + ' (' + FD.editionLabel(r) + ') : ' + m.label.toLowerCase() + ', dates de revente et lien officiel. Flash Dossard te prévient au bon moment.';
  const canonical = SITE ? '<link rel="canonical" href="' + SITE + '/courses/' + r.slug + '/">' : '';
  const ld = {
    '@context': 'https://schema.org', '@type': 'SportsEvent', name: r.name,
    location: { '@type': 'Place', name: r.city, address: { '@type': 'PostalAddress', addressLocality: r.city, addressCountry: 'FR' } },
    url: r.url
  };
  if (!r.approx) { ld.startDate = r.date; if (r.dateEnd) ld.endDate = r.dateEnd; }

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${canonical}
<meta name="theme-color" content="#12140F">
<link rel="manifest" href="../../manifest.webmanifest">
<link rel="icon" href="../../icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,700;0,800;1,800&family=Inter:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="../../style.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body data-slug="${r.slug}">

<header class="topbar">
  <div class="wrap topbar-in">
    <a href="../../index.html" class="brand">
      <span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M13.5 2 L4.5 13.5 H11 L9.5 22 L19.5 9.5 H13 Z" fill="#12140F"/></svg></span>
      <span class="brand-name">Flash <span class="hl">Dossard</span></span>
    </a>
    <nav class="nav">
      <a href="../../index.html#courses">Les courses</a>
      <a href="../../compte.html">Mon espace</a>
      <a href="../../index.html#suivre-${r.slug}" class="nav-cta">Créer une alerte</a>
    </nav>
  </div>
</header>

<div class="wrap crumb"><a href="../../index.html#courses">← Toutes les courses</a></div>

<main class="wrap fiche">
  <div class="fiche-head">
    <h1>${esc(r.name)}</h1>
    <p>${esc(r.city)} (${esc(r.dept)}) · ${esc(FD.editionLabel(r))} · ${esc(r.type)} · ${esc(r.dist.map(FD.km).join(', '))}</p>
  </div>

  <section class="panel">
    <h2>Revente officielle</h2>
    <dl class="facts">
      <div><dt>Cession autorisée</dt><dd>Oui, uniquement par le canal officiel</dd></div>
      <div><dt>Mécanisme</dt><dd>${esc(r.mechLabel)}</dd></div>
      <div><dt>État</dt><dd><span class="pill pill-${st.code}" id="status">${esc(st.label)}</span></dd></div>
      <div><dt>Fenêtre de revente</dt><dd>${esc(windowText(r))}</dd></div>
      <div><dt>Date limite de cession</dt><dd>${r.closes ? esc(FD.fmtFull(r.closes)) : 'Non publiée'}</dd></div>
      <div><dt>Dossards détectés</dt><dd>${r.available == null ? 'Veille pas encore active' : esc(String(r.available))}</dd></div>
    </dl>
    <p style="margin-top:14px">${esc(r.procedure)}</p>
    <div class="cta-row">
      <a class="btn" href="${esc(r.url)}" target="_blank" rel="noopener">Aller sur ${esc(r.urlLabel)}</a>
      <a class="btn-ghost" href="../../index.html#suivre-${r.slug}">Suivre cette course</a>
    </div>
  </section>

${exchangePanel(r)}
  <section class="panel">
    <h2>Ton alerte : ${esc(m.alert.toLowerCase())}</h2>
    <p>${esc(m.alertLong)} Les alertes s'arrêtent à la date limite de cession.</p>
  </section>

  <section class="panel">
    <h2>Pourquoi on la suit</h2>
    <p>${esc(r.soldOut)} ${r.participants.toLocaleString('fr-FR')} participants en ${r.participantsYear} (Miles Republic).</p>
    <p class="note">Informations vérifiées le ${esc(FD.fmtFull(r.checked))}. Vérifie toujours sur le site officiel avant d'acheter.</p>
  </section>
</main>

<footer class="footer">
  <div class="wrap footer-in">
    <span>Flash Dossard ne vend aucun dossard et ne touche aucun paiement. Chaque lien mène à la revente officielle de la course.</span>
  </div>
</footer>

<script src="../../config.js"></script>
<script src="../../data.js"></script>
<script src="../../core.js"></script>
<script src="../../account.js"></script>
<script src="../../fiche.js"></script>
</body>
</html>
`;
}

let count = 0;
for (const r of D.races) {
  const dir = path.join(ROOT, 'courses', r.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page(r));
  count++;
}

// Courses ouvertes à la bourse d'échange : supabase/seed.sql (à exécuter après schema.sql, et après chaque changement)
const sq = (t) => (t == null ? 'null' : "'" + String(t).replace(/'/g, "''") + "'");
const ex = D.races.filter((r) => r.exchange);
fs.mkdirSync(path.join(ROOT, 'supabase'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'supabase', 'seed.sql'),
  '-- Généré par scripts/build.js depuis data.js : ne pas modifier à la main.\n' +
  'insert into public.exchange_races (slug, name, distances, deadline, organizer_collects, procedure, url) values\n' +
  ex.map((r) => '  (' + [sq(r.slug), sq(r.name), "'{" + r.exchange.distances.join(',') + "}'", sq(r.exchange.deadline), r.exchange.organizerCollects, sq(r.exchange.procedure), sq(r.url)].join(', ') + ')').join(',\n') +
  '\non conflict (slug) do update set name = excluded.name, distances = excluded.distances, deadline = excluded.deadline,\n' +
  '  organizer_collects = excluded.organizer_collects, procedure = excluded.procedure, url = excluded.url;\n' +
  'delete from public.exchange_races where slug not in (' + ex.map((r) => sq(r.slug)).join(', ') + ')\n' +
  '  and slug not in (select race_slug from public.offers union select race_slug from public.requests);\n');

if (SITE) {
  const urls = [SITE + '/'].concat(D.races.map((r) => SITE + '/courses/' + r.slug + '/'));
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'),
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => '  <url><loc>' + u + '</loc><lastmod>' + D.updated + '</lastmod></url>').join('\n') + '\n</urlset>\n');
  fs.writeFileSync(path.join(ROOT, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + SITE + '/sitemap.xml\n');
}

console.log(count + ' fiches générées' + (SITE ? ', sitemap.xml et robots.txt pour ' + SITE : ' (SITE_URL absent : pas de sitemap)'));
