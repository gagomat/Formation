# Où repose-t-il ? — jeu de géolocalisation des tombes célèbres

Une personnalité décédée s'affiche (photo, dates, description) : le joueur clique
sur la carte du monde à l'endroit où il pense qu'elle est enterrée. Score de
0 à 5 000 points selon la distance, 5 manches par partie.

- **Défi du jour** : les mêmes 5 personnalités pour tout le monde (tirage
  déterministe à partir de la date), résultat partageable en emojis.
- **Libre · facile** : tirage parmi les ~300 plus connues.
- **Libre · expert** : tirage parmi toutes (~4 500).
- Indice optionnel : le pays (score × 0,7).

## Structure

```
site/                 site statique, à déposer tel quel sur n'importe quel hébergeur
  index.html
  app.js              logique du jeu (Leaflet)
  style.css
  data/graves.json    jeu de données généré (Wikidata)
  vendor/leaflet/     Leaflet 1.9.4 (licence BSD-2)
scripts/
  fetch_graves.py     régénère site/data/graves.json depuis Wikidata
```

## Lancer en local

```bash
cd site && python3 -m http.server 8000
# puis http://localhost:8000
```

## Mettre à jour les données

```bash
python3 scripts/fetch_graves.py 50   # 50 = nombre minimal d'articles Wikipédia
```

Règles appliquées :
- personne humaine (P31 = Q5) avec un lieu de sépulture (P119) géolocalisé (P625) ;
- notoriété = nombre d'articles Wikipédia (sitelinks) ≥ seuil ;
- plusieurs lieux de sépulture à moins de 3 km (ex. « cimetière du Père-Lachaise »
  + « tombe de X ») : fusionnés ; plus éloignés (transfert de corps, cœur inhumé
  à part, ex. Napoléon) : personne écartée car la réponse serait ambiguë ;
- dates antérieures à 1583 affichées à l'année seulement (Wikidata les exprime
  en calendrier grégorien).

Les coordonnées sont celles de Wikidata : elles peuvent être celles du cimetière
plutôt que de la tombe exacte, et contenir des erreurs. Chaque réponse renvoie
vers la fiche Wikidata pour vérification.

## Licences et crédits

- Données : Wikidata, CC0.
- Photos : Wikimedia Commons, chargées à la volée ; chaque photo renvoie vers sa
  page Commons (auteur et licence). Pour un usage commercial, vérifier que
  l'attribution affichée est suffisante pour les licences CC BY-SA.
- Fond de carte : tuiles OpenStreetMap. **Avant toute mise en ligne publique
  avec du trafic**, remplacer `tile.openstreetmap.org` par un fournisseur de
  tuiles (MapTiler, Stadia Maps, etc.) : la politique d'usage des serveurs OSM
  n'autorise pas une application à fort trafic.

## Pistes suivantes

- Pages SEO statiques « Où est enterré X ? » (une par personnalité).
- Thèmes (rock stars, rois de France, écrivains), mode « cimetières parisiens ».
- Monétisation : publicité (AdSense / Ezoic) une fois l'audience établie.
