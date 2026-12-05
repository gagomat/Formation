# Où repose-t-il ? / Where Do They Rest? / ¿Dónde descansa? / Onde descansa?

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
  style.css
  data/graves.json       jeu de données (généré depuis Wikidata)
  vendor/maplibre/       MapLibre GL JS 5.24.0 (licence BSD-3)
scripts/
  fetch_graves.py        régénère site/data/graves.json depuis Wikidata
  build_site.py          régénère toutes les pages HTML
```

Les fichiers marqués « généré » sont écrasés par `build_site.py` : modifier le
script, pas les fichiers.

## Commandes

```bash
python3 scripts/fetch_graves.py 50     # données (50 = nb minimal d'articles Wikipédia) ~7 min
python3 scripts/build_site.py          # pages
SITE_URL=https://votre-domaine.com python3 scripts/build_site.py   # + sitemap.xml, robots.txt, hreflang
cd site && python3 -m http.server 8000 # test local : http://localhost:8000
```

`SITE_URL` est nécessaire une fois le nom de domaine choisi : Google exige des
URL absolues pour le sitemap et les balises hreflang (liens entre les langues).

## Design

Thème par défaut : **ofrenda** (inspiré du Día de Muertos : papel picado, arche
de cempasúchil autour du portrait, cierge pour la réponse du joueur, chemin de
pétales sur la carte). Les thèmes sont générés par `scripts/build_themes.py`
dans `site/themes/` ; `site/style.css` ne contient que la structure.

```
python3 scripts/build_themes.py               # régénère les thèmes
THEME=tresor python3 scripts/build_site.py    # autre thème par défaut
```

Aperçu d'un autre thème sans rien régénérer : ajouter `?theme=classique`,
`?theme=tresor` ou `?theme=plateau` à l'adresse d'une page.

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
