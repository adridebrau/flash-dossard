// Logique partagée entre le site (app.js, fiche.js) et le script de génération des fiches (scripts/build.js).
(function (root) {
  var MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  var MONTHS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var DAYS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];

  // Régions métropolitaines (utilisées par la recherche).
  var REGIONS = {
    IDF: { name: 'Île-de-France' },
    HDF: { name: 'Hauts-de-France' },
    NOR: { name: 'Normandie' },
    BRE: { name: 'Bretagne' },
    PDL: { name: 'Pays de la Loire' },
    CVL: { name: 'Centre-Val de Loire' },
    GES: { name: 'Grand Est' },
    BFC: { name: 'Bourgogne-Franche-Comté' },
    ARA: { name: 'Auvergne-Rhône-Alpes' },
    NAQ: { name: 'Nouvelle-Aquitaine' },
    OCC: { name: 'Occitanie' },
    PAC: { name: "Provence-Alpes-Côte d'Azur" },
    COR: { name: 'Corse' }
  };

  // R27 et R28 : le type d'alerte dépend du mécanisme ; inconnu = ouverture / clôture par défaut.
  var MECH = {
    bourse: { label: 'Bourse', alert: 'Dossard disponible', alertLong: 'Tu es prévenu dès qu’un dossard est mis en vente sur la bourse officielle.' },
    attente: { label: "Liste d'attente", alert: 'Ouverture / clôture', alertLong: "Tu es prévenu quand la liste d'attente ouvre et peu avant sa clôture." },
    transfert: { label: 'Transfert nominatif', alert: 'Ouverture / clôture', alertLong: 'Tu es prévenu quand la période de transfert ou la liste d’attente ouvre, et peu avant la date limite.' },
    inconnu: { label: 'À confirmer', alert: 'Ouverture / clôture', alertLong: 'Le fonctionnement de la revente n’est pas encore publié : tu es prévenu à son ouverture, et le type d’alerte sera précisé ensuite.' }
  };

  var DAY_MS = 86400000;

  function parse(iso) {
    if (!iso) return null;
    var p = iso.split('-');
    return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
  }
  function today(now) {
    var d = now || new Date();
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  }
  function fmtShort(iso) { var d = parse(iso); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; }
  function fmtFull(iso) { var d = parse(iso); return DAYS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }
  function fmtMonth(iso) { var d = parse(iso); return MONTHS_LONG[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }

  // Date de l'édition telle qu'on l'affiche : jour exact, ou mois seul si la date n'est pas publiée.
  function editionLabel(r) {
    if (r.approx) return fmtMonth(r.date) + ' (date à confirmer)';
    if (r.dateEnd) return fmtShort(r.date) + ' au ' + fmtFull(r.dateEnd);
    return fmtFull(r.date);
  }

  // Une course disparaît de la liste quand son édition est passée.
  function isPast(r, now) {
    var end = parse(r.dateEnd || r.date);
    if (r.approx) end = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)); // fin du mois
    return end < today(now);
  }

  // État de la revente officielle, d'après la fenêtre connue.
  function status(r, now) {
    var t = today(now);
    var o = parse(r.opens), c = parse(r.closes);
    if (c && c < t) return { code: 'closed', label: 'Revente fermée' };
    if (o && o > t) {
      var days = Math.round((o - t) / DAY_MS);
      return { code: 'soon', label: 'Ouvre le ' + fmtShort(r.opens) + (days <= 14 ? ' (J-' + days + ')' : '') };
    }
    if (o) return { code: 'open', label: c ? 'Ouverte jusqu’au ' + fmtShort(r.closes) : 'Ouverte' };
    return { code: 'unknown', label: 'Dates 2027 non publiées' };
  }

  function km(x) {
    if (x === 42.195) return 'Marathon';
    if (x === 21.1) return 'Semi';
    return String(x).replace('.', ',') + ' km';
  }

  var api = {
    MONTHS: MONTHS, REGIONS: REGIONS, MECH: MECH,
    parse: parse, today: today, fmtShort: fmtShort, fmtFull: fmtFull, fmtMonth: fmtMonth,
    editionLabel: editionLabel, isPast: isPast, status: status, km: km
  };
  if (typeof module !== 'undefined') module.exports = api; else root.FD = api;
})(this);
