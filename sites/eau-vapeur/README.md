# Propriétés de l'eau et de la vapeur — site statique

Site « outil » bilingue (anglais à la racine, français sous `/fr/`) : diagramme
pression–température cliquable qui renvoie les propriétés de l'eau / vapeur au
point choisi, plus une table de vapeur saturée. Aucune dépendance, aucun
serveur : le calcul se fait dans le navigateur.

## Commandes

```bash
npm test          # vérifie le moteur de calcul sur les valeurs officielles IAPWS
npm run build     # génère le site dans dist/
npm run serve     # build + serveur local
ADS_PREVIEW=1 npm run build   # affiche l'emplacement des futures publicités
```

Node 20+ suffit. `dist/` n'est pas versionné : c'est le dossier à publier.

## Avant la mise en ligne

Tout se règle dans `site.config.mjs` (le build affiche un avertissement pour chaque champ vide) :

1. `siteUrl` : votre nom de domaine (sert aux URL canoniques, hreflang, sitemap).
2. `publisher` : éditeur, contact, hébergeur — affichés sur la page « Mentions légales ».
3. `adsense.client` et `adsense.slots` : une fois le compte AdSense validé. Tant que
   `client` est vide, le site ne contient aucun code publicitaire. Quand il est
   renseigné, le build ajoute le script AdSense, les blocs d'annonces, `ads.txt`
   et le paragraphe « Publicité et cookies » des mentions légales.
4. `googleSiteVerification` (facultatif) : jeton Search Console.

Après publication : déclarer `https://votre-domaine/sitemap.xml` dans Google Search Console.

## Organisation

| Fichier | Rôle |
|---|---|
| `src/assets/if97.js` | Moteur de calcul IAPWS-IF97 + viscosité (IAPWS 2008) + conductivité (IAPWS 2011) |
| `src/assets/chart.js` | Rendu SVG du diagramme P-T (utilisé au build et dans le navigateur) |
| `src/assets/app.js` | Interactions : clic, saisie, unités, lien partageable |
| `src/i18n.mjs` | Tous les textes FR/EN et les URL des pages |
| `build.mjs` | Génère les pages HTML, la table de saturation, le CSV, `sitemap.xml`, `robots.txt` |
| `test/if97.test.mjs` | Tests sur les valeurs de vérification publiées par l'IAPWS |

## Fiabilité des calculs

- Formulation : [IAPWS-IF97 (révision 2007)](http://www.iapws.org/relguide/IF97-Rev.html),
  [viscosité IAPWS 2008](http://www.iapws.org/relguide/viscosity.html),
  [conductivité thermique IAPWS 2011](http://www.iapws.org/relguide/ThCond.html).
- `npm test` compare le moteur aux valeurs de vérification de ces documents
  (régions 1, 2, 3, 5, saturation, frontière 2/3, viscosité).
- Comparaison complémentaire faite pendant le développement sur 600 états
  aléatoires avec la bibliothèque Python `iapws` 1.5.5 : écart relatif maximal
  de l'ordre de 1e-12 sur v, h, s, u, cp, cv, vitesse du son, viscosité et
  conductivité. Cette comparaison n'est pas rejouée par `npm test`.
- La région 3 (autour du point critique) est résolue par recherche numérique de
  la masse volumique sur l'équation de base, et non par les équations inverses
  approchées de l'IAPWS.

## Publicité et consentement

Pour diffuser des annonces personnalisées dans l'EEE, au Royaume-Uni et en
Suisse, Google impose une plateforme de consentement (CMP) certifiée et
intégrée au TCF de l'IAB
([aide AdSense](https://support.google.com/adsense/answer/13554116?hl=fr)).
AdSense en propose une dans « Confidentialité et messages » ; elle se charge
avec le script AdSense, sans code supplémentaire dans ce dépôt.

## Hébergement

Le site est un simple dossier statique. À noter : GitHub Pages n'est pas prévu
pour héberger une activité commerciale en ligne
([limites GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)) ;
vérifiez les conditions de l'hébergeur choisi pour un site financé par la
publicité. Le fichier `dist/_headers` (cache long des fichiers versionnés) est
au format reconnu par Cloudflare Pages et Netlify.

## Référencement : ce qui est en place

Pages HTML pré-générées (diagramme et tables visibles sans JavaScript), titres
et descriptions par langue, URL canoniques, `hreflang` + `x-default`, sitemap
avec alternatives de langue, données structurées `WebApplication` et `Dataset`,
images de partage, mise en page sans décalage (espace des annonces réservé),
mode sombre, navigation clavier. Le balisage `FAQPage` n'a pas été ajouté :
Google a cessé d'afficher les résultats enrichis FAQ
([journal de la documentation Google Search](https://developers.google.com/search/docs/appearance/structured-data/faqpage)).
