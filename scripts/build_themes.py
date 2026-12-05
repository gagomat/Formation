"""Génère les thèmes visuels du site : site/themes/<nom>.css

    python scripts/build_themes.py

Chaque thème définit des jetons (couleurs, polices, rayons, ombres), les
images des épingles de la carte (SVG intégrés en data URI), la teinte de la
carte (style OpenFreeMap + couleurs terre/eau/libellés) et ses décors propres.
La structure commune est dans site/style.css.

Polices : fichiers WOFF2 auto-hébergés dans site/fonts/ (licence SIL OFL),
copiés depuis les paquets npm @fontsource/* (voir FONTS ci-dessous).
"""
import pathlib
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "site" / "themes"


def svg(markup):
    """SVG -> data URI utilisable dans url()."""
    return "url(\"data:image/svg+xml," + urllib.parse.quote(markup, safe=" =:/;,'-.#()") .replace("#", "%23") + "\")"


def font_face(family, file, weight=400, subsets=("latin", "latin-ext")):
    rules = []
    ranges = {
        "latin": "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, "
                 "U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
        "latin-ext": "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, "
                     "U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, "
                     "U+2C60-2C7F, U+A720-A7FF",
    }
    for sub in subsets:
        rules.append(
            f"@font-face {{ font-family: '{family}'; font-style: normal; font-weight: {weight}; font-display: swap;\n"
            f"  src: url('../fonts/{file}-{sub}-{weight}-normal.woff2') format('woff2');\n"
            f"  unicode-range: {ranges[sub]}; }}")
    return "\n".join(rules)


# Polices à copier depuis @fontsource/<paquet>@5.3.0 : (paquet, graisses, sous-ensembles)
FONTS = {
    "sancreek": ([400], ["latin", "latin-ext"]),
    "karla": ([400, 700], ["latin", "latin-ext"]),
    "im-fell-english": ([400], ["latin"]),
    "alegreya-sans": ([400, 700], ["latin", "latin-ext"]),
    "fredoka": ([400, 600, 700], ["latin", "latin-ext"]),
}

# ---------------------------------------------------------------- dessins

TEARDROP = "M13 1C6.4 1 1 6.4 1 13c0 9 12 23.5 12 23.5S25 22 25 13C25 6.4 19.6 1 13 1z"


def classic_pin(fill):
    return svg(f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 26 38'><path d='{TEARDROP}' fill='{fill}' "
               f"stroke='#fff' stroke-width='2'/><circle cx='13' cy='13' r='4.5' fill='#fff'/></svg>")


def circle_path(cx, cy, r):
    return f"M{cx - r} {cy}a{r} {r} 0 1 0 {2 * r} 0a{r} {r} 0 1 0 {-2 * r} 0Z"


def papel_picado():
    """Bande de papel picado : fanions découpés (losange, ronds) sur une ficelle."""
    colors = ["#E4007C", "#F29A0E", "#00A6A6", "#9B5DE5", "#FFD23F"]
    w, gap = 52, 8
    parts = ["<line x1='0' y1='3' x2='300' y2='3' stroke='#F7EAD8' stroke-width='1.5' opacity='.7'/>"]
    for i, c in enumerate(colors):
        x = i * (w + gap) + gap / 2
        zig = "".join(f"L{x + w - k * w / 8} {44 if k % 2 == 0 else 37} " for k in range(1, 8))
        outer = f"M{x} 3H{x + w}V37 L{x + w - w / 16} 41 {zig}L{x} 37Z"
        cx = x + w / 2
        holes = (f"M{cx} 11L{cx + 7} 20L{cx} 29L{cx - 7} 20Z"
                 + circle_path(x + 10, 11, 2.4) + circle_path(x + w - 10, 11, 2.4)
                 + circle_path(x + 10, 29, 2.4) + circle_path(x + w - 10, 29, 2.4)
                 + circle_path(cx, 20, 1.8))
        parts.append(f"<path d='{outer}{holes}' fill='{c}' fill-rule='evenodd'/>")
    return svg(f"<svg xmlns='http://www.w3.org/2000/svg' width='300' height='46' viewBox='0 0 300 46'>{''.join(parts)}</svg>")


def marigold(cx, cy, scale=1.0):
    """Fleur de cempasúchil (rose d'Inde) : deux couronnes de pétales."""
    import math
    out = []
    for k in range(11):
        a = 2 * math.pi * k / 11
        out.append(f"<circle cx='{cx + 8.5 * scale * math.cos(a):.2f}' cy='{cy + 8.5 * scale * math.sin(a):.2f}' "
                   f"r='{5 * scale:.2f}' fill='#E07A00'/>")
    for k in range(8):
        a = 2 * math.pi * k / 8 + .3
        out.append(f"<circle cx='{cx + 4.6 * scale * math.cos(a):.2f}' cy='{cy + 4.6 * scale * math.sin(a):.2f}' "
                   f"r='{4 * scale:.2f}' fill='#FFB627'/>")
    out.append(f"<circle cx='{cx}' cy='{cy}' r='{2.6 * scale:.2f}' fill='#B8460B'/>")
    return "".join(out)


def ofrenda_truth():
    return svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 36 48'>"
               "<path d='M18 47V30' stroke='#3C8D2F' stroke-width='3' stroke-linecap='round'/>"
               "<path d='M18 40c-5-1-8-4-9-8 5 0 8 3 9 8z' fill='#3C8D2F'/>"
               + marigold(18, 16) + "</svg>")


def ofrenda_guess():
    return svg(f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 26 38'><path d='{TEARDROP}' fill='#00A6A6' "
               "stroke='#F7EAD8' stroke-width='2'/><path d='M13 7l1.8 3.9 4.2.5-3.1 2.9.8 4.2-3.7-2.1-3.7 2.1.8-4.2-3.1-2.9 4.2-.5z' fill='#F7EAD8'/></svg>")


def calavera():
    """Calavera stylisée (crâne en sucre) : fleur au front, yeux cerclés de rose."""
    return svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 44'>"
               "<path d='M20 2C9.5 2 3 9.5 3 18.5c0 6 3 10.5 7 12.8V38a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3v-6.7"
               "c4-2.3 7-6.8 7-12.8C37 9.5 30.5 2 20 2z' fill='#F7EAD8'/>"
               "<circle cx='13' cy='20' r='5.2' fill='#2A1742'/><circle cx='27' cy='20' r='5.2' fill='#2A1742'/>"
               "<circle cx='13' cy='20' r='5.2' fill='none' stroke='#E4007C' stroke-width='1.8' stroke-dasharray='2 1.6'/>"
               "<circle cx='27' cy='20' r='5.2' fill='none' stroke='#E4007C' stroke-width='1.8' stroke-dasharray='2 1.6'/>"
               "<circle cx='13' cy='20' r='1.6' fill='#00A6A6'/><circle cx='27' cy='20' r='1.6' fill='#00A6A6'/>"
               "<path d='M20 25.5l-2.4 3.6h4.8z' fill='#2A1742'/>"
               "<path d='M13.5 33.5h13M16.5 33.5v5M20 33.5v5M23.5 33.5v5' stroke='#2A1742' stroke-width='1.3'/>"
               + marigold(20, 9.5, .42) + "</svg>")


def compass():
    return svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'>"
               "<circle cx='20' cy='20' r='17' fill='none' stroke='#C9A45C' stroke-width='1.4'/>"
               "<circle cx='20' cy='20' r='13.5' fill='none' stroke='#C9A45C' stroke-width='.8' stroke-dasharray='1 2'/>"
               "<path d='M20 2l3 15-3 3-3-3z' fill='#C9A45C'/><path d='M20 38l-3-15 3-3 3 3z' fill='#8A6D35'/>"
               "<path d='M2 20l15-3 3 3-3 3z' fill='#8A6D35'/><path d='M38 20l-15 3-3-3 3-3z' fill='#8A6D35'/>"
               "<path d='M8 8l10 9-1 1zM32 32l-10-9 1-1zM32 8l-9 10-1-1zM8 32l9-10 1 1z' fill='#C9A45C' opacity='.7'/>"
               "<circle cx='20' cy='20' r='2' fill='#2E2117' stroke='#C9A45C'/></svg>")


def treasure_x():
    return svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 34 34'>"
               "<path d='M6 6c6 5 15 15 22 22M28 6C22 12 12 21 6 28' stroke='#F3E6C8' stroke-width='9' stroke-linecap='round' fill='none'/>"
               "<path d='M6 6c6 5 15 15 22 22M28 6C22 12 12 21 6 28' stroke='#8F2D22' stroke-width='5.5' stroke-linecap='round' fill='none'/></svg>")


def brass_pin():
    return svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 38'>"
               "<path d='M12 20v17' stroke='#5B4A33' stroke-width='2' stroke-linecap='round'/>"
               "<circle cx='12' cy='12' r='10' fill='#B08D3C' stroke='#2E2117' stroke-width='1.6'/>"
               "<circle cx='8.5' cy='8.5' r='3.2' fill='#F2DFA6' opacity='.85'/></svg>")


def paper_noise(opacity):
    return svg("<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'>"
               "<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/>"
               "<feColorMatrix values='0 0 0 0 .18  0 0 0 0 .13  0 0 0 0 .09  0 0 0 " + str(opacity) + " 0'/></filter>"
               "<rect width='100%' height='100%' filter='url(#n)'/></svg>")


def pawn():
    return svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 38'>"
               "<ellipse cx='14' cy='34' rx='11' ry='3.5' fill='#231942'/>"
               "<path d='M5 33c0-4 3-6 5.5-8.5L9 20h10l-1.5 4.5C20 27 23 29 23 33z' fill='#6B4FD8' stroke='#231942' stroke-width='2.2' stroke-linejoin='round'/>"
               "<circle cx='14' cy='11' r='8' fill='#6B4FD8' stroke='#231942' stroke-width='2.2'/>"
               "<circle cx='11.2' cy='8.2' r='2.4' fill='#fff' opacity='.7'/></svg>")


def tombstone():
    return svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 34 40'>"
               "<ellipse cx='17' cy='35' rx='15' ry='4.5' fill='#FFD23F' stroke='#231942' stroke-width='2.2'/>"
               "<path d='M6 34V15C6 8.4 11 3 17 3s11 5.4 11 12v19z' fill='#D9DCEF' stroke='#231942' stroke-width='2.2' stroke-linejoin='round'/>"
               "<path d='M17 10v12M12 14.5h10' stroke='#231942' stroke-width='2.4' stroke-linecap='round'/>"
               "<path d='M10 28h14' stroke='#231942' stroke-width='1.6' stroke-linecap='round' opacity='.5'/></svg>")


# ---------------------------------------------------------------- thèmes

THEMES = {}

THEMES["classique"] = """
:root {
  --bg: #f4f1ea; --panel: #ffffff; --ink: #1f1d1a; --muted: #6b665d; --line: #ddd6c8;
  --accent: #2f5d50; --accent-ink: #ffffff; --score: #9a6f00;
  --map-style: liberty; --route: #c0392b; --truth-dot: #2f5d50;
  --pin-guess-img: %(pin_guess)s;
  --pin-truth-img: %(pin_truth)s;
}
""" % {"pin_guess": classic_pin("#c0392b"), "pin_truth": classic_pin("#2f5d50")}

THEMES["ofrenda"] = font_face("Sancreek", "sancreek/sancreek") + "\n" + \
    font_face("Karla", "karla/karla", 400) + "\n" + font_face("Karla", "karla/karla", 700) + """
/* Ofrenda : inspiré du Día de Muertos. Nuit violette, cempasúchil (rose d'Inde),
   rose mexicain et turquoise ; papel picado en tête, chemin de pétales sur la carte. */
:root {
  --bg: #1D0F2E; --panel: #2A1742; --ink: #F7EAD8; --muted: #CDB8DE; --line: #4B3068;
  --accent: #F29A0E; --accent-ink: #2A1742; --score: #FFB627; --link: #FF7AC0; --focus: #00C2C2;
  --font-display: 'Sancreek', Georgia, serif; --font-body: 'Karla', system-ui, sans-serif;
  --person-weight: 400; --person-size: 1.6rem; --brand-weight: 400; --brand-size: 1.6rem; --brand-ink: #FFB627;
  --header-bg: #1D0F2E; --header-muted: #CDB8DE;
  --mode-active: #E4007C; --mode-active-ink: #FFFFFF;
  --radius: 6px;
  --photo-frame: 0 0 0 4px #E4007C, 0 0 0 9px #F29A0E, 0 10px 30px rgba(242,154,14,.25);
  --photo-bg: #3A2259;
  --map-style: dark; --map-land: #2B1846; --map-water: #130822; --map-label: #E9D8F4; --map-halo: #1D0F2E; --map-boundary: #8A64B0; --map-road: #3A2259;
  --route: #F29A0E; --route-dash: 0.2 1.6; --route-width: 5; --truth-dot: #F29A0E; --attrib-bg: rgba(29,15,46,.85); --attrib-ink: #CDB8DE;
  --pin-guess-img: %(guess)s;
  --pin-truth-img: %(truth)s; --pin-truth-w: 34px; --pin-truth-h: 46px;
  --brand-mark: %(mark)s; --brand-mark-size: 34px;
}
.top { padding-top: 52px; }
.top::before {
  content: ""; position: absolute; left: 0; right: 0; top: 0; height: 46px;
  background: %(picado)s repeat-x 0 0 / 300px 46px; pointer-events: none;
}
.modes-bar { background: #241238; }
.modes button { background: transparent; color: var(--ink); border-color: #5A3A7C; }
.score, .total { text-shadow: 0 0 18px rgba(255,182,39,.45); font-weight: 400; }
.person { color: #FFE9C7; }
.card { background: linear-gradient(180deg, #2A1742 0%%, #241238 100%%); }
button.secondary { border-color: #E4007C; color: #FFD6EC; }
.page h1 { font-size: 2.3rem; color: #FFB627; }
.famous li { background: #2A1742; }
""" % {"guess": ofrenda_guess(), "truth": ofrenda_truth(), "mark": calavera(), "picado": papel_picado()}

THEMES["tresor"] = font_face("IM Fell English", "im-fell-english/im-fell-english", 400, ("latin",)) + "\n" + \
    font_face("Alegreya Sans", "alegreya-sans/alegreya-sans", 400) + "\n" + \
    font_face("Alegreya Sans", "alegreya-sans/alegreya-sans", 700) + """
/* Carnet d'explorateur : chasse au trésor. Papier kraft, encre sépia, reliure cuir,
   carte d'atlas ancien ; la bonne réponse est marquée d'une croix rouge. */
:root {
  --bg: #CDB68A; --panel: #EBDDBA; --ink: #2E2117; --muted: #6B5537; --line: #A88B5C;
  --accent: #8F2D22; --accent-ink: #F6EAD0; --score: #8F2D22; --link: #7A2A1E; --focus: #2E2117;
  --font-display: 'IM Fell English', Georgia, serif; --font-body: 'Alegreya Sans', system-ui, sans-serif;
  --person-weight: 400; --person-size: 1.75rem; --brand-weight: 400; --brand-size: 1.55rem; --brand-ink: #D8B66A;
  --header-bg: #2E2117; --header-ink: #EBDDBA; --header-muted: #C7B08A;
  --mode-active: #2E2117; --mode-active-ink: #E6C77F;
  --radius: 3px; --radius-lg: 4px;
  --photo-frame: 0 1px 0 #fff8, 0 6px 14px rgba(46,33,23,.35);
  --photo-bg: #B9A27A;
  --map-style: liberty; --map-filter: sepia(.62) saturate(.78) contrast(1.04) brightness(.95);
  --map-border: 2px; --map-shadow: inset 0 0 0 1px #2E2117;
  --route: #2E2117; --route-dash: 1.2 1.4; --route-width: 2.5; --truth-dot: #8F2D22;
  --pin-guess-img: %(guess)s; --pin-guess-w: 22px; --pin-guess-h: 35px;
  --pin-truth-img: %(truth)s; --pin-truth-w: 34px; --pin-truth-h: 34px; --pin-truth-anchor: center;
  --brand-mark: %(mark)s; --brand-mark-size: 32px;
}
body { background-image: %(noise)s; }
.card { background-image: %(noise_light)s; box-shadow: inset -10px 0 18px -14px rgba(46,33,23,.6); }
.portrait img { filter: sepia(.35) contrast(1.05); }
.portrait::before, .portrait::after {
  content: ""; position: absolute; width: 26px; height: 26px; z-index: 1; pointer-events: none;
  background: linear-gradient(135deg, #2E2117 50%%, transparent 50%%);
}
.portrait::before { left: -4px; top: -4px; }
.portrait::after { right: -4px; bottom: 22px; transform: rotate(180deg); }
@media (max-width: 760px) { .portrait::after { bottom: 2px; } }
.score {
  display: inline-block; transform: rotate(-3deg); padding: 2px 12px; margin: 4px 0;
  border: 3px double #8F2D22; border-radius: 4px; font-size: 1.5rem;
}
.total { font-size: 2.4rem; font-weight: 400; }
.map-wrap::after {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(ellipse at center, transparent 58%%, rgba(70,45,20,.38) 100%%);
}
.modes-bar { background: #BFA676; }
.modes button { background: #EBDDBA; border-color: #8B7048; }
button.secondary { border-color: #8B7048; }
.page h1 { font-size: 2.4rem; }
.famous li { background-image: %(noise_light)s; }
""" % {"guess": brass_pin(), "truth": treasure_x(), "mark": compass(),
       "noise": paper_noise(.22), "noise_light": paper_noise(.12)}

THEMES["plateau"] = "\n".join(font_face("Fredoka", "fredoka/fredoka", w) for w in (400, 600, 700)) + """
/* Plateau de jeu : jeu de société pop. Pièces épaisses cernées d'encre, ombres
   portées franches ; le joueur pose un pion, la bonne réponse est une pierre tombale. */
:root {
  --bg: #BFE6D3; --panel: #FFFFFF; --ink: #231942; --muted: #5E548E; --line: #231942;
  --accent: #FFD23F; --accent-ink: #231942; --score: #D6336C; --link: #5A3FD0; --focus: #6B4FD8;
  --font-display: 'Fredoka', system-ui, sans-serif; --font-body: 'Fredoka', system-ui, sans-serif;
  --person-weight: 700; --person-size: 1.5rem; --brand-weight: 700; --brand-size: 1.45rem; --brand-ink: #FFFFFF;
  --header-bg: #6B4FD8; --header-ink: #FFFFFF; --header-muted: #E3DBFF;
  --mode-active: #231942; --mode-active-ink: #FFD23F;
  --radius: 14px; --radius-lg: 18px; --border-w: 3px;
  --btn-border: #231942; --btn-shadow: 4px 4px 0 #231942; --tile-shadow: 4px 4px 0 #231942;
  --photo-frame: 0 0 0 3px #231942;
  --photo-bg: #E3DBFF;
  --map-style: positron; --map-land: #F4F1FF; --map-water: #8FD3FF; --map-label: #231942; --map-halo: #FFFFFF; --map-boundary: #B9A8FF; --map-road: #E4DDFF;
  --map-gutter: 14px; --map-radius: 18px; --map-border: 3px; --map-shadow: 6px 6px 0 #231942;
  --route: #FF5D8F; --route-dash: 1.4 1; --route-width: 4.5; --truth-dot: #6B4FD8;
  --pin-guess-img: %(guess)s; --pin-guess-w: 28px; --pin-guess-h: 38px;
  --pin-truth-img: %(truth)s; --pin-truth-w: 34px; --pin-truth-h: 40px;
  --brand-mark: %(mark)s; --brand-mark-size: 30px;
}
body { font-weight: 400; }
.brand { text-shadow: 3px 3px 0 #231942; letter-spacing: .01em; }
.top { border-bottom-color: #231942; }
.modes-bar { border-bottom: 0; padding-top: 12px; }
.modes button { font-weight: 600; border-color: #231942; box-shadow: 3px 3px 0 #231942; }
.modes button:active { transform: translate(2px, 2px); box-shadow: none; }
.game { padding: 0 0 0 14px; }
.card {
  margin: 14px 0; border: 3px solid #231942; border-radius: 18px; box-shadow: 6px 6px 0 #231942;
}
.round { font-weight: 600; color: #6B4FD8; }
button.secondary { font-weight: 600; border-color: #231942; background: #E3DBFF; }
.score { font-size: 1.8rem; }
.result, .summary { border-top-style: dashed; }
.foot { border-top: 0; }
.page h1 { font-size: 2.2rem; }
@media (max-width: 760px) {
  .game { padding: 0; }
  .card { margin: 12px; }
  .map-wrap { margin: 0 12px 12px; }
  #map { inset: 0; }
}
""" % {"guess": pawn(), "truth": tombstone(), "mark": tombstone()}


def copy_fonts(src_root):
    """Copie les WOFF2 utiles depuis des paquets @fontsource décompressés
    (src_root/<paquet>/package/files) vers site/fonts/<paquet>/."""
    import shutil
    for pkg, (weights, subsets) in FONTS.items():
        dst = ROOT / "site" / "fonts" / pkg
        dst.mkdir(parents=True, exist_ok=True)
        files = pathlib.Path(src_root) / pkg / "package" / "files"
        for w in weights:
            for s in subsets:
                name = f"{pkg}-{s}-{w}-normal.woff2"
                shutil.copy(files / name, dst / name)
        lic = pathlib.Path(src_root) / pkg / "package" / "LICENSE"
        if lic.exists():
            shutil.copy(lic, dst / "LICENSE-OFL.txt")


def main():
    import sys
    if len(sys.argv) > 1:
        copy_fonts(sys.argv[1])
    OUT.mkdir(parents=True, exist_ok=True)
    for name, css in THEMES.items():
        (OUT / f"{name}.css").write_text(f"/* Généré par scripts/build_themes.py — ne pas modifier à la main. */\n{css.strip()}\n")
    print("thèmes :", ", ".join(THEMES))


if __name__ == "__main__":
    main()
