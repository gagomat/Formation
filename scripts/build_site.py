"""Génère les pages HTML du site à partir de site/data/graves.json.

    python scripts/build_site.py                     # sans URL publique
    python scripts/build_site.py            (adresse : https://tombtrotter.com)

Pages produites (dans site/) :
    index.html                 jeu (français)
    en/index.html              jeu (anglais)
    pays/index.html            liste des pays (français)
    pays/<slug>.html           une fiche par pays (français)
    en/countries/index.html    liste des pays (anglais)
    en/countries/<slug>.html   une fiche par pays (anglais)
    sitemap.xml, robots.txt    sauf si SITE_URL est vide (URL absolues requises)
"""
import html
import json
import os
import pathlib
import re
import shutil
import unicodedata
from collections import Counter, defaultdict

SITE = pathlib.Path(__file__).resolve().parent.parent / "site"
# Adresse publique du site (sitemap, canonical, hreflang). SITE_URL="" pour les désactiver.
SITE_URL = os.environ.get("SITE_URL", "https://tombtrotter.com").rstrip("/")
# Thème visuel (fichier site/themes/<THEME>.css, généré par build_themes.py).
THEME = "ofrenda"
MIN_PEOPLE = 3        # en dessous, pas de fiche pays (contenu trop mince)
MIN_PLAYABLE = 5      # minimum de personnalités avec photo pour proposer le jeu du pays

L = {
    "fr": {
        "site": "Tombtrotter",
        "tagline": "Le jeu des tombes célèbres",
        "game_desc": "Une personnalité, une carte du monde : devinez où elle est enterrée. "
                     "Défi quotidien de 5 manches, données ouvertes Wikidata.",
        "nf_title": "Page introuvable",
        "nf_text": "Cette page n’existe pas ou a été déplacée.",
        "play": "Jouer",
        "countries": "Pays",
        "countries_dir": "pays",
        "daily": "Défi du jour", "easy": "Libre · facile", "hard": "Libre · expert",
        "hint": "Indice : le pays (−30 %)",
        "click": "Cliquez sur la carte",
        "next": "Manche suivante",
        "result": "Résultat",
        "copy": "Copier mon résultat",
        "again": "Rejouer",
        "map_label": "Carte du monde : cliquez pour placer votre réponse",
        "credits": 'Données : <a href="https://www.wikidata.org/" target="_blank" rel="noopener">Wikidata</a> (CC0) · '
                   'Photos : <a href="https://commons.wikimedia.org/" target="_blank" rel="noopener">Wikimedia Commons</a> '
                   '(licences indiquées sur chaque fichier) · Carte : '
                   '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>, '
                   '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">contributeurs OpenStreetMap</a>',
        "idx_title": "Tombes célèbres par pays",
        "idx_intro": "Où reposent les personnalités du monde entier ? Choisissez un pays pour voir la carte "
                     "de leurs sépultures et jouer uniquement avec ce pays.",
        "n_people": lambda n: f"{n} personnalité{'s' if n > 1 else ''}",
        "c_title": lambda c: f"Tombes célèbres : {c}",
        "c_meta": lambda c, n, top: f"{c} : où sont enterrées les personnalités ? Carte de {n} sépultures célèbres"
                                    + (f" : {top}…" if top else "."),
        "c_intro": lambda c, n, m: f"{c} : <strong>{n} personnalité{'s' if n > 1 else ''}</strong> de notre base "
                                   f"{'y reposent' if n > 1 else 'y repose'}, dans <strong>{m} lieu{'x' if m > 1 else ''}</strong> "
                                   f"différent{'s' if m > 1 else ''}.",
        "c_top_places": "Lieux les plus représentés",
        "c_famous": "Parmi les plus connues",
        "c_play": lambda c: f"Jouer avec ce pays ▸",
        "c_list": "Toutes les sépultures, par lieu",
        "c_back": "← Tous les pays",
        "c_note": "Liste établie automatiquement à partir de Wikidata (personnes ayant au moins 50 articles "
                  "Wikipédia et un lieu de sépulture géolocalisé). Elle n'est pas exhaustive et peut contenir "
                  "des erreurs : chaque nom renvoie vers sa fiche Wikidata.",
        "c_note_local": "Ce pays étant très peuplé et moins couvert par les Wikipédia occidentales, "
                        "le seuil y est abaissé : les personnalités ayant au moins 10 articles Wikipédia "
                        "(5 si nécessaire) sont aussi incluses.",
        "bc": "av. J.-C.",
        "months": ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août",
                   "septembre", "octobre", "novembre", "décembre"],
    },
    "en": {
        "site": "Tombtrotter",
        "tagline": "The famous graves game",
        "game_desc": "One famous person, one world map: guess where they are buried. "
                     "A 5-round daily challenge built on Wikidata open data.",
        "nf_title": "Page not found",
        "nf_text": "This page doesn’t exist or has moved.",
        "play": "Play",
        "countries": "Countries",
        "countries_dir": "countries",
        "daily": "Daily challenge", "easy": "Free play · easy", "hard": "Free play · expert",
        "hint": "Hint: the country (−30%)",
        "click": "Click on the map",
        "next": "Next round",
        "result": "Result",
        "copy": "Copy my result",
        "again": "Play again",
        "map_label": "World map: click to place your guess",
        "credits": 'Data: <a href="https://www.wikidata.org/" target="_blank" rel="noopener">Wikidata</a> (CC0) · '
                   'Photos: <a href="https://commons.wikimedia.org/" target="_blank" rel="noopener">Wikimedia Commons</a> '
                   '(license shown on each file) · Map: '
                   '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>, '
                   '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>',
        "idx_title": "Famous graves by country",
        "idx_intro": "Where are the world's famous people buried? Pick a country to see a map of their "
                     "graves and play with that country only.",
        "n_people": lambda n: f"{n} {'people' if n > 1 else 'person'}",
        "c_title": lambda c: f"Famous graves: {c}",
        "c_meta": lambda c, n, top: f"{c}: where are famous people buried? Map of {n} notable graves"
                                    + (f": {top}…" if top else "."),
        "c_intro": lambda c, n, m: f"{c}: <strong>{n} notable {'people' if n > 1 else 'person'}</strong> from our database "
                                   f"{'rest' if n > 1 else 'rests'} here, across <strong>{m} different place{'s' if m > 1 else ''}</strong>.",
        "c_top_places": "Most represented places",
        "c_famous": "Among the best known",
        "c_play": lambda c: "Play this country ▸",
        "c_list": "All graves, by place",
        "c_back": "← All countries",
        "c_note": "This list is built automatically from Wikidata (people with at least 50 Wikipedia "
                  "articles and a geolocated burial place). It is not exhaustive and may contain errors: "
                  "each name links to its Wikidata entry.",
        "c_note_local": "Because this country is very populous and less covered by Western Wikipedias, "
                        "the threshold is lowered here: people with at least 10 Wikipedia articles "
                        "(5 if needed) are also included.",
        "bc": "BC",
        "months": ["January", "February", "March", "April", "May", "June", "July", "August",
                   "September", "October", "November", "December"],
    },
    "es": {
        "site": "Tombtrotter",
        "tagline": "El juego de las tumbas famosas",
        "game_desc": "Una celebridad, un mapa del mundo: adivina dónde está enterrada. "
                     "Reto diario de 5 rondas con datos abiertos de Wikidata.",
        "nf_title": "Página no encontrada",
        "nf_text": "Esta página no existe o se ha movido.",
        "play": "Jugar",
        "countries": "Países",
        "countries_dir": "paises",
        "daily": "Reto del día", "easy": "Libre · fácil", "hard": "Libre · experto",
        "hint": "Pista: el país (−30 %)",
        "click": "Haz clic en el mapa",
        "next": "Siguiente ronda",
        "result": "Resultado",
        "copy": "Copiar mi resultado",
        "again": "Jugar de nuevo",
        "map_label": "Mapa del mundo: haz clic para colocar tu respuesta",
        "credits": 'Datos: <a href="https://www.wikidata.org/" target="_blank" rel="noopener">Wikidata</a> (CC0) · '
                   'Fotos: <a href="https://commons.wikimedia.org/" target="_blank" rel="noopener">Wikimedia Commons</a> '
                   '(licencia indicada en cada archivo) · Mapa: '
                   '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>, '
                   '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">colaboradores de OpenStreetMap</a>',
        "idx_title": "Tumbas famosas por país",
        "idx_intro": "¿Dónde están enterradas las celebridades de todo el mundo? Elige un país para ver el "
                     "mapa de sus tumbas y jugar solo con ese país.",
        "n_people": lambda n: f"{n} {'personalidades' if n > 1 else 'personalidad'}",
        "c_title": lambda c: f"Tumbas famosas: {c}",
        "c_meta": lambda c, n, top: f"{c}: ¿dónde están enterradas las celebridades? Mapa de {n} tumbas famosas"
                                    + (f": {top}…" if top else "."),
        "c_intro": lambda c, n, m: f"{c}: <strong>{n} {'personalidades' if n > 1 else 'personalidad'}</strong> de nuestra base "
                                   f"{'descansan' if n > 1 else 'descansa'} aquí, en <strong>{m} "
                                   f"{'lugares distintos' if m > 1 else 'lugar'}</strong>.",
        "c_top_places": "Lugares con más tumbas",
        "c_famous": "Entre las más conocidas",
        "c_play": lambda c: "Jugar con este país ▸",
        "c_list": "Todas las tumbas, por lugar",
        "c_back": "← Todos los países",
        "c_note": "Lista elaborada automáticamente a partir de Wikidata (personas con al menos 50 artículos "
                  "en Wikipedia y un lugar de sepultura geolocalizado). No es exhaustiva y puede contener "
                  "errores: cada nombre enlaza a su ficha de Wikidata.",
        "c_note_local": "Como este país es muy poblado y está menos cubierto por las Wikipedias occidentales, "
                        "el umbral es más bajo: también se incluyen personas con al menos 10 artículos "
                        "en Wikipedia (5 si es necesario).",
        "bc": "a. C.",
        "day1": "1",
        "months": ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
                   "septiembre", "octubre", "noviembre", "diciembre"],
    },
    "pt": {
        "site": "Tombtrotter",
        "tagline": "O jogo dos túmulos famosos",
        "game_desc": "Uma celebridade, um mapa-múndi: adivinhe onde ela está enterrada. "
                     "Desafio diário de 5 rodadas com dados abertos do Wikidata.",
        "nf_title": "Página não encontrada",
        "nf_text": "Esta página não existe ou foi movida.",
        "play": "Jogar",
        "countries": "Países",
        "countries_dir": "paises",
        "daily": "Desafio do dia", "easy": "Livre · fácil", "hard": "Livre · especialista",
        "hint": "Dica: o país (−30%)",
        "click": "Clique no mapa",
        "next": "Próxima rodada",
        "result": "Resultado",
        "copy": "Copiar meu resultado",
        "again": "Jogar de novo",
        "map_label": "Mapa-múndi: clique para marcar sua resposta",
        "credits": 'Dados: <a href="https://www.wikidata.org/" target="_blank" rel="noopener">Wikidata</a> (CC0) · '
                   'Fotos: <a href="https://commons.wikimedia.org/" target="_blank" rel="noopener">Wikimedia Commons</a> '
                   '(licença indicada em cada arquivo) · Mapa: '
                   '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>, '
                   '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">colaboradores do OpenStreetMap</a>',
        "idx_title": "Túmulos famosos por país",
        "idx_intro": "Onde estão enterradas as celebridades do mundo todo? Escolha um país para ver o mapa "
                     "dos túmulos e jogar só com esse país.",
        "n_people": lambda n: f"{n} {'personalidades' if n > 1 else 'personalidade'}",
        "c_title": lambda c: f"Túmulos famosos: {c}",
        "c_meta": lambda c, n, top: f"{c}: onde estão enterradas as celebridades? Mapa de {n} túmulos famosos"
                                    + (f": {top}…" if top else "."),
        "c_intro": lambda c, n, m: f"{c}: <strong>{n} {'personalidades' if n > 1 else 'personalidade'}</strong> da nossa base "
                                   f"{'descansam' if n > 1 else 'descansa'} aqui, em <strong>{m} "
                                   f"{'locais diferentes' if m > 1 else 'local'}</strong>.",
        "c_top_places": "Locais com mais túmulos",
        "c_famous": "Entre as mais conhecidas",
        "c_play": lambda c: "Jogar com este país ▸",
        "c_list": "Todos os túmulos, por local",
        "c_back": "← Todos os países",
        "c_note": "Lista gerada automaticamente a partir do Wikidata (pessoas com pelo menos 50 artigos "
                  "na Wikipédia e um local de sepultamento geolocalizado). Não é exaustiva e pode conter "
                  "erros: cada nome leva à sua ficha no Wikidata.",
        "c_note_local": "Como este país é muito populoso e menos coberto pelas Wikipédias ocidentais, "
                        "o limite é menor aqui: também são incluídas pessoas com pelo menos 10 artigos "
                        "na Wikipédia (5 se necessário).",
        "bc": "a.C.",
        "day1": "1º",
        "months": ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto",
                   "setembro", "outubro", "novembro", "dezembro"],
    },
}

# Préfixe d'URL de chaque langue (le français est à la racine).
PREFIX = {"fr": "", "en": "en/", "es": "es/", "pt": "pt/"}


def depth(prefix):
    """Chemin relatif vers la racine depuis le dossier d'une langue."""
    return "../" * prefix.count("/")


def e(s):
    return html.escape(s or "", quote=True)


def l10(obj, lang):
    return (obj or {}).get(lang) or (obj or {}).get("en") or (obj or {}).get("fr") or ""


def slugify(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "x"


def fmt_date(iso, lang):
    """Mêmes règles que app.js : année seule avant 1583, au 1er janvier, et av. J.-C."""
    if not iso:
        return "?"
    neg = iso.startswith("-")
    parts = [int(x) for x in iso.lstrip("-").split("-")]
    y, m, d = (parts + [0, 0])[:3]
    year = f"{y + 1} {L[lang]['bc']}" if neg else str(y)
    if neg or y < 1583 or not m or not d or (m == 1 and d == 1):
        return year
    month = L[lang]["months"][m - 1]
    if lang == "en":
        return f"{month} {d}, {year}"
    if lang in ("es", "pt"):
        return f"{L[lang]['day1'] if d == 1 else d} de {month} de {year}"
    return f"{'1er' if d == 1 else d} {month} {year}"


def thumb(url, w):
    return (url or "").replace("http:", "https:", 1) + f"?width={w}"


def head(lang, title, desc, root, alternates, extra="", seo=True):
    alt = ""
    canon = ""
    if SITE_URL and seo:
        for lg, path in alternates.items():
            alt += f'  <link rel="alternate" hreflang="{lg}" href="{SITE_URL}/{path}">\n'
        alt += f'  <link rel="alternate" hreflang="x-default" href="{SITE_URL}/{alternates["en"]}">\n'
        canon = f'  <link rel="canonical" href="{SITE_URL}/{alternates[lang]}">\n'
    return f"""<!doctype html>
<html lang="{lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{e(title)}</title>
  <meta name="description" content="{e(desc)}">
  <meta property="og:title" content="{e(title)}">
  <meta property="og:description" content="{e(desc)}">
{canon}{alt}  <link rel="stylesheet" href="{root}vendor/maplibre/maplibre-gl.css">
  <link rel="stylesheet" href="{root}style.css">
  <link rel="stylesheet" href="{root}themes/{THEME}.css">
{extra}</head>
"""


LANG_NAMES = {"fr": "Français", "en": "English", "es": "Español", "pt": "Português"}


def header(lang, root, alternates, current):
    t = L[lang]
    home = f"{root}{PREFIX[lang]}" or "./"
    cdir = f"{root}{PREFIX[lang]}{t['countries_dir']}/"
    langs = " ".join(
        f'<a href="{root}{alternates[lg]}" hreflang="{lg}" lang="{lg}">{lg.upper()}</a>' if lg != lang
        else f'<span aria-current="true" title="{LANG_NAMES[lg]}">{lg.upper()}</span>'
        for lg in L)
    return f"""<header class="top">
  <a class="brand" href="{home}"><span class="brand-mark" aria-hidden="true"></span>{e(t['site'])}</a>
  <nav class="site-nav">
    <a href="{home}"{' aria-current="page"' if current == 'play' else ''}>{t['play']}</a>
    <a href="{cdir}"{' aria-current="page"' if current == 'countries' else ''}>{t['countries']}</a>
    <span class="langs">{langs}</span>
  </nav>
</header>
"""


def footer(lang):
    return f'<footer class="foot">{L[lang]["credits"]}</footer>\n'


def game_page(lang):
    t = L[lang]
    root = depth(PREFIX[lang])
    alternates = {lg: PREFIX[lg] for lg in L}
    return head(lang, f"{t['site']} — {t['tagline']}", t["game_desc"], root, alternates) + f"""<body class="game-page" data-root="{root}">
{header(lang, root, alternates, 'play')}
<div class="modes-bar">
  <nav class="modes" aria-label="Mode">
    <button data-mode="daily" class="active">{t['daily']}</button>
    <button data-mode="easy">{t['easy']}</button>
    <button data-mode="hard">{t['hard']}</button>
  </nav>
</div>
<main class="game">
  <aside class="card" id="card">
    <div class="round" id="round"></div>
    <figure class="portrait">
      <img id="photo" alt="" referrerpolicy="no-referrer">
      <figcaption id="photo-credit"></figcaption>
    </figure>
    <h1 id="name" class="person"></h1>
    <p class="dates" id="dates"></p>
    <p class="desc" id="desc"></p>
    <div class="actions">
      <button id="hint" class="secondary">{t['hint']}</button>
      <button id="guess" class="primary" disabled>{t['click']}</button>
    </div>
    <div id="result" class="result" hidden>
      <p class="score" id="score"></p>
      <p id="answer"></p>
      <p class="links" id="links"></p>
      <button id="next" class="primary">{t['next']}</button>
    </div>
    <div id="summary" class="summary" hidden>
      <h2>{t['result']}</h2>
      <p class="total" id="total"></p>
      <pre id="share-text"></pre>
      <div class="actions">
        <button id="share" class="primary">{t['copy']}</button>
        <button id="again" class="secondary">{t['again']}</button>
      </div>
      <p class="muted" id="comeback"></p>
    </div>
    <p class="total-running" id="running"></p>
  </aside>
  <section class="map-wrap">
    <div id="map" role="application" aria-label="{e(t['map_label'])}"></div>
  </section>
</main>
{footer(lang)}<script src="{root}vendor/maplibre/maplibre-gl.js"></script>
<script src="{root}maptheme.js"></script>
<script src="{root}i18n.js"></script>
<script src="{root}app.js"></script>
</body>
</html>
"""


def not_found_page(lang):
    """Page 404 servie par Cloudflare pour toute adresse inconnue de la langue :
    liens absolus (/…), car l'adresse demandée peut être n'importe où."""
    t = L[lang]
    root = "/"
    alternates = {lg: PREFIX[lg] for lg in L}
    home = f"/{PREFIX[lang]}"
    return head(lang, f"{t['nf_title']} — {t['site']}", t["nf_text"], root, alternates,
                '  <meta name="robots" content="noindex">\n', seo=False) + f"""<body>
{header(lang, root, alternates, '')}
<main class="page">
  <h1>{t['nf_title']}</h1>
  <p class="lead">{t['nf_text']}</p>
  <p><a class="button primary" href="{home}">{t['play']}</a></p>
  <p><a href="{home}{t['countries_dir']}/">{t['countries']}</a></p>
</main>
{footer(lang)}</body>
</html>
"""


def country_index(lang, countries, slugs):
    t = L[lang]
    root = depth(PREFIX[lang]) + "../"
    alternates = {lg: f"{PREFIX[lg]}{L[lg]['countries_dir']}/" for lg in L}
    items = sorted(countries.items(), key=lambda kv: (-len(kv[1]["people"]), l10(kv[1]["label"], lang)))
    lis = "\n".join(
        f'    <li><a href="{slugs[lang][q]}">{e(l10(c["label"], lang))}</a> '
        f'<span class="muted">{t["n_people"](len(c["people"]))}</span></li>'
        for q, c in items)
    return head(lang, f"{t['idx_title']} — {t['site']}", t["idx_intro"], root, alternates) + f"""<body>
{header(lang, root, alternates, 'countries')}
<main class="page">
  <h1>{t['idx_title']}</h1>
  <p class="lead">{t['idx_intro']}</p>
  <ul class="country-list">
{lis}
  </ul>
</main>
{footer(lang)}</body>
</html>
"""


def country_page(lang, qid, c, slugs):
    t = L[lang]
    root = depth(PREFIX[lang]) + "../"
    name = l10(c["label"], lang)
    people = c["people"]
    # Adresses sans « .html » : c'est la forme servie par Cloudflare (html_handling
    # « auto-trailing-slash » redirige /x.html vers /x).
    alternates = {lg: f"{PREFIX[lg]}{L[lg]['countries_dir']}/{slugs[lg][qid]}" for lg in L}

    by_place = defaultdict(list)
    for p in people:
        by_place[p["burial"]["qid"]].append(p)
    places = sorted(by_place.values(), key=lambda ps: (-len(ps), l10(ps[0]["burial"]["name"], lang)))
    famous = people[:6]  # déjà triés par notoriété
    top_names = ", ".join(l10(p["name"], lang) for p in people[:3])

    top_places = "".join(
        f"<li>{e(l10(ps[0]['burial']['name'], lang))} <span class=\"muted\">({len(ps)})</span></li>"
        for ps in places[:5] if len(ps) > 1)
    top_block = f"<h2>{t['c_top_places']}</h2><ul>{top_places}</ul>" if top_places else ""

    cards = "".join(
        f"""<li><img loading="lazy" referrerpolicy="no-referrer" src="{e(thumb(p['img'], 120))}" alt="">
        <span><strong>{e(l10(p['name'], lang))}</strong><br><span class="muted">{e(l10(p['burial']['name'], lang))}</span></span></li>"""
        if p.get("img") else
        f"<li><span><strong>{e(l10(p['name'], lang))}</strong><br><span class=\"muted\">{e(l10(p['burial']['name'], lang))}</span></span></li>"
        for p in famous)

    local_note = " " + t["c_note_local"] if any(p["sitelinks"] < 50 for p in people) else ""
    playable = sum(1 for p in people if p.get("img")) >= MIN_PLAYABLE
    game_href = f"{root}{PREFIX[lang]}?c={qid}"
    play = f'<p><a class="button primary" href="{game_href}">{e(t["c_play"](name))}</a></p>' if playable else ""

    sections = []
    for ps in places:
        b = ps[0]["burial"]
        rows = "".join(
            f'<li><a href="https://www.wikidata.org/wiki/{p["qid"]}" target="_blank" rel="noopener">'
            f'{e(l10(p["name"], lang))}</a> <span class="muted">({e(fmt_date(p["birth"], lang))} – '
            f'{e(fmt_date(p["death"], lang))})</span>'
            + (f' — {e(l10(p["desc"], lang))}' if l10(p["desc"], lang) else "") + "</li>"
            for p in ps)
        sections.append(
            f'<section class="place"><h3><a href="https://www.wikidata.org/wiki/{b["qid"]}" target="_blank" '
            f'rel="noopener">{e(l10(b["name"], lang))}</a></h3><ul>{rows}</ul></section>')

    pts = [[p["burial"]["lon"], p["burial"]["lat"], l10(p["name"], lang), l10(p["burial"]["name"], lang)]
           for p in people]
    pts_json = json.dumps(pts, ensure_ascii=False).replace("</", "<\\/")

    return head(lang, f"{t['c_title'](name)} — {t['site']}", t["c_meta"](name, len(people), top_names),
                root, alternates) + f"""<body>
{header(lang, root, alternates, 'countries')}
<main class="page">
  <p><a href="./">{t['c_back']}</a></p>
  <h1>{e(t['c_title'](name))}</h1>
  <p class="lead">{t['c_intro'](e(name), len(people), len(places))}</p>
  {play}
  <div id="cmap" class="country-map" role="img" aria-label="{e(t['c_title'](name))}"></div>
  <h2>{t['c_famous']}</h2>
  <ul class="famous">{cards}</ul>
  {top_block}
  <h2>{t['c_list']}</h2>
  {''.join(sections)}
  <p class="muted note">{t['c_note']}{local_note}</p>
</main>
{footer(lang)}<script id="pts" type="application/json">{pts_json}</script>
<script src="{root}vendor/maplibre/maplibre-gl.js"></script>
<script src="{root}maptheme.js"></script>
<script src="{root}country.js"></script>
</body>
</html>
"""


def main():
    data = json.loads((SITE / "data" / "graves.json").read_text())
    countries = {}
    for p in data["people"]:
        q = p["burial"]["country"]
        if q and q in data["countries"]:
            countries.setdefault(q, {"label": data["countries"][q], "people": []})["people"].append(p)
    countries = {q: c for q, c in countries.items() if len(c["people"]) >= MIN_PEOPLE}

    slugs = {}
    for lang in L:
        used = Counter()
        slugs[lang] = {}
        for q in sorted(countries, key=lambda q: int(q[1:])):
            s = slugify(l10(countries[q]["label"], lang))
            used[s] += 1
            slugs[lang][q] = s if used[s] == 1 else f"{s}-{q.lower()}"

    # Nettoyage des pages générées précédemment.
    for d in [SITE / "pays"] + [SITE / PREFIX[lg] for lg in L if PREFIX[lg]]:
        if d.exists():
            shutil.rmtree(d)

    urls = []
    for lang in L:
        out = SITE / PREFIX[lang]
        cdir = out / L[lang]["countries_dir"]
        cdir.mkdir(parents=True, exist_ok=True)
        (out / "index.html").write_text(game_page(lang))
        (out / "404.html").write_text(not_found_page(lang))
        (cdir / "index.html").write_text(country_index(lang, countries, slugs))
        urls += [PREFIX[lang], f"{PREFIX[lang]}{L[lang]['countries_dir']}/"]
        for q, c in countries.items():
            (cdir / f"{slugs[lang][q]}.html").write_text(country_page(lang, q, c, slugs))
            urls.append(f"{PREFIX[lang]}{L[lang]['countries_dir']}/{slugs[lang][q]}")

    for f in ("sitemap.xml", "robots.txt"):
        (SITE / f).unlink(missing_ok=True)
    if SITE_URL:
        body = "".join(f"  <url><loc>{SITE_URL}/{u}</loc></url>\n" for u in urls)
        (SITE / "sitemap.xml").write_text(
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + body + "</urlset>\n")
        (SITE / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {SITE_URL}/sitemap.xml\n")

    print(f"{len(countries)} pays avec au moins {MIN_PEOPLE} personnalités, {len(urls)} pages générées")


if __name__ == "__main__":
    main()
