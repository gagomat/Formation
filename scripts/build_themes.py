"""Génère les thèmes visuels du site : site/themes/<nom>.css

    python scripts/build_themes.py

Chaque thème définit des jetons (couleurs, polices, rayons, ombres), les
images des épingles de la carte (SVG intégrés en data URI), la teinte de la
carte (style OpenFreeMap + couleurs terre/eau/libellés) et ses décors propres.
La structure commune est dans site/style.css.

Polices : fichiers WOFF2 auto-hébergés dans site/fonts/ (licence SIL OFL),
copiés depuis les paquets npm @fontsource/* (voir FONTS ci-dessous).
"""
import math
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


def fill(template, **values):
    """Remplace les @nom@ d'un gabarit CSS (évite d'échapper les % et les accolades)."""
    for k, v in values.items():
        template = template.replace(f"@{k}@", v)
    return template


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


# --- Ofrenda (Día de Muertos)

PICADO = ["#E4007C", "#F29A0E", "#00A6A6", "#9B5DE5", "#FFD23F", "#5BBA47"]


def ellipse_path(cx, cy, rx, ry, rot):
    """Ellipse inclinée en chemin SVG (pour les découpes à motif de pétales)."""
    a = math.radians(rot)
    x1, y1 = cx - rx * math.cos(a), cy - rx * math.sin(a)
    x2, y2 = cx + rx * math.cos(a), cy + rx * math.sin(a)
    return (f"M{x1:.2f} {y1:.2f}A{rx} {ry} {rot} 1 0 {x2:.2f} {y2:.2f}"
            f"A{rx} {ry} {rot} 1 0 {x1:.2f} {y1:.2f}Z")


def picado_motif(kind, cx, cy):
    """Découpes d'un fanion (règle pair-impair : trou, puis îlot de papier, puis trou…)."""
    if kind == "calavera":
        head = (f"M{cx - 8} {cy + 1}C{cx - 8} {cy - 6} {cx - 4.5} {cy - 9} {cx} {cy - 9}"
                f"C{cx + 4.5} {cy - 9} {cx + 8} {cy - 6} {cx + 8} {cy + 1}C{cx + 8} {cy + 4} {cx + 5.5} {cy + 5} "
                f"{cx + 4.5} {cy + 6}V{cy + 9}H{cx - 4.5}V{cy + 6}C{cx - 5.5} {cy + 5} {cx - 8} {cy + 4} {cx - 8} {cy + 1}Z")
        return (circle_path(cx, cy, 13.5) + head
                + circle_path(cx - 3.4, cy, 2.4) + circle_path(cx + 3.4, cy, 2.4)
                + f"M{cx} {cy + 2.6}L{cx + 1.3} {cy + 4.8}H{cx - 1.3}Z")
    if kind == "flor":
        petals = "".join(ellipse_path(cx + 8 * math.cos(math.radians(a)), cy + 8 * math.sin(math.radians(a)), 5, 2.4, a)
                         for a in range(0, 360, 45))
        return petals + circle_path(cx, cy, 2.6)
    if kind == "corazon":
        return (f"M{cx} {cy + 10}C{cx - 14} {cy + 1} {cx - 11} {cy - 11} {cx} {cy - 4}"
                f"C{cx + 11} {cy - 11} {cx + 14} {cy + 1} {cx} {cy + 10}Z" + circle_path(cx, cy - 1, 2.2))
    # rejilla : treillis de losanges
    out = ""
    for dx in (-8, 0, 8):
        for dy in (-8, 0, 8):
            if abs(dx) + abs(dy) <= 8:
                x, y = cx + dx, cy + dy
                out += f"M{x} {y - 3.6}L{x + 3.6} {y}L{x} {y + 3.6}L{x - 3.6} {y}Z"
    return out


def picado_flag(color, kind, x, y, rot, scale, opacity=1.0):
    w, h, teeth = 44, 50, 8
    zig = "".join(f"L{w / 2 - k * w / teeth:.1f} {h if k % 2 else h - 6} " for k in range(1, teeth + 1))
    outer = f"M{-w / 2} 0H{w / 2}V{h - 6}{zig}Z"
    holes = "".join(circle_path(-w / 2 + 5 + 4.8 * k, 5, 1.1) for k in range(8))        # pliure
    holes += "".join(f"M{-w / 2 + 4 + 4.5 * k} {h - 11}l2 3.4h-4z" for k in range(8))    # frise du bas
    holes += picado_motif(kind, 0, 22)
    return (f"<path transform='translate({x:.1f} {y:.1f}) rotate({rot:.1f}) scale({scale})' d='{outer}{holes}' "
            f"fill='{color}' fill-rule='evenodd' opacity='{opacity}'/>")


def papel_picado():
    """Deux guirlandes de papel picado qui pendent entre des crochets (motif répétable de 360 px)."""
    kinds = ["calavera", "flor", "rejilla", "corazon", "flor", "calavera"]

    def row(y0, yc, xs, scale, colors, opacity, dark):
        parts = [f"<path d='M0 {y0}Q180 {yc} 360 {y0}' fill='none' stroke='{dark}' stroke-width='1.3'/>"]
        for i, x in enumerate(xs):
            t = x / 360
            y = y0 * (1 - t) ** 2 + 2 * yc * t * (1 - t) + y0 * t ** 2
            slope = 2 * (yc - y0) * (1 - 2 * t) / 360
            parts.append(picado_flag(colors[i % len(colors)], kinds[i % len(kinds)], x, y,
                                     math.degrees(math.atan(slope)) * .6, scale, opacity))
        return "".join(parts)

    back = row(2, 20, [0, 60, 120, 180, 240, 300, 360], .72, PICADO[3:] + PICADO[:3], .5, "#8E79A8")
    front = row(5, 30, [30, 90, 150, 210, 270, 330], 1, PICADO, 1, "#F7EAD8")
    return svg("<svg xmlns='http://www.w3.org/2000/svg' width='360' height='76' viewBox='0 0 360 76'>"
               + back + front + "</svg>")


def marigold(cx, cy, scale=1.0):
    """Fleur de cempasúchil (rose d'Inde) : trois couronnes de pétales."""
    out = []
    for n, r, size, color, off in ((13, 9.5, 4.4, "#D35F0A", 0), (11, 6.8, 4.2, "#F29A0E", .2), (7, 3.6, 3.4, "#FFC23D", .5)):
        for k in range(n):
            a = 2 * math.pi * k / n + off
            out.append(f"<circle cx='{cx + r * scale * math.cos(a):.2f}' cy='{cy + r * scale * math.sin(a):.2f}' "
                       f"r='{size * scale:.2f}' fill='{color}'/>")
    out.append(f"<circle cx='{cx}' cy='{cy}' r='{1.8 * scale:.2f}' fill='#8A3A08'/>")
    return "".join(out)


def leaf(cx, cy, rot, scale=1.0):
    return f"<path transform='translate({cx:.1f} {cy:.1f}) rotate({rot:.0f}) scale({scale})' d='M0 0C4-5 12-5 16 0C12 5 4 5 0 0Z' fill='#2F7D32'/>"


def candle(x, y, h, band="#E4007C"):
    """Cierge : (x, y) = milieu de la base."""
    top = y - h
    return (f"<circle cx='{x}' cy='{top - 9}' r='11' fill='#FFB627' opacity='.25'/>"
            f"<path d='M{x} {top - 20}C{x + 4} {top - 13} {x + 5.5} {top - 9} {x + 5.5} {top - 7}A5.5 5.5 0 0 1 {x - 5.5} {top - 7}"
            f"C{x - 5.5} {top - 9} {x - 4} {top - 13} {x} {top - 20}Z' fill='#FFB627'/>"
            f"<path d='M{x} {top - 13}C{x + 2} {top - 10} {x + 2.6} {top - 8} {x + 2.6} {top - 6.5}A2.6 2.6 0 0 1 {x - 2.6} {top - 6.5}"
            f"C{x - 2.6} {top - 8} {x - 2} {top - 10} {x} {top - 13}Z' fill='#FFF3C4'/>"
            f"<path d='M{x} {top - 3}V{top}' stroke='#2A1742' stroke-width='1.4'/>"
            f"<path d='M{x - 9} {top + 2}Q{x - 9} {top} {x - 7} {top}H{x + 7}Q{x + 9} {top} {x + 9} {top + 2}V{y}H{x - 9}Z' fill='#F7EAD8'/>"
            f"<path d='M{x - 9} {top + 2}h5v7a2 2 0 0 1-4 0z' fill='#FFFFFF' opacity='.8'/>"
            f"<rect x='{x - 9}' y='{top + h * .45:.1f}' width='18' height='6' fill='{band}'/>"
            f"<rect x='{x - 9}' y='{top + h * .45 + 8:.1f}' width='18' height='2' fill='#00A6A6'/>")


def ofrenda_arch():
    """Arche de cempasúchil et cierges autour du portrait (même proportion 4:5 que la photo, marge comprise)."""
    out = []
    for i, deg in enumerate(range(180, 361, 15)):
        a = math.radians(deg)
        x, y = 200 + 200 * math.cos(a), 200 + 200 * math.sin(a)
        if i % 2 == 0:
            out.append(leaf(x, y, deg + 60, 1.1))
        out.append(marigold(round(x, 1), round(y, 1), 1.35 if i % 2 == 0 else 1.05))
    for side in (0, 400):
        for j, (y, s) in enumerate(((262, 1.05), (322, .85), (376, .7))):
            out.append(leaf(side, y + 10, 90 + (40 if side == 0 else -40), .9))
            out.append(marigold(side, y, s))
    out.append(candle(22, 512, 64))
    out.append(candle(378, 512, 52, "#9B5DE5"))
    return svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='-20 -20 440 540'>" + "".join(out) + "</svg>")


def ofrenda_truth():
    return svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 54'>"
               "<path d='M20 53V32' stroke='#3C8D2F' stroke-width='3' stroke-linecap='round'/>"
               "<path d='M20 45c-6-1-9-5-10-9 6 0 9 4 10 9z' fill='#3C8D2F'/>"
               "<path d='M20 41c5-1 8-4 9-8-5 0-8 3-9 8z' fill='#2F7D32'/>"
               + marigold(20, 17, 1.2) + "</svg>")


def ofrenda_guess():
    """Votre réponse : un cierge posé sur la carte."""
    return svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 56'>"
               "<ellipse cx='15' cy='52.5' rx='12' ry='3.2' fill='#00A6A6'/>"
               + candle(15, 52, 28) + "</svg>")


def petal_rain():
    """Pétales qui tombent quand la réponse s'affiche (motif répétable)."""
    import random
    rnd = random.Random(11)
    colors = ["#F29A0E", "#FFB627", "#D35F0A", "#F29A0E", "#E4007C"]
    out = []
    for k in range(18):
        x, y = rnd.uniform(8, 312), rnd.uniform(8, 352)
        out.append(f"<ellipse cx='{x:.0f}' cy='{y:.0f}' rx='{rnd.uniform(3.5, 6):.1f}' ry='{rnd.uniform(2, 3.2):.1f}' "
                   f"transform='rotate({rnd.randint(0, 180)} {x:.0f} {y:.0f})' fill='{colors[k % len(colors)]}' "
                   f"opacity='{rnd.uniform(.7, 1):.2f}'/>")
    return svg("<svg xmlns='http://www.w3.org/2000/svg' width='320' height='360'>" + "".join(out) + "</svg>")


def night_sky():
    import random
    rnd = random.Random(3)
    out = []
    for _ in range(34):
        out.append(f"<circle cx='{rnd.uniform(0, 260):.0f}' cy='{rnd.uniform(0, 260):.0f}' r='{rnd.uniform(.5, 1.3):.1f}' "
                   f"fill='#F7EAD8' opacity='{rnd.uniform(.12, .4):.2f}'/>")
    for x, y in ((48, 70), (190, 200)):
        out.append(f"<path d='M{x} {y - 5}L{x + 1.2} {y - 1.2}L{x + 5} {y}L{x + 1.2} {y + 1.2}L{x} {y + 5}L{x - 1.2} {y + 1.2}"
                   f"L{x - 5} {y}L{x - 1.2} {y - 1.2}Z' fill='#FFD23F' opacity='.35'/>")
    return svg("<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'>" + "".join(out) + "</svg>")


def divider_flower():
    return svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 70 22'>"
               "<path d='M4 11l4-3 4 3-4 3zM58 11l4-3 4 3-4 3z' fill='#E4007C'/>"
               "<circle cx='20' cy='11' r='1.6' fill='#00A6A6'/><circle cx='50' cy='11' r='1.6' fill='#00A6A6'/>"
               + marigold(35, 11, .72) + "</svg>")


def talavera():
    """Frise de carreaux (pied de page)."""
    return svg("<svg xmlns='http://www.w3.org/2000/svg' width='28' height='14' viewBox='0 0 28 14'>"
               "<rect width='28' height='14' fill='#1F2A6B'/>"
               "<path d='M14 1.5L20 7 14 12.5 8 7z' fill='#F7EAD8'/><path d='M14 4.2L17 7 14 9.8 11 7z' fill='#00A6A6'/>"
               "<circle cx='0' cy='7' r='3' fill='#F29A0E'/><circle cx='28' cy='7' r='3' fill='#F29A0E'/>"
               "<circle cx='14' cy='7' r='1' fill='#E4007C'/></svg>")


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
    font_face("Karla", "karla/karla", 400) + "\n" + font_face("Karla", "karla/karla", 700) + fill("""
/* Ofrenda : inspiré du Día de Muertos. La fiche du personnage est un petit autel
   (arche de cempasúchil, cierges), la carte un chemin de pétales ; papel picado en tête.
   Un seul moment animé : la pluie de pétales quand la réponse s'affiche. */
:root {
  --bg: #1A0C2A; --panel: #2A1742; --ink: #F7EAD8; --muted: #CDB8DE; --line: #4B3068;
  --accent: #F29A0E; --accent-ink: #2A1742; --score: #FFB627; --link: #FF7AC0; --focus: #00C2C2;
  --font-display: 'Sancreek', Georgia, serif; --font-body: 'Karla', system-ui, sans-serif;
  --person-weight: 400; --person-size: 1.75rem; --brand-weight: 400; --brand-size: 1.7rem; --brand-ink: #FFB627;
  --header-bg: transparent; --header-muted: #CDB8DE;
  --radius: 6px;
  --photo-frame: 0 0 0 3px #2A1742, 0 0 0 6px #E4007C, 0 16px 40px rgba(0,0,0,.55);
  --photo-bg: #3A2259;
  --map-style: dark; --map-land: #2B1846; --map-water: #120824; --map-label: #B9A3CF; --map-halo: #1A0C2A; --map-boundary: #7E5BA6; --map-road: #34204F;
  --route: #F29A0E; --route-dash: 0.1 1.7; --route-width: 6; --truth-dot: #F29A0E; --truth-stroke: #FFE7B0;
  --attrib-bg: rgba(26,12,42,.85); --attrib-ink: #CDB8DE;
  --pin-guess-img: @guess@; --pin-guess-w: 26px; --pin-guess-h: 48px;
  --pin-truth-img: @truth@; --pin-truth-w: 40px; --pin-truth-h: 54px;
  --brand-mark: @mark@; --brand-mark-size: 40px;
}
body {
  background: radial-gradient(ellipse 90% 60% at 50% -10%, #3B1E5C 0%, transparent 70%) no-repeat,
              @sky@ 0 0 / 260px 260px, var(--bg);
}

/* En-tête : guirlandes de papel picado */
.top { padding-top: 78px; border-bottom: 0; }
.top::before {
  content: ""; position: absolute; left: 0; right: 0; top: 0; height: 76px;
  background: @picado@ repeat-x 0 0 / 360px 76px; pointer-events: none;
  animation: picado-in .9s cubic-bezier(.2,.9,.3,1.2) both;
}
@keyframes picado-in { from { transform: translateY(-40px); opacity: 0; } }
.brand { text-shadow: 0 2px 0 #7A1E52; }
.site-nav a:hover, .site-nav a[aria-current] { color: #FFB627; text-decoration-color: #E4007C; }

/* Modes : petits fanions découpés */
.modes-bar { background: transparent; border-bottom: 0; padding-top: 4px; }
.modes button {
  border: 0; border-radius: 0; padding: 6px 14px 11px; background: #3A2259; color: var(--ink);
  clip-path: polygon(0 0, 100% 0, 100% calc(100% - 5px), 87.5% 100%, 75% calc(100% - 5px), 62.5% 100%, 50% calc(100% - 5px),
                     37.5% 100%, 25% calc(100% - 5px), 12.5% 100%, 0 calc(100% - 5px));
}
.modes button:hover { background: #4B2E6E; }
.modes button.active { background: #E4007C; color: #fff; }
.modes button:focus-visible { clip-path: none; }

/* La fiche : un autel */
.card {
  position: relative; border-right: 0;
  background: radial-gradient(ellipse 120% 50% at 50% 100%, rgba(242,154,14,.14), transparent 70%), linear-gradient(180deg, #2A1742, #221136);
  box-shadow: inset -1px 0 0 #4B3068;
}
.round { color: #FF7AC0; letter-spacing: .02em; }
.portrait { margin: 26px auto 28px; max-width: 250px; isolation: isolate; }
.portrait img { border-radius: 50% 50% 6px 6px / 40% 40% 6px 6px; }
.portrait::before {
  content: ""; position: absolute; left: -5%; top: 0; width: 110%; aspect-ratio: 440 / 540;
  transform: translateY(-3.7%); background: @arch@ center / 100% 100% no-repeat; pointer-events: none; z-index: 1;
}
.portrait::after {     /* lueur des cierges */
  content: ""; position: absolute; left: -5%; top: 0; width: 110%; aspect-ratio: 440 / 540; transform: translateY(-3.7%);
  background: radial-gradient(circle at 9% 79%, rgba(255,182,39,.45), transparent 14%),
              radial-gradient(circle at 91% 81%, rgba(255,182,39,.4), transparent 13%);
  pointer-events: none; z-index: 2; mix-blend-mode: screen; animation: flicker 3.2s infinite;
}
@keyframes flicker { 0%, 100% { opacity: 1; } 18% { opacity: .75; } 22% { opacity: .95; } 55% { opacity: .82; } 60% { opacity: 1; } 80% { opacity: .88; } }
.portrait figcaption { position: relative; z-index: 3; text-align: center; margin-top: 10px; }
.person { color: #FFE9C7; text-align: center; text-shadow: 0 2px 0 #4A1A3F; }
.dates { text-align: center; color: #FFB627; }
.desc { text-align: center; }

button.primary, a.button.primary {
  position: relative; background: linear-gradient(180deg, #FFB627, #F29A0E); border-radius: 4px;
  box-shadow: 0 3px 0 #A3560A, 0 8px 18px rgba(0,0,0,.35);
}
button.primary::after, a.button.primary::after {
  content: ""; position: absolute; inset: 4px; border: 1.5px dashed rgba(42,23,66,.45); border-radius: 2px; pointer-events: none;
}
button.primary:not(:disabled):active, a.button.primary:active { transform: translateY(3px); box-shadow: none; }
button.secondary { border: 1.5px solid #E4007C; color: #FFD6EC; border-radius: 4px; }
button.secondary:hover { background: rgba(228,0,124,.12); }

.result, .summary {
  border-top: 0; padding-top: 30px;
  background: @divider@ center 0 / 70px 22px no-repeat,
              linear-gradient(#5A3A7C, #5A3A7C) 0 10px / calc(50% - 44px) 1.5px no-repeat,
              linear-gradient(#5A3A7C, #5A3A7C) 100% 10px / calc(50% - 44px) 1.5px no-repeat;
}
.score, .total { text-align: center; font-weight: 400; text-shadow: 0 0 18px rgba(255,182,39,.5), 0 2px 0 #7A1E52; }
.score { font-size: 1.9rem; }
.result #answer { text-align: center; }
.links { text-align: center; }
.result .primary { display: block; width: 100%; }
.summary h2 { text-align: center; color: #FF7AC0; }
.summary pre { background: #1A0C2A; border: 1px dashed #5A3A7C; }
.total-running { text-align: center; }
/* Pétales qui tombent quand la réponse ou le bilan s'affiche */
.result::before, .summary::before {
  content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 4;
  background: @petals@ 0 0 / 320px 360px repeat;
  animation: petals 2.6s ease-in both;
}
@keyframes petals {
  0% { background-position: 0 -360px; opacity: 0; }
  15% { opacity: 1; }
  100% { background-position: 40px 240px; opacity: 0; }
}

/* Carte */
.map-wrap::after {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  box-shadow: inset 0 0 70px 10px rgba(14,5,24,.85);
}
.pin-truth { animation: truth-glow 1.6s ease-in-out infinite alternate; }
@keyframes truth-glow {
  from { filter: drop-shadow(0 0 3px rgba(255,182,39,.6)); }
  to { filter: drop-shadow(0 0 12px rgba(255,182,39,.95)); }
}
.pin-guess { filter: drop-shadow(0 0 6px rgba(255,182,39,.5)); }

/* Pages de contenu */
.page h1 { font-size: 2.4rem; color: #FFB627; text-shadow: 0 3px 0 #7A1E52; }
.page h2 { color: #FFE9C7; }
.page h2::after {
  content: ""; display: block; width: 70px; height: 22px; margin-top: 4px;
  background: @divider@ left center / contain no-repeat;
}
.country-map { border: 0; box-shadow: 0 0 0 3px #2A1742, 0 0 0 6px #E4007C, 0 20px 50px rgba(0,0,0,.5); }
.famous li { background: linear-gradient(180deg, #2E1A49, #261340); border: 0; border-top: 4px solid #E4007C; border-radius: 4px; }
.famous li:nth-child(6n+2) { border-top-color: #F29A0E; }
.famous li:nth-child(6n+3) { border-top-color: #00A6A6; }
.famous li:nth-child(6n+4) { border-top-color: #9B5DE5; }
.famous li:nth-child(6n+5) { border-top-color: #FFD23F; }
.famous li:nth-child(6n) { border-top-color: #5BBA47; }
.famous img { border-radius: 50% 50% 3px 3px / 32% 32% 3px 3px; box-shadow: 0 0 0 2px #F29A0E; }
.country-list li::before, .place li::marker { color: #F29A0E; }
.country-list li::before { content: "✿ "; }

.foot {
  border-top: 0; padding-top: 20px; background: @tiles@ 0 0 / 28px 14px repeat-x, #140A22;
}

@media (max-width: 760px) {
  .top { padding-top: 60px; }
  .top::before { height: 57px; background-size: 270px 57px; }
  .portrait { width: 104px; margin: 14px 16px 10px 4px; }
  .portrait::after { display: none; }
  .person, .dates, .desc { text-align: left; }
}
""", guess=ofrenda_guess(), truth=ofrenda_truth(), mark=calavera(), picado=papel_picado(), arch=ofrenda_arch(),
    petals=petal_rain(), sky=night_sky(), divider=divider_flower(), tiles=talavera())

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
