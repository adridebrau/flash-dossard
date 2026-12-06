// Les 14 courses suivies par Flash Dossard (règles R21 à R28 du doc « Règles du MVP »).
// Données vérifiées à la main le 6 décembre 2026. C'est ce fichier que la veille mettra à jour.
//
// Champs d'une course :
//   slug          identifiant d'URL (fiche : courses/<slug>/)
//   name, city, dept, region   région = code de REGIONS dans core.js
//   type          'Route' ou 'Trail'
//   dist          distances en km (toutes les épreuves de l'événement, R21)
//   date          prochaine édition, AAAA-MM-JJ. Si approx = true, seul le mois est sûr (on met le 15).
//   dateEnd       dernier jour si l'événement dure plusieurs jours
//   participants, participantsYear   chiffre Miles Republic utilisé pour le classement (R23)
//   soldOut       preuve que la dernière édition était complète (R22c)
//   mech          'bourse' | 'attente' | 'transfert' | 'inconnu'  (R27 ; 'inconnu' = R28)
//   mechLabel     description courte du mécanisme officiel
//   procedure     ce que doit faire le coureur, en une ou deux phrases
//   opens, closes fenêtre de la revente pour la prochaine édition (AAAA-MM-JJ) ; null = pas encore publiée
//   lastWindow    fenêtre de l'édition précédente, à titre indicatif
//   url, urlLabel lien officiel vers lequel on redirige (R1 : on ne vend rien)
//   available     disponibilité détectée par la veille : null tant que la veille n'est pas branchée
//   exchange      bourse d'échange entre coureurs (R29 à R35), seulement si le règlement autorise le transfert
//                 à une personne désignée : { distances, organizerCollects, procedure, deadline }
//                 organizerCollects = l'organisateur encaisse l'acheteur et rembourse le vendeur (R33)
//   checked       date de dernière vérification humaine (R28)
var FD_DATA = {
  updated: '2026-12-06',
  races: [
    {
      slug: 'marathon-de-paris', name: 'Marathon de Paris', city: 'Paris', dept: '75', region: 'IDF',
      type: 'Route', dist: [42.195], date: '2027-04-04', approx: false,
      participants: 57430, participantsYear: 2026,
      soldOut: 'Dossards attribués par tirage au sort.',
      mech: 'attente', mechLabel: "Liste d'attente sur la plateforme officielle de revente",
      procedure: "Inscris-toi sur la liste d'attente de la plateforme officielle. Pas de nouveau tirage : les dossards libérés sont proposés aux inscrits de la liste.",
      opens: '2026-12-15', closes: null, lastWindow: null,
      url: 'https://www.asicsmarathondeparis.com', urlLabel: 'asicsmarathondeparis.com',
      available: null, checked: '2026-12-06'
    },
    {
      slug: 'semi-de-paris', name: 'Semi de Paris', city: 'Paris', dept: '75', region: 'IDF',
      type: 'Route', dist: [21.1], date: '2027-03-07', approx: false,
      participants: 50000, participantsYear: 2026,
      soldOut: 'Dossards attribués par tirage au sort.',
      mech: 'inconnu', mechLabel: 'Plateforme officielle de revente (même organisateur que le marathon)',
      procedure: "La plateforme ouvre le 15 décembre. Son mode de fonctionnement (bourse ou liste d'attente) n'est pas encore publié : on le confirme à l'ouverture.",
      opens: '2026-12-15', closes: null, lastWindow: null,
      url: 'https://www.hokasemimarathondeparis.com/fr', urlLabel: 'hokasemimarathondeparis.com',
      available: null, checked: '2026-12-06'
    },
    {
      slug: 'marathon-de-lille', name: 'Trek Marathon de Lille', city: 'Lille', dept: '59', region: 'HDF',
      type: 'Route', dist: [42.195, 21.1, 10], date: '2027-10-15', approx: true,
      participants: 33292, participantsYear: 2026,
      soldOut: '18 000 dossards du marathon partis en moins de 2 h.',
      mech: 'bourse', mechLabel: 'Bourse officielle de revente',
      procedure: 'Achète un dossard remis en vente sur la bourse officielle : il passe à ton nom sur la plateforme d’inscription.',
      opens: null, closes: null, lastWindow: null,
      url: 'https://www.marathon-lille.com', urlLabel: 'marathon-lille.com',
      available: null, checked: '2026-12-06'
    },
    {
      slug: 'marathon-de-la-liberte', name: 'Marathon de la Liberté', city: 'Caen', dept: '14', region: 'NOR',
      type: 'Route', dist: [42.195, 21.1, 10], date: '2027-06-15', approx: true,
      participants: 30000, participantsYear: 2026,
      soldOut: 'Toutes les épreuves complètes.',
      mech: 'bourse', mechLabel: 'Bourse aux dossards sur la plateforme d’inscription',
      procedure: "Les dossards mis en vente se rachètent sur la plateforme d'inscription avec le code de la bourse indiqué par l'organisateur.",
      opens: null, closes: null, lastWindow: null,
      url: 'https://www.marathondelaliberte.fr/en/bourse-aux-dossards/', urlLabel: 'marathondelaliberte.fr',
      available: null, checked: '2026-12-06'
    },
    {
      slug: '20-km-de-paris', name: '20 km de Paris', city: 'Paris', dept: '75', region: 'IDF',
      type: 'Route', dist: [20], date: '2027-10-15', approx: true,
      participants: 28916, participantsYear: 2025,
      soldOut: 'Complet depuis avril.',
      mech: 'inconnu', mechLabel: 'Plateforme officielle prévue par le règlement, modalités non publiées',
      procedure: "Le transfert direct est interdit. Seule la plateforme officielle de revente permet de récupérer un dossard ; ses modalités 2027 ne sont pas encore publiées.",
      opens: null, closes: null, lastWindow: null,
      url: 'https://harmonie-mutuelle.20kmparis.com', urlLabel: '20kmparis.com',
      available: null, checked: '2026-12-06'
    },
    {
      slug: 'paris-versailles', name: 'Paris-Versailles', city: 'Paris', dept: '75', region: 'IDF',
      type: 'Route', dist: [16.2], date: '2027-09-15', approx: true,
      participants: 23336, participantsYear: 2025,
      soldOut: '25 000 dossards partis en 4 jours.',
      mech: 'bourse', mechLabel: 'Bourse aux dossards officielle',
      procedure: 'Les inscrits cèdent leur dossard sur la bourse officielle ; tu le rachètes au même endroit.',
      opens: null, closes: null, lastWindow: 'Ouverte le 1er juillet en 2026',
      url: 'https://www.parisversailles.com', urlLabel: 'parisversailles.com',
      available: null, checked: '2026-12-06'
    },
    {
      slug: 'marseille-cassis', name: 'Marseille-Cassis', city: 'Marseille', dept: '13', region: 'PAC',
      type: 'Route', dist: [20], date: '2027-10-15', approx: true,
      participants: 20676, participantsYear: 2026,
      soldOut: 'Complet en 2026.',
      mech: 'bourse', mechLabel: 'Revente officielle sur Swika, transfert nominatif et liste d’attente',
      procedure: 'Rachète un dossard sur la plateforme de revente officielle (Swika) ou reprends celui d’un proche par le transfert nominatif.',
      opens: null, closes: null, lastWindow: null,
      url: 'https://www.marseille-cassis.com/en/vente-achat-dossards', urlLabel: 'marseille-cassis.com',
      exchange: {
        distances: [20], organizerCollects: false, deadline: null,
        procedure: "Le cédant lance le transfert nominatif sur la plateforme officielle de vente et d'achat de dossards de la course, avec le nom et l'email de l'acheteur."
      },
      available: null, checked: '2026-12-06'
    },
    {
      slug: 'saintelyon', name: 'SaintéLyon', city: 'Saint-Étienne → Lyon', dept: '69', region: 'ARA',
      type: 'Trail', dist: [80], date: '2027-11-27', approx: true,
      participants: 15069, participantsYear: 2025,
      soldOut: '20 000 dossards partis en moins d’1 h.',
      mech: 'transfert', mechLabel: 'Transfert nominatif depuis l’espace coureur, plus une liste d’attente',
      procedure: "Le coureur qui renonce saisit ton email dans son espace ; tu reçois un lien pour finaliser l'inscription. Une liste d'attente ouvre aussi peu avant la course.",
      opens: null, closes: null, lastWindow: 'Transferts jusqu’au 18 nov. 2026 à 19 h ; liste d’attente ouverte le 13 nov.',
      url: 'https://www.saintelyon.com', urlLabel: 'saintelyon.com',
      exchange: {
        distances: [80], organizerCollects: true, deadline: null,
        procedure: "Le cédant ouvre son inscription depuis l'email de confirmation, choisit le transfert et saisit l'email de l'acheteur. L'acheteur reçoit un lien pour finaliser l'inscription au tarif en vigueur ; l'organisateur rembourse le cédant, moins les frais."
      },
      available: null, checked: '2026-12-06'
    },
    {
      slug: 'rennes-urban-trail', name: 'Rennes Urban Trail', city: 'Rennes', dept: '35', region: 'BRE',
      type: 'Trail', dist: [24, 14, 7], date: '2027-04-15', approx: true,
      participants: 14200, participantsYear: 2026,
      soldOut: 'Complet en 3 minutes.',
      mech: 'bourse', mechLabel: 'Bourse d’échange officielle sur la plateforme d’inscription',
      procedure: 'Rachète un dossard remis sur la bourse d’échange officielle pendant sa période d’ouverture.',
      opens: null, closes: null, lastWindow: 'Du 3 févr. au 10 avr. en 2026',
      url: 'https://www.rennesurbantrail.bzh', urlLabel: 'rennesurbantrail.bzh',
      available: null, checked: '2026-12-06'
    },
    {
      slug: 'marathon-vert-rennes', name: 'Marathon Vert Rennes', city: 'Rennes', dept: '35', region: 'BRE',
      type: 'Route', dist: [42.195, 10], date: '2027-10-15', approx: true,
      participants: 12725, participantsYear: 2025,
      soldOut: 'Complet en 2026.',
      mech: 'bourse', mechLabel: 'Bourse d’échange publique sur Klikego',
      procedure: 'Rachète un dossard sur la bourse d’échange Klikego de l’événement.',
      opens: null, closes: null, lastWindow: 'Du 15 juin au 11 oct. en 2026',
      url: 'https://www.klikego.com/event/1284761384288-44', urlLabel: 'klikego.com',
      available: null, checked: '2026-12-06'
    },
    {
      slug: 'marathon-de-la-rochelle', name: 'Marathon de La Rochelle', city: 'La Rochelle', dept: '17', region: 'NAQ',
      type: 'Route', dist: [42.195, 10], date: '2027-11-28', approx: true,
      participants: 11584, participantsYear: 2025,
      soldOut: 'Marathon complet le 14 avril 2026.',
      mech: 'attente', mechLabel: 'Liste d’attente officielle',
      procedure: "Inscris-toi sur la liste d'attente : les dossards libérés sont proposés dans l'ordre de la liste.",
      opens: null, closes: null, lastWindow: 'Ouverte le jour où le marathon a affiché complet en 2026',
      url: 'https://www.marathondelarochelle.com', urlLabel: 'marathondelarochelle.com',
      available: null, checked: '2026-12-06'
    },
    {
      slug: 'courses-de-strasbourg', name: 'Courses de Strasbourg', city: 'Strasbourg', dept: '67', region: 'GES',
      type: 'Route', dist: [21.1, 10, 5], date: '2027-05-09', approx: false,
      participants: 11248, participantsYear: 2026,
      soldOut: 'Semi et 10 km complets en 2026.',
      mech: 'attente', mechLabel: 'Liste d’attente officielle',
      procedure: "Inscris-toi sur la liste d'attente de l'organisateur une fois les épreuves complètes.",
      opens: null, closes: null, lastWindow: null,
      url: 'https://www.coursesdestrasbourg.eu', urlLabel: 'coursesdestrasbourg.eu',
      available: null, checked: '2026-12-06'
    },
    {
      slug: 'semi-de-boulogne', name: 'Semi de Boulogne-Billancourt', city: 'Boulogne-Billancourt', dept: '92', region: 'IDF',
      type: 'Route', dist: [21.1], date: '2027-11-15', approx: true,
      participants: 10896, participantsYear: 2025,
      soldOut: '13 000 places complètes en 2026.',
      mech: 'bourse', mechLabel: 'Plateforme officielle de revente et outil de transfert',
      procedure: 'Rachète un dossard sur la plateforme officielle de revente ; le cédant peut aussi te le transférer depuis son espace d’inscription.',
      opens: null, closes: null, lastWindow: null,
      url: 'https://semi-marathonbb.fr', urlLabel: 'semi-marathonbb.fr',
      exchange: {
        distances: [21.1], organizerCollects: false, deadline: null,
        procedure: "Le cédant utilise l'outil de transfert d'inscription depuis sa fiche personnelle sur Njuko, avec l'email de l'acheteur."
      },
      available: null, checked: '2026-12-06'
    },
    {
      slug: 'ultra-marin', name: 'Ultra Marin', city: 'Vannes', dept: '56', region: 'BRE',
      type: 'Trail', dist: [175, 13], date: '2027-06-23', dateEnd: '2027-06-27', approx: true,
      participants: 10132, participantsYear: 2026,
      soldOut: 'Complet ; 17 000 demandes pour la bourse 2027.',
      mech: 'attente', mechLabel: 'Bourse aux dossards en liste d’attente (ordre tiré au sort)',
      procedure: 'Les dossards libérés sont proposés à la tête de la liste ; une proposition reste réservée 24 h.',
      opens: '2026-11-06', closes: '2027-05-26', lastWindow: null,
      url: 'https://www.ultra-marin.fr', urlLabel: 'ultra-marin.fr',
      available: null, checked: '2026-12-06'
    }
  ]
};

if (typeof module !== 'undefined') module.exports = FD_DATA;
