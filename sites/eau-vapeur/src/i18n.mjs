// All visible text, in English and French. `{name}` placeholders are filled by build.mjs
// with values computed from the IF97 library, so the prose can never drift from the tool.

export const routes = {
  home: { en: "/", fr: "/fr/" },
  table: { en: "/saturated-steam-table/", fr: "/fr/table-vapeur-saturee/" },
  about: { en: "/about/", fr: "/fr/a-propos/" },
  legal: { en: "/legal/", fr: "/fr/mentions-legales/" },
};

const SOURCES = {
  if97: "http://www.iapws.org/relguide/IF97-Rev.html",
  visc: "http://www.iapws.org/relguide/viscosity.html",
  cond: "http://www.iapws.org/relguide/ThCond.html",
  iapws95: "http://www.iapws.org/relguide/IAPWS-95.html",
};

export const strings = {
  en: {
    locale: "en",
    ogLocale: "en_US",
    nav: { home: "Calculator", table: "Saturated steam table", about: "Method & sources", legal: "Legal & privacy" },
    langSwitch: "Français",
    langSwitchLabel: "Version française",
    skip: "Skip to content",
    adLabel: "Advertisement",
    footer: "Calculations follow the IAPWS-IF97 industrial formulation. Provided without warranty: check critical values against your own references.",
    app: {
      phase: { liquid: "Liquid", vapor: "Vapour (steam)", supercritical: "Supercritical fluid" },
      chart: { liquid: "Liquid", vapor: "Vapour", supercritical: "Supercritical", critical: "Critical point", saturation: "Saturation curve", temperature: "Temperature", pressure: "Pressure" },
      props: {
        phase: "Phase", T: "Temperature", p: "Pressure", rho: "Density ρ", v: "Specific volume v", h: "Specific enthalpy h",
        u: "Internal energy u", s: "Specific entropy s", cp: "Isobaric heat capacity cp", cv: "Isochoric heat capacity cv",
        w: "Speed of sound", mu: "Dynamic viscosity μ", nu: "Kinematic viscosity ν", lambda: "Thermal conductivity λ",
        prandtl: "Prandtl number", z: "Compressibility factor Z", tsat: "Boiling temperature at this pressure",
        psat: "Saturation pressure at this temperature", region: "IAPWS-IF97 region",
      },
      outOfRange: "Outside the IAPWS-IF97 range: 0–800 °C up to 1000 bar, or 800–2000 °C up to 500 bar.",
      linkCopied: "Link copied", valuesCopied: "Values copied", copyFailed: "Copy not available in this browser",
    },
    home: {
      title: "Water & Steam Properties Calculator – Interactive P-T Diagram (IAPWS-IF97)",
      description: "Click the pressure–temperature diagram to get water and steam properties instantly: density, enthalpy, entropy, cp, viscosity, conductivity. Free, IAPWS-IF97.",
      h1: "Water and steam properties calculator",
      lead: "Click anywhere on the pressure–temperature diagram, or type a temperature and a pressure, to get the thermodynamic and transport properties of water or steam at that point.",
      chartTitle: "Pressure–temperature diagram of water",
      chartAria: "Interactive pressure–temperature phase diagram of water. Click to pick a point, or use the arrow keys to move the selected point.",
      hint: "Click or tap the diagram to pick a state. Keyboard: arrow keys move the point (Shift for larger steps).",
      temperature: "Temperature", pressure: "Pressure", tUnit: "Temperature unit", pUnit: "Pressure unit",
      results: "Properties at the selected point",
      units: "Result units", si: "SI (metric)", imp: "US customary",
      copyLink: "Copy link to this point", copyValues: "Copy values",
      property: "Property", value: "Value", unit: "Unit",
      sections: [
        ["How to use the diagram", `
<p>The chart is the phase diagram of water: temperature on the horizontal axis, pressure on a logarithmic vertical axis. The black line is the <strong>saturation curve</strong>, where liquid water and steam coexist (boiling and condensation). Above it water is liquid, below it water is vapour. The curve ends at the <strong>critical point</strong> ({tc} °C, {pc} bar); beyond that temperature and pressure the fluid is supercritical and there is no longer any distinction between liquid and gas.</p>
<ol>
<li>Click or tap a point on the diagram — or enter a temperature and pressure in the fields above it.</li>
<li>Read the phase and all properties in the results panel.</li>
<li>Change units at any time (°C, K, °F; bar, MPa, kPa, psi, atm; SI or US customary results).</li>
<li>Use “Copy link to this point” to share or bookmark a state.</li>
</ol>`],
        ["Properties returned", `
<p>For every state the calculator returns density, specific volume, specific enthalpy, internal energy, specific entropy, isobaric and isochoric heat capacities, speed of sound, dynamic and kinematic viscosity, thermal conductivity, Prandtl number and compressibility factor. It also gives the boiling temperature at the chosen pressure and the saturation pressure at the chosen temperature, which tell you how far the state is from boiling.</p>
<p>Enthalpy, internal energy and entropy are relative values: by IAPWS convention, the internal energy and entropy of saturated liquid water are zero at the triple point (0.01 °C).</p>`],
        ["Reference values", `
<p>A few states computed by this page, for a quick sanity check against your own steam tables:</p>
{examples}
<p>Looking for boiling-point data? See the <a href="{tableUrl}">saturated steam table</a> by temperature and by pressure.</p>`],
        ["Frequently asked questions", `
<details><summary>At what temperature does water boil at a given pressure?</summary><p>Enter the pressure and read “Boiling temperature at this pressure”. At 1 atm (1.01325 bar) water boils at {boil} °C; at 10 bar it boils at {boil10} °C. The <a href="{tableUrl}">saturated steam table</a> lists the whole curve.</p></details>
<details><summary>What is the difference between saturated and superheated steam?</summary><p>Saturated steam is vapour exactly at the boiling temperature for its pressure, i.e. on the saturation curve. Superheated steam is vapour at a temperature above that boiling point — any point below the curve on this diagram.</p></details>
<details><summary>What is supercritical water?</summary><p>Above {tc} °C and {pc} bar water is a supercritical fluid: its density changes continuously with pressure and temperature and no boiling occurs. The critical density is 322 kg/m³.</p></details>
<details><summary>Which formulation is used, and how accurate is it?</summary><p>The page implements the IAPWS Industrial Formulation 1997 (IAPWS-IF97), the international standard used for steam tables and power-plant calculations, plus the IAPWS 2008 viscosity and 2011 thermal-conductivity formulations. The implementation reproduces the verification values published in the IAPWS release. For scientific work requiring the lowest uncertainty, IAPWS recommends the IAPWS-95 formulation instead. Details are on the <a href="{aboutUrl}">method and sources</a> page.</p></details>
<details><summary>What is the valid range?</summary><p>0 °C to 800 °C for pressures up to 1000 bar, and 800 °C to 2000 °C for pressures up to 500 bar. The diagram shows 0–800 °C; higher temperatures can be typed in the fields. Ice (below 0 °C) is not covered.</p></details>
<details><summary>Why does 100 °C at 1 atm show vapour?</summary><p>At 1 atm water boils at {boil} °C, slightly below 100 °C, so a state at exactly 100 °C and 1.01325 bar is (barely) superheated steam. On the saturation curve itself, liquid and vapour coexist and pressure and temperature alone do not fix the state — use the saturated steam table for those values.</p></details>`],
      ],
      exampleHead: ["Temperature", "Pressure", "Phase", "Density", "Enthalpy", "Entropy"],
    },
    table: {
      title: "Saturated Steam Table – Water Properties by Temperature and Pressure (IAPWS-IF97)",
      description: "Saturated steam table from 0.01 °C to 370 °C and 0.01 to 220 bar: saturation pressure, specific volume, enthalpy, latent heat and entropy. Free CSV download.",
      h1: "Saturated steam table",
      lead: "Properties of saturated liquid water (f) and saturated steam (g) on the boiling curve, computed with IAPWS-IF97. For any other state, use the interactive calculator.",
      byT: "Saturation table by temperature",
      byP: "Saturation table by pressure",
      cols: { T: "Temperature", P: "Pressure", vf: "v<sub>f</sub>", vg: "v<sub>g</sub>", hf: "h<sub>f</sub>", hfg: "h<sub>fg</sub>", hg: "h<sub>g</sub>", sf: "s<sub>f</sub>", sg: "s<sub>g</sub>" },
      legend: "f: saturated liquid · g: saturated vapour · h<sub>fg</sub> = h<sub>g</sub> − h<sub>f</sub>: latent heat of vaporisation.",
      csv: "Download as CSV",
      back: "Open the interactive calculator",
      note: "The table stops just below the critical point ({tc} °C, {pc} bar), where liquid and vapour become identical and the latent heat falls to zero.",
    },
    about: {
      title: "Method, Validation and Sources – Water & Steam Properties (IAPWS-IF97)",
      description: "How the water and steam calculator works: IAPWS-IF97 regions, validity range, validation against the official verification values, and source documents.",
      h1: "Method, validation and sources",
      body: `
<h2>Formulation</h2>
<p>Thermodynamic properties are computed with the <a href="${SOURCES.if97}" rel="noopener">IAPWS Industrial Formulation 1997 for the Thermodynamic Properties of Water and Steam (IAPWS-IF97, revised 2007)</a>, published by the International Association for the Properties of Water and Steam. The formulation divides the pressure–temperature plane into regions, each with its own equation:</p>
<ul>
<li><strong>Region 1</strong> – compressed liquid, up to 350 °C;</li>
<li><strong>Region 2</strong> – steam (vapour), up to 800 °C;</li>
<li><strong>Region 3</strong> – the area around the critical point, formulated in density and temperature; this site solves the density numerically from the basic equation;</li>
<li><strong>Region 4</strong> – the saturation curve;</li>
<li><strong>Region 5</strong> – high-temperature steam, 800–2000 °C up to 500 bar.</li>
</ul>
<p>Dynamic viscosity follows the <a href="${SOURCES.visc}" rel="noopener">IAPWS Formulation 2008 for the Viscosity of Ordinary Water Substance</a> (without critical enhancement, as recommended for industrial use). Thermal conductivity follows the <a href="${SOURCES.cond}" rel="noopener">IAPWS Formulation 2011 for the Thermal Conductivity of Ordinary Water Substance</a>, industrial variant.</p>
<h2>Range of validity</h2>
<p>0 °C ≤ T ≤ 800 °C for p ≤ 1000 bar (100 MPa), and 800 °C &lt; T ≤ 2000 °C for p ≤ 500 bar (50 MPa). Outside this range no value is returned.</p>
<h2>Validation</h2>
<p>The calculation library is checked automatically against the computer-program verification values printed in the IAPWS-IF97 release for regions 1, 2, 3 and 5, the saturation curve and the region 2/3 boundary, and against the verification values of the IAPWS 2008 viscosity release. It was additionally compared on several hundred random states with an independent open-source implementation.</p>
<h2>Limitations</h2>
<ul>
<li>IAPWS-IF97 is designed for industrial calculations. For the lowest uncertainties, IAPWS recommends its scientific formulation, <a href="${SOURCES.iapws95}" rel="noopener">IAPWS-95</a>.</li>
<li>Very close to the critical point, properties such as heat capacity vary extremely fast; small input changes cause large output changes.</li>
<li>Pure ordinary water only: no ice, no seawater, no dissolved gases or salts.</li>
<li>The page is an information tool provided without warranty. Do not rely on it alone for safety-critical design.</li>
</ul>`,
    },
    legal: {
      title: "Legal Notice and Privacy Policy",
      description: "Publisher, hosting, cookies and advertising information for this website.",
      h1: "Legal notice and privacy policy",
      publisher: "Publisher", contact: "Contact", host: "Hosting", todo: "TO BE COMPLETED",
      bodyNoAds: `
<h2>Personal data and cookies</h2>
<p>This site does not use accounts, analytics cookies or advertising cookies. The values you enter are processed in your browser and are not sent to any server. The hosting provider may keep technical access logs (IP address, date, page requested) for security purposes.</p>`,
      bodyAds: `
<h2>Advertising and cookies</h2>
<p>This site is funded by advertising served by Google AdSense. Google and its partners may use cookies or similar identifiers to show and measure ads, including personalised ads, subject to your consent where the law requires it (European Economic Area, United Kingdom, Switzerland). You can change your choice at any time from the consent message, and learn how Google uses data at <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">policies.google.com/technologies/partner-sites</a>.</p>
<h2>Other personal data</h2>
<p>The site has no accounts and no analytics of its own. The values you enter in the calculator are processed in your browser and are not sent to any server. The hosting provider may keep technical access logs (IP address, date, page requested) for security purposes.</p>`,
      bodyEnd: `
<h2>Liability</h2>
<p>The values are computed from published international formulations and are provided for information only, without warranty of any kind.</p>`,
    },
    notFound: { title: "Page not found", h1: "Page not found", body: "This page does not exist.", link: "Go to the calculator" },
  },

  fr: {
    locale: "fr",
    ogLocale: "fr_FR",
    nav: { home: "Calculateur", table: "Table de vapeur saturée", about: "Méthode et sources", legal: "Mentions légales" },
    langSwitch: "English",
    langSwitchLabel: "English version",
    skip: "Aller au contenu",
    adLabel: "Publicité",
    footer: "Calculs selon la formulation industrielle IAPWS-IF97. Fournis sans garantie : vérifiez les valeurs critiques avec vos propres références.",
    app: {
      phase: { liquid: "Liquide", vapor: "Vapeur", supercritical: "Fluide supercritique" },
      chart: { liquid: "Liquide", vapor: "Vapeur", supercritical: "Supercritique", critical: "Point critique", saturation: "Courbe de saturation", temperature: "Température", pressure: "Pression" },
      props: {
        phase: "Phase", T: "Température", p: "Pression", rho: "Masse volumique ρ", v: "Volume massique v", h: "Enthalpie massique h",
        u: "Énergie interne u", s: "Entropie massique s", cp: "Capacité thermique isobare cp", cv: "Capacité thermique isochore cv",
        w: "Vitesse du son", mu: "Viscosité dynamique μ", nu: "Viscosité cinématique ν", lambda: "Conductivité thermique λ",
        prandtl: "Nombre de Prandtl", z: "Facteur de compressibilité Z", tsat: "Température d'ébullition à cette pression",
        psat: "Pression de saturation à cette température", region: "Région IAPWS-IF97",
      },
      outOfRange: "Hors du domaine IAPWS-IF97 : 0–800 °C jusqu'à 1000 bar, ou 800–2000 °C jusqu'à 500 bar.",
      linkCopied: "Lien copié", valuesCopied: "Valeurs copiées", copyFailed: "Copie indisponible dans ce navigateur",
    },
    home: {
      title: "Propriétés de l'eau et de la vapeur – Calculateur et diagramme P-T interactif (IAPWS-IF97)",
      description: "Cliquez sur le diagramme pression–température pour obtenir les propriétés de l'eau et de la vapeur : masse volumique, enthalpie, entropie, cp, viscosité. Gratuit, IAPWS-IF97.",
      h1: "Propriétés de l'eau et de la vapeur d'eau",
      lead: "Cliquez sur le diagramme pression–température, ou saisissez une température et une pression, pour obtenir les propriétés thermodynamiques et de transport de l'eau ou de la vapeur en ce point.",
      chartTitle: "Diagramme pression–température de l'eau",
      chartAria: "Diagramme de phases pression–température de l'eau, interactif. Cliquez pour choisir un point, ou utilisez les flèches du clavier pour déplacer le point sélectionné.",
      hint: "Cliquez ou touchez le diagramme pour choisir un état. Clavier : les flèches déplacent le point (Maj pour de plus grands pas).",
      temperature: "Température", pressure: "Pression", tUnit: "Unité de température", pUnit: "Unité de pression",
      results: "Propriétés au point sélectionné",
      units: "Unités des résultats", si: "SI (métrique)", imp: "Anglo-saxonnes (US)",
      copyLink: "Copier le lien vers ce point", copyValues: "Copier les valeurs",
      property: "Propriété", value: "Valeur", unit: "Unité",
      sections: [
        ["Comment utiliser le diagramme", `
<p>Le graphique est le diagramme de phases de l'eau : la température en abscisse, la pression en ordonnée sur une échelle logarithmique. La ligne noire est la <strong>courbe de saturation</strong>, où l'eau liquide et la vapeur coexistent (ébullition et condensation). Au-dessus, l'eau est liquide ; en dessous, elle est à l'état de vapeur. La courbe se termine au <strong>point critique</strong> ({tc} °C, {pc} bar) ; au-delà de cette température et de cette pression, le fluide est supercritique et il n'y a plus de distinction entre liquide et gaz.</p>
<ol>
<li>Cliquez ou touchez un point du diagramme — ou saisissez une température et une pression dans les champs situés au-dessus.</li>
<li>Lisez la phase et toutes les propriétés dans le panneau de résultats.</li>
<li>Changez d'unités à tout moment (°C, K, °F ; bar, MPa, kPa, psi, atm ; résultats en SI ou en unités anglo-saxonnes).</li>
<li>Utilisez « Copier le lien vers ce point » pour partager ou retrouver un état.</li>
</ol>`],
        ["Propriétés calculées", `
<p>Pour chaque état, le calculateur fournit la masse volumique, le volume massique, l'enthalpie massique, l'énergie interne, l'entropie massique, les capacités thermiques isobare et isochore, la vitesse du son, les viscosités dynamique et cinématique, la conductivité thermique, le nombre de Prandtl et le facteur de compressibilité. Il indique aussi la température d'ébullition à la pression choisie et la pression de saturation à la température choisie, ce qui permet de savoir à quelle distance de l'ébullition se trouve l'état.</p>
<p>L'enthalpie, l'énergie interne et l'entropie sont des valeurs relatives : par convention IAPWS, l'énergie interne et l'entropie de l'eau liquide saturée sont nulles au point triple (0,01 °C).</p>`],
        ["Valeurs de référence", `
<p>Quelques états calculés par cette page, pour une vérification rapide avec vos propres tables de vapeur :</p>
{examples}
<p>Vous cherchez des données d'ébullition ? Consultez la <a href="{tableUrl}">table de vapeur saturée</a> par température et par pression.</p>`],
        ["Questions fréquentes", `
<details><summary>À quelle température l'eau bout-elle à une pression donnée ?</summary><p>Saisissez la pression et lisez « Température d'ébullition à cette pression ». À 1 atm (1,01325 bar), l'eau bout à {boil} °C ; à 10 bar, elle bout à {boil10} °C. La <a href="{tableUrl}">table de vapeur saturée</a> donne toute la courbe.</p></details>
<details><summary>Quelle est la différence entre vapeur saturée et vapeur surchauffée ?</summary><p>La vapeur saturée est une vapeur exactement à la température d'ébullition correspondant à sa pression, c'est-à-dire sur la courbe de saturation. La vapeur surchauffée est une vapeur à une température supérieure à ce point d'ébullition — tout point situé sous la courbe sur ce diagramme.</p></details>
<details><summary>Qu'est-ce que l'eau supercritique ?</summary><p>Au-dessus de {tc} °C et de {pc} bar, l'eau est un fluide supercritique : sa masse volumique varie continûment avec la pression et la température, sans ébullition. La masse volumique critique est de 322 kg/m³.</p></details>
<details><summary>Quelle formulation est utilisée, et avec quelle précision ?</summary><p>La page met en œuvre la formulation industrielle IAPWS 1997 (IAPWS-IF97), le standard international des tables de vapeur et des calculs de centrales, complétée par les formulations IAPWS 2008 (viscosité) et 2011 (conductivité thermique). L'implémentation reproduit les valeurs de vérification publiées dans le document IAPWS. Pour des travaux scientifiques exigeant l'incertitude la plus faible, l'IAPWS recommande plutôt la formulation IAPWS-95. Détails sur la page <a href="{aboutUrl}">méthode et sources</a>.</p></details>
<details><summary>Quel est le domaine de validité ?</summary><p>De 0 °C à 800 °C pour des pressions jusqu'à 1000 bar, et de 800 °C à 2000 °C pour des pressions jusqu'à 500 bar. Le diagramme affiche 0–800 °C ; les températures supérieures peuvent être saisies dans les champs. La glace (en dessous de 0 °C) n'est pas couverte.</p></details>
<details><summary>Pourquoi 100 °C à 1 atm donne-t-il de la vapeur ?</summary><p>À 1 atm, l'eau bout à {boil} °C, légèrement en dessous de 100 °C : un état à exactement 100 °C et 1,01325 bar est donc (de très peu) de la vapeur surchauffée. Sur la courbe de saturation elle-même, liquide et vapeur coexistent, et la pression et la température ne suffisent pas à fixer l'état — utilisez la table de vapeur saturée pour ces valeurs.</p></details>`],
      ],
      exampleHead: ["Température", "Pression", "Phase", "Masse volumique", "Enthalpie", "Entropie"],
    },
    table: {
      title: "Table de vapeur saturée – Propriétés de l'eau par température et par pression (IAPWS-IF97)",
      description: "Table de vapeur saturée de 0,01 °C à 370 °C et de 0,01 à 220 bar : pression de saturation, volume massique, enthalpie, chaleur latente, entropie. CSV gratuit.",
      h1: "Table de vapeur saturée",
      lead: "Propriétés de l'eau liquide saturée (f) et de la vapeur saturée (g) sur la courbe d'ébullition, calculées avec IAPWS-IF97. Pour tout autre état, utilisez le calculateur interactif.",
      byT: "Table de saturation par température",
      byP: "Table de saturation par pression",
      cols: { T: "Température", P: "Pression", vf: "v<sub>f</sub>", vg: "v<sub>g</sub>", hf: "h<sub>f</sub>", hfg: "h<sub>fg</sub>", hg: "h<sub>g</sub>", sf: "s<sub>f</sub>", sg: "s<sub>g</sub>" },
      legend: "f : liquide saturé · g : vapeur saturée · h<sub>fg</sub> = h<sub>g</sub> − h<sub>f</sub> : chaleur latente de vaporisation.",
      csv: "Télécharger en CSV",
      back: "Ouvrir le calculateur interactif",
      note: "La table s'arrête juste avant le point critique ({tc} °C, {pc} bar), où liquide et vapeur deviennent identiques et où la chaleur latente s'annule.",
    },
    about: {
      title: "Méthode, validation et sources – Propriétés de l'eau et de la vapeur (IAPWS-IF97)",
      description: "Fonctionnement du calculateur eau/vapeur : régions IAPWS-IF97, domaine de validité, validation sur les valeurs de vérification officielles et documents sources.",
      h1: "Méthode, validation et sources",
      body: `
<h2>Formulation</h2>
<p>Les propriétés thermodynamiques sont calculées avec la <a href="${SOURCES.if97}" rel="noopener">formulation industrielle IAPWS 1997 des propriétés thermodynamiques de l'eau et de la vapeur (IAPWS-IF97, révisée en 2007)</a>, publiée par l'International Association for the Properties of Water and Steam. La formulation découpe le plan pression–température en régions, chacune avec sa propre équation :</p>
<ul>
<li><strong>Région 1</strong> – liquide comprimé, jusqu'à 350 °C ;</li>
<li><strong>Région 2</strong> – vapeur, jusqu'à 800 °C ;</li>
<li><strong>Région 3</strong> – la zone autour du point critique, formulée en masse volumique et température ; ce site résout numériquement la masse volumique à partir de l'équation de base ;</li>
<li><strong>Région 4</strong> – la courbe de saturation ;</li>
<li><strong>Région 5</strong> – vapeur à haute température, 800–2000 °C jusqu'à 500 bar.</li>
</ul>
<p>La viscosité dynamique suit la <a href="${SOURCES.visc}" rel="noopener">formulation IAPWS 2008 de la viscosité de l'eau ordinaire</a> (sans terme d'amplification critique, comme recommandé pour l'usage industriel). La conductivité thermique suit la <a href="${SOURCES.cond}" rel="noopener">formulation IAPWS 2011 de la conductivité thermique de l'eau ordinaire</a>, variante industrielle.</p>
<h2>Domaine de validité</h2>
<p>0 °C ≤ T ≤ 800 °C pour p ≤ 1000 bar (100 MPa), et 800 °C &lt; T ≤ 2000 °C pour p ≤ 500 bar (50 MPa). En dehors de ce domaine, aucune valeur n'est renvoyée.</p>
<h2>Validation</h2>
<p>La bibliothèque de calcul est vérifiée automatiquement sur les valeurs de vérification pour programmes informatiques imprimées dans le document IAPWS-IF97 pour les régions 1, 2, 3 et 5, la courbe de saturation et la frontière entre les régions 2 et 3, ainsi que sur les valeurs de vérification du document IAPWS 2008 sur la viscosité. Elle a en outre été comparée, sur plusieurs centaines d'états aléatoires, à une implémentation open source indépendante.</p>
<h2>Limites</h2>
<ul>
<li>IAPWS-IF97 est conçue pour les calculs industriels. Pour les incertitudes les plus faibles, l'IAPWS recommande sa formulation scientifique, <a href="${SOURCES.iapws95}" rel="noopener">IAPWS-95</a>.</li>
<li>Très près du point critique, des propriétés comme la capacité thermique varient extrêmement vite ; une petite variation des entrées provoque une grande variation des résultats.</li>
<li>Eau ordinaire pure uniquement : ni glace, ni eau de mer, ni gaz ou sels dissous.</li>
<li>Cette page est un outil d'information fourni sans garantie. Ne vous y fiez pas seule pour un dimensionnement critique pour la sécurité.</li>
</ul>`,
    },
    legal: {
      title: "Mentions légales et politique de confidentialité",
      description: "Éditeur, hébergeur, cookies et publicité : informations légales de ce site.",
      h1: "Mentions légales et politique de confidentialité",
      publisher: "Éditeur", contact: "Contact", host: "Hébergeur", todo: "À COMPLÉTER",
      bodyNoAds: `
<h2>Données personnelles et cookies</h2>
<p>Ce site n'utilise ni compte utilisateur, ni cookie de mesure d'audience, ni cookie publicitaire. Les valeurs que vous saisissez sont traitées dans votre navigateur et ne sont envoyées à aucun serveur. L'hébergeur peut conserver des journaux techniques d'accès (adresse IP, date, page demandée) à des fins de sécurité.</p>`,
      bodyAds: `
<h2>Publicité et cookies</h2>
<p>Ce site est financé par la publicité diffusée par Google AdSense. Google et ses partenaires peuvent utiliser des cookies ou des identifiants similaires pour afficher et mesurer les annonces, y compris des annonces personnalisées, sous réserve de votre consentement lorsque la loi l'exige (Espace économique européen, Royaume-Uni, Suisse). Vous pouvez modifier votre choix à tout moment depuis le message de consentement, et consulter la façon dont Google utilise les données sur <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">policies.google.com/technologies/partner-sites</a>.</p>
<h2>Autres données personnelles</h2>
<p>Le site ne comporte ni compte utilisateur ni mesure d'audience propre. Les valeurs saisies dans le calculateur sont traitées dans votre navigateur et ne sont envoyées à aucun serveur. L'hébergeur peut conserver des journaux techniques d'accès (adresse IP, date, page demandée) à des fins de sécurité.</p>`,
      bodyEnd: `
<h2>Responsabilité</h2>
<p>Les valeurs sont calculées à partir de formulations internationales publiées et sont fournies à titre indicatif, sans garantie d'aucune sorte.</p>`,
    },
    notFound: { title: "Page introuvable", h1: "Page introuvable", body: "Cette page n'existe pas.", link: "Aller au calculateur" },
  },
};
