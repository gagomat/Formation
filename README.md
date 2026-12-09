# Tombtrotter

Le jeu des tombes célèbres : deviner sur la carte où reposent les personnalités.
Adresse : https://tombtrotter.com

Jeu de géolocalisation des tombes célèbres, en français, anglais, espagnol et portugais.
Une personnalité décédée s'affiche (photo, dates, description) : le joueur clique
sur la carte du monde à l'endroit où il pense qu'elle est enterrée. Score de
0 à 5 000 points selon la distance, 5 manches par partie.

- **Défi du jour** : les mêmes 5 personnalités pour tout le monde (tirage
  déterministe à partir de la date), résultat partageable en emojis.
- **Libre · facile** : tirage parmi les ~300 plus connues.
- **Libre · expert** : tirage parmi toutes.
- **Par pays** : `?c=<QID Wikidata du pays>` (lien depuis chaque fiche pays).
- Indice optionnel : le pays (score × 0,7).
- **Fiches pays** (FR, EN, ES, PT) : carte des sépultures, personnalités les plus
  connues, lieux les plus représentés, liste complète par lieu.

## Structure

```
site/                    site statique, à déposer tel quel sur un hébergeur
  index.html             jeu en français         (généré)
  en/, es/, pt/          jeu dans les autres langues (généré)
  pays/…                 fiches pays en français (généré)
  en/countries/…         fiches pays en anglais  (généré)
  es/paises/…, pt/paises/…  fiches pays en espagnol / portugais (généré)
  app.js, i18n.js        logique et textes du jeu
  country.js             carte des fiches pays
  style.css              structure de la page
  themes/ofrenda.css     design (généré par build_themes.py)
  fonts/                 polices Sancreek et Karla (SIL OFL)
  404.html, en/404.html… pages « introuvable » (généré)
  _headers               en-têtes HTTP appliqués par Cloudflare
  data/graves.json       jeu de données (généré depuis Wikidata)
  vendor/maplibre/       MapLibre GL JS 5.24.0 (licence BSD-3)
scripts/
  fetch_graves.py        régénère site/data/graves.json depuis Wikidata
  build_site.py          régénère toutes les pages HTML
  build_themes.py        régénère site/themes/ofrenda.css
cloudflare.config.ts     configuration Cloudflare (nom, pages 404)
.github/workflows/deploy.yml   mise en ligne automatique
```

Les fichiers marqués « généré » sont écrasés par `build_site.py` : modifier le
script, pas les fichiers.

## Commandes

```bash
python3 scripts/fetch_graves.py 50     # données (50 = nb minimal d'articles Wikipédia) ~7 min
python3 scripts/build_site.py          # pages + sitemap.xml, robots.txt, canonical, hreflang
python3 scripts/serve.py               # aperçu local : http://localhost:8000
```

Les adresses publiques sont en `https://tombtrotter.com/…` (variable `SITE_URL`
de `build_site.py`) et **sans `.html`** (`/pays/mexique`) : c'est la forme que
sert Cloudflare, qui redirige `/pays/mexique.html` vers `/pays/mexique`
([doc](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/)).
`serve.py` reproduit ce comportement en local (y compris les pages 404) ;
`python3 -m http.server` ne le fait pas.

## Design

Thème **ofrenda**, inspiré du Día de Muertos : papel picado, arche de
cempasúchil autour du portrait, cierge pour la réponse du joueur, chemin de
pétales sur la carte. Il est généré par `scripts/build_themes.py`
(`python3 scripts/build_themes.py`) ; `site/style.css` ne contient que la
structure.

## Mise en ligne (Cloudflare)

Le site est servi par **Cloudflare Workers** en mode « fichiers statiques »
(Static Assets), la solution que Cloudflare recommande pour les nouveaux sites.
Pas de code serveur : les requêtes vers des fichiers statiques sont gratuites et
illimitées, sans frais de stockage
([doc](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)).
Limites du plan gratuit : 20 000 fichiers et 25 Mio par fichier
([doc](https://developers.cloudflare.com/workers/platform/limits/#static-assets)) ;
le site en compte ~370, le plus gros fait 4 Mo.

Outil : la CLI officielle `cf` (version figée dans `package.json`).

### Première mise en ligne, depuis un ordinateur (Node.js 22.18+)

```bash
npm ci
npx cf auth login        # ouvre le navigateur pour se connecter à Cloudflare
npm run deploy:check     # vérification sans rien envoyer
npm run deploy           # mise en ligne → https://tombtrotter.<sous-domaine>.workers.dev
```

### Mise en ligne automatique depuis GitHub

`.github/workflows/deploy.yml` met le site en ligne à chaque push sur `main`
(et ne fait qu'une vérification sur les pull requests). À faire une fois :

1. Cloudflare > **My Profile** > **API Tokens** > **Create Token** > modèle
   **Edit Cloudflare Workers**
   ([doc](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/)).
   Le jeton n'est affiché qu'une fois.
2. Copier l'**Account ID** : **Workers & Pages** > section **Account Details**
   ([doc](https://developers.cloudflare.com/fundamentals/account/find-account-and-zone-ids/)).
3. GitHub > dépôt > **Settings** > **Secrets and variables** > **Actions** :
   secrets `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID`.

### Nom de domaine : tombtrotter.com

`cloudflare.config.ts` rattache `tombtrotter.com` et `www.tombtrotter.com` au
Worker à chaque mise en ligne ; Cloudflare crée les entrées DNS et les
certificats HTTPS
([doc](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)).
Si une entrée DNS existe déjà sur ces noms (par exemple une page de parking
créée à l'achat), la supprimer d'abord : un domaine personnalisé ne peut pas
être créé sur un nom qui a déjà un enregistrement CNAME.

À faire une fois dans le tableau de bord, domaine `tombtrotter.com` :

1. **Rediriger www vers l'adresse principale** : **Rules** > **Create rule** >
   **Redirect Rule** ; **Wildcard pattern**, Request URL `https://www.*`,
   Target URL `https://${1}`, code **301**, **Preserve query string** coché
   ([doc](https://developers.cloudflare.com/rules/url-forwarding/examples/redirect-www-to-root/)).
2. **SSL/TLS** > **Edge Certificates** > **Always Use HTTPS** : activé.
3. Déclarer le site à Google : [Search Console](https://search.google.com/search-console),
   propriété de type « Domaine » `tombtrotter.com` (vérification par un
   enregistrement DNS TXT, à ajouter dans Cloudflare), puis envoyer
   `https://tombtrotter.com/sitemap.xml`.

### Réglages

- `cloudflare.config.ts` : nom du Worker, `notFoundHandling: "404-page"` (une
  page 404 par langue, la plus proche de l'adresse demandée),
  `htmlHandling: "auto-trailing-slash"`.
- `site/_headers` : en-têtes de sécurité ; cache long pour les polices (1 an),
  MapLibre (1 semaine) et les données (1 heure). Le reste (HTML, JS, CSS) est
  revérifié à chaque visite, donc une mise à jour est visible tout de suite.

## Langues

Textes de l'interface : `site/i18n.js` (jeu) et le dictionnaire `L` de
`scripts/build_site.py` (pages). Noms, descriptions et lieux viennent de
Wikidata dans chaque langue ; s'il manque une traduction, l'anglais est
affiché. Les traductions espagnole et portugaise de l'interface n'ont pas été
relues par un locuteur natif.

## Règles appliquées aux données

- personne humaine (P31 = Q5) avec un lieu de sépulture (P119) géolocalisé (P625) ;
- notoriété = nombre d'articles Wikipédia (sitelinks) ≥ seuil (50 par défaut) ;
- pour les 20 pays souverains les plus peuplés (population Wikidata, P1082),
  seuil abaissé à 10 articles (5 si moins de 50 personnes), au plus 300 par
  pays : ces personnalités sont sous-représentées dans les Wikipédia
  occidentales. Elles n'apparaissent que dans les fiches pays et le mode par
  pays ; défi du jour et modes libres restent au seuil de 50 ;
- sépultures dans une étendue d'eau (cendres dispersées en mer, dans un
  fleuve…) écartées : coordonnées (centre de la mer) et pays arbitraires ;
- plusieurs lieux de sépulture à moins de 3 km (ex. « cimetière du Père-Lachaise »
  + « tombe de X ») : fusionnés ; plus éloignés (transfert de corps, cœur inhumé
  à part, ex. Napoléon, Chopin) : personne écartée car la réponse serait ambiguë ;
- pays = pays actuel du lieu de sépulture (P17) ;
- fiche pays seulement à partir de 3 personnalités, jeu du pays à partir de 5 avec photo ;
- dates antérieures à 1583 affichées à l'année seulement (Wikidata les exprime
  en calendrier grégorien).

Les coordonnées sont celles de Wikidata : elles peuvent être celles du cimetière
plutôt que de la tombe exacte, et contenir des erreurs. Chaque réponse renvoie
vers la fiche Wikidata pour vérification.

## Licences et crédits

- Données : Wikidata, CC0.
- Photos : Wikimedia Commons, chargées à la volée ; chaque photo du jeu renvoie
  vers sa page Commons (auteur et licence). Pour un usage commercial, vérifier
  que l'attribution affichée est suffisante pour les licences CC BY-SA.
- Fond de carte : [OpenFreeMap](https://openfreemap.org) (gratuit, usage
  commercial autorisé, sans clé), données © contributeurs OpenStreetMap.
  Service sans garantie de disponibilité : en cas de problème, changer
  `STYLE_URL` dans `app.js` et `country.js` (ex. Stadia Maps, payant).
