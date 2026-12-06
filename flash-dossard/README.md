# Flash Dossard

Flash Dossard suit la revente officielle (bourse, liste d'attente, transfert) de 14 grandes courses à pied françaises complètes et prévient les coureurs au bon moment. Pour les courses qui autorisent le transfert à une personne désignée, une bourse d'échange gratuite met en relation les coureurs qui cèdent et ceux qui cherchent. Le site ne vend aucun dossard et ne touche aucun paiement.

Les règles du produit (R1 à R36) et la liste des 14 courses sont dans le doc « Règles du MVP — agrégateur de dossards ».

## Structure

- `index.html` : l'accueil (liste, filtres, formulaire d'alerte)
- `compte.html`, `compte.js` : « Mon espace » (échanges en cours, alertes)
- `data.js` : les 14 courses, leurs données de revente et, pour 3 d'entre elles, leur bourse d'échange (`exchange`). **C'est le fichier à modifier quand une info change.**
- `core.js` : la logique commune (état de la revente, type d'alerte, dates)
- `config.js` : l'adresse et la clé publique Supabase (vides tant que la base n'est pas créée)
- `account.js` : la connexion par lien email et les appels à la base
- `app.js` : l'accueil ; `fiche.js` : les fiches (état du jour et bourse d'échange)
- `courses/<course>/index.html` : une fiche par course, **générée** par `scripts/build.js`
- `supabase/` : la base de données (`schema.sql`, `seed.sql` généré, `cron.sql`) et la fonction d'envoi des emails (`functions/send-emails`)
- `manifest.webmanifest`, `sw.js`, icônes : l'application installable (PWA)

## Modifier une course

1. Corriger la course dans `data.js` (champs décrits en haut du fichier), mettre à jour `checked` et `updated`.
2. Lancer `node scripts/build.js` (Node 18 ou plus, aucune dépendance) : régénère les fiches et `supabase/seed.sql`.
3. Si la bourse d'échange d'une course a changé (ajout, distances, date limite), exécuter `supabase/seed.sql` dans Supabase.
4. Le jour où une plateforme de revente ouvre, l'observer et fixer `mech` (R28).

Pour ouvrir l'échange à une nouvelle course : vérifier dans son règlement que le transfert à une personne désignée est autorisé, puis ajouter le bloc `exchange` (voir SaintéLyon dans `data.js`). `organizerCollects: true` seulement si l'organisateur encaisse lui-même l'acheteur.

Prochaines vérifications : **15 décembre 2026** (plateformes du Marathon et du Semi de Paris), **printemps-été 2027** (règlement du 20 km de Paris), puis les dates 2027 et les dates limites de transfert des 3 courses en échange.

## Brancher la base de données (gratuit, environ 1 h)

Tout tourne sur les offres gratuites de Supabase (base de données, comptes par lien email) et de Brevo (envoi des emails).

1. **Brevo** : créer un compte, valider une adresse d'envoi (par exemple contact@ton-domaine), créer une clé API (SMTP & API > API Keys) et noter les identifiants SMTP.
2. **Supabase** : créer un projet (région Europe). Dans Database > Extensions, activer `pg_cron` et `pg_net`.
3. Dans SQL Editor, exécuter dans l'ordre `supabase/schema.sql`, `supabase/seed.sql`, `supabase/cron.sql`.
4. Authentication > Emails > SMTP Settings : activer le SMTP personnalisé avec les identifiants Brevo (sans ça, Supabase n'envoie que quelques emails de connexion par heure). Dans Authentication > URL Configuration, mettre l'adresse du site en Site URL et dans les Redirect URLs (`https://ton-domaine/**`).
5. Déployer la fonction d'envoi : `supabase functions deploy send-emails` (CLI Supabase), puis définir ses secrets `BREVO_API_KEY`, `SENDER_EMAIL`, `SITE_URL`.
6. Database > Webhooks : créer un webhook sur l'insertion dans la table `outbox`, qui appelle la fonction `send-emails`.
7. Copier l'URL du projet et la clé `anon` (Project Settings > API) dans `config.js`.

Le projet gratuit se met en pause après une semaine sans activité : un site avec des visiteurs n'est pas concerné, mais pendant les tests il faut le relancer depuis le tableau de bord.

## Bourse d'échange : comment ça marche

- Un vendeur dépose son dossard (distance, prix payé, prix demandé au plus égal au prix payé) ; un acheteur entre dans la file de la course et de la distance.
- Chaque dossard est proposé au premier de la file, qui a 24 h pour accepter dans « Mon espace ». Sans réponse, il perd sa place et le dossard passe au suivant (tâche planifiée toutes les 15 min).
- À l'acceptation, chacun reçoit l'email de l'autre, la procédure officielle et la règle de paiement. L'acheteur confirme quand l'inscription est à son nom.
- Aucun document n'est demandé ni stocké. Les fonctions SQL refusent les courses non ouvertes à l'échange, les distances inconnues, les prix au-dessus du prix payé et les demandes après la date limite.
- Signalements : table `reports`. Pour suspendre un compte, ajouter son identifiant dans `suspended_users`.

## Lancer en local

`python3 -m http.server` dans ce dossier, puis ouvrir http://localhost:8000.

## Mettre en ligne avec GitHub Pages

1. `SITE_URL=https://adresse-du-site node scripts/build.js` (ajoute `sitemap.xml` et `robots.txt`).
2. Envoyer tous les fichiers dans un dépôt GitHub, puis Settings › Pages › Source : branche `main`, dossier `/ (root)`.

## Ce qui n'est pas encore branché

- **Emails d'alerte sur l'ouverture des reventes** : les courses suivies sont enregistrées (`follows`), mais l'envoi dépend de la veille (R13), pas encore codée.
- **Notifications push** : le service worker est en place ; l'envoi s'ajoutera avec la veille. Sur iPhone, le push ne marche que si le site est ajouté à l'écran d'accueil.

## Avant un lancement public

- Vérifier le nom « Flash Dossard » à l'INPI et réserver le nom de domaine.
- Mentions légales (obligatoires même pour un site gratuit) et politique de confidentialité (emails stockés, transmis à l'autre partie d'un échange).
- Faire confirmer par un juriste que la mise en relation sans paiement ne déclenche pas d'obligation de déclaration (DAC7) ni de médiateur.
- Relire chaque lien officiel de `data.js`.
