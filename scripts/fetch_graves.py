"""Extrait depuis Wikidata les personnalités décédées dont le lieu de sépulture
(P119) possède des coordonnées (P625). Produit site/data/graves.json
(libellés en français et en anglais, identifiant Wikidata du pays).

Usage : python scripts/fetch_graves.py [min_sitelinks]

En plus du seuil mondial, les pays les plus peuplés (population Wikidata,
P1082) reçoivent un seuil abaissé : leurs personnalités sont souvent moins
présentes dans les Wikipédia occidentales, donc sous-représentées.
Source : Wikidata (données CC0) — https://query.wikidata.org

La « notoriété » est approximée par le nombre d'articles Wikipédia
(sitelinks) consacrés à la personne, toutes langues confondues.
"""
import json
import math
import pathlib
import re
import sys
import time
import urllib.parse
import urllib.request

MIN_SITELINKS = int(sys.argv[1]) if len(sys.argv) > 1 else 50
ENDPOINT = "https://query.wikidata.org/sparql"
UA = "grave-guessr-dataset/0.1 (script de constitution de jeu de données)"

# Étape 1 : couples (personne, lieu de sépulture) suffisamment connus.
# L'optimiseur est désactivé pour forcer le parcours de P119 d'abord
# (sinon Blazegraph parcourt tous les sitelinks et expire).
Q_PAIRS = """
SELECT ?p ?b ?sl WHERE {
  hint:Query hint:optimizer "None" .
  ?p wdt:P119 ?b .
  ?p wikibase:sitelinks ?sl .
  FILTER(?sl >= %d)
}
"""

# Étape 1 bis : pays souverains actuels les plus peuplés (population Wikidata).
POPULOUS_COUNT = 20
Q_POPULOUS = """
SELECT DISTINCT ?c ?pop WHERE {
  ?c wdt:P31 wd:Q3624078 ; wdt:P1082 ?pop .
  FILTER NOT EXISTS { ?c wdt:P576 [] }
} ORDER BY DESC(?pop) LIMIT 60
"""
# Personnes inhumées dans un pays donné, avec un seuil de notoriété bas.
Q_COUNTRY_PAIRS = """
SELECT DISTINCT ?p ?sl WHERE {
  ?b wdt:P17 wd:%s ; wdt:P625 [] .
  ?p wdt:P119 ?b ; wdt:P31 wd:Q5 ; wikibase:sitelinks ?sl .
  FILTER(?sl >= %d)
}
"""
LOCAL_MIN = 10        # seuil abaissé pour les pays peuplés
LOCAL_FLOOR = 5       # seuil de dernier recours si moins de LOCAL_TARGET personnes
LOCAL_TARGET = 50
LOCAL_MAX = 300       # plafond d'ajouts par pays

# Étape 2 : détails pour un lot de personnes.
Q_DETAILS = """
SELECT ?p ?pFr ?pEn ?dFr ?dEn ?img ?birth ?death ?b ?bFr ?bEn ?coord
       ?country ?cFr ?cEn WHERE {
  VALUES ?p { %s }
  ?p wdt:P31 wd:Q5 ; wdt:P119 ?b .
  ?b wdt:P625 ?coord .
  OPTIONAL { ?p wdt:P18 ?img }
  OPTIONAL { ?p wdt:P569 ?birth }
  OPTIONAL { ?p wdt:P570 ?death }
  # Pays actuel seulement : on écarte les États dissous (P576), ex. Empire russe.
  OPTIONAL { ?b wdt:P17 ?country . FILTER NOT EXISTS { ?country wdt:P576 [] } }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,mul,en".
    ?p rdfs:label ?pFr . ?p schema:description ?dFr .
    ?b rdfs:label ?bFr . ?country rdfs:label ?cFr . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul,fr".
    ?p rdfs:label ?pEn . ?p schema:description ?dEn .
    ?b rdfs:label ?bEn . ?country rdfs:label ?cEn . }
}
"""


def sparql(query):
    data = urllib.parse.urlencode({"query": query, "format": "json"}).encode()
    req = urllib.request.Request(ENDPOINT, data=data, headers={"User-Agent": UA})
    for attempt in range(4):
        try:
            return json.load(urllib.request.urlopen(req, timeout=120))["results"]["bindings"]
        except Exception as exc:  # 429 / 5xx : on réessaie
            print("  erreur", exc, "- nouvel essai")
            time.sleep(5 * (attempt + 1))
    raise SystemExit("Wikidata injoignable")


# Exclusions volontaires : figures dont la représentation en image est
# sensible pour une partie du public.
EXCLUDED = {"Q9458"}  # Mahomet


def qid(uri):
    return uri.rsplit("/", 1)[1]


def v(row, key):
    """Valeur d'une variable SPARQL, ou None si absente ou si c'est un QID brut."""
    val = row.get(key, {}).get("value")
    if not val or (val[0] == "Q" and val[1:].isdigit()):
        return None
    return val


def date(row, key):
    """Date ISO (AAAA-MM-JJ, éventuellement négative), ou None si absente ou
    « valeur inconnue » (Wikidata renvoie alors un nœud anonyme, pas une date)."""
    val = row.get(key, {}).get("value", "").split("T")[0]
    return val if re.fullmatch(r"-?\d{1,}-\d{2}-\d{2}", val) else None


def km(a, b):
    r = math.pi / 180
    h = (math.sin((b["lat"] - a["lat"]) * r / 2) ** 2
         + math.cos(a["lat"] * r) * math.cos(b["lat"] * r)
         * math.sin((b["lon"] - a["lon"]) * r / 2) ** 2)
    return 2 * 6371 * math.asin(math.sqrt(h))


Q_WATER = """
SELECT DISTINCT ?b WHERE {
  VALUES ?b { %s }
  ?b wdt:P31/wdt:P279* wd:Q15324 .
  # Wikidata classe parfois à tort des monuments comme « source » ou « puits
  # sacré » : on garde tout lieu qui est aussi un édifice, une localité, un site
  # archéologique ou un lieu de sépulture.
  FILTER NOT EXISTS {
    VALUES ?keep { wd:Q811979 wd:Q486972 wd:Q839954 wd:Q3240715 wd:Q39614 }
    ?b wdt:P31/wdt:P279* ?keep .
  }
}
"""


def water_places(burial_qids):
    """Lieux qui sont des étendues d'eau (mer, baie, lac...) : cendres dispersées
    ou immersion. Leurs coordonnées (centre de la mer) et leur pays sont
    arbitraires, on écarte donc ces personnes."""
    ids, found = sorted(burial_qids), set()
    for i in range(0, len(ids), 300):
        rows = sparql(Q_WATER % " ".join("wd:" + x for x in ids[i:i + 300]))
        found |= {qid(r["b"]["value"]) for r in rows}
        time.sleep(1)
    return found


# Langues supplémentaires (en plus du français et de l'anglais).
EXTRA_LANGS = ["es", "pt"]
Q_LABELS = """
SELECT ?x ?l ?lm ?d WHERE {
  VALUES ?x { %s }
  OPTIONAL { ?x rdfs:label ?l FILTER(LANG(?l) = "%s") }
  OPTIONAL { ?x rdfs:label ?lm FILTER(LANG(?lm) = "mul") }
  OPTIONAL { ?x schema:description ?d FILTER(LANG(?d) = "%s") }
}
"""


def add_languages(data, langs=EXTRA_LANGS):
    """Ajoute les libellés (et descriptions des personnes) dans d'autres langues.
    Repli : libellé multilingue (« mul ») de Wikidata, sinon rien (le site
    retombera sur l'anglais)."""
    objs = {}
    for p in data["people"]:
        objs.setdefault(p["qid"], []).append((p["name"], p["desc"]))
        objs.setdefault(p["burial"]["qid"], []).append((p["burial"]["name"], None))
    for q, c in data["countries"].items():
        objs.setdefault(q, []).append((c, None))
    ids = sorted(objs)
    for lang in langs:
        for i in range(0, len(ids), 300):
            chunk = ids[i:i + 300]
            rows = sparql(Q_LABELS % (" ".join("wd:" + x for x in chunk), lang, lang))
            for r in rows:
                q = qid(r["x"]["value"])
                label = v(r, "l") or v(r, "lm")
                desc = v(r, "d")
                for name, d in objs[q]:
                    if label:
                        name[lang] = label
                    if d is not None and desc:
                        d[lang] = desc
            print(f"  libellés {lang} : {min(i + 300, len(ids))}/{len(ids)}")
            time.sleep(1)


def main():
    pairs = sparql(Q_PAIRS % MIN_SITELINKS)
    sitelinks = {qid(r["p"]["value"]): int(r["sl"]["value"]) for r in pairs}
    print(f"{len(sitelinks)} personnes avec >= {MIN_SITELINKS} sitelinks et un P119")

    populous = []
    for r in sparql(Q_POPULOUS):
        c = qid(r["c"]["value"])
        if c not in populous:
            populous.append(c)
    for c in populous[:POPULOUS_COUNT]:
        rows = sparql(Q_COUNTRY_PAIRS % (c, LOCAL_FLOOR))
        cand = sorted({qid(r["p"]["value"]): int(r["sl"]["value"]) for r in rows}.items(),
                      key=lambda kv: -kv[1])
        strong = [kv for kv in cand if kv[1] >= LOCAL_MIN]
        chosen = (strong if len(strong) >= LOCAL_TARGET else cand[:LOCAL_TARGET])[:LOCAL_MAX]
        added = 0
        for pid, sl in chosen:
            if pid not in sitelinks:
                sitelinks[pid] = sl
                added += 1
        print(f"  {c} : {added} personnes ajoutées (seuil local)")
        time.sleep(1)

    ids = sorted(sitelinks)
    people = {}
    countries = {}
    for i in range(0, len(ids), 250):
        batch = ids[i:i + 250]
        rows = sparql(Q_DETAILS % " ".join("wd:" + x for x in batch))
        for r in rows:
            pid = qid(r["p"]["value"])
            wkt = r["coord"]["value"]
            if not wkt.startswith("Point("):
                continue  # coordonnée sur un autre astre (ex. Lune)
            lon, lat = wkt[6:-1].split(" ")
            burial = {
                "name": {"fr": v(r, "bFr"), "en": v(r, "bEn")},
                "qid": qid(r["b"]["value"]),
                "lat": round(float(lat), 5),
                "lon": round(float(lon), 5),
                "country": qid(r["country"]["value"]) if "country" in r else None,
            }
            if burial["country"]:
                countries[burial["country"]] = {"fr": v(r, "cFr"), "en": v(r, "cEn")}
            p = people.get(pid)
            if p is None:
                name = {"fr": v(r, "pFr"), "en": v(r, "pEn")}
                if not name["fr"] or not name["en"]:
                    continue  # pas de libellé exploitable
                p = people[pid] = {
                    "qid": pid,
                    "name": name,
                    "desc": {"fr": v(r, "dFr"), "en": v(r, "dEn")},
                    "img": r.get("img", {}).get("value"),
                    "birth": date(r, "birth"),
                    "death": date(r, "death"),
                    "sitelinks": sitelinks[pid],
                    "burials": {},
                }
            prev = p["burials"].get(burial["qid"])
            if prev and prev["country"] and not burial["country"]:
                burial["country"] = prev["country"]
            p["burials"][burial["qid"]] = burial
        print(f"  lot {i // 250 + 1} : {len(people)} personnes")
        time.sleep(1)

    out = []
    for p in people.values():
        burials = list(p.pop("burials").values())
        if not p["death"] or p["qid"] in EXCLUDED:
            continue
        if len(burials) > 1:
            # Cas fréquent : le cimetière ET l'élément « tombe de X » qu'il contient.
            # Si tous les lieux sont à moins de 3 km, on garde le nom du plus
            # ancien élément (souvent le cimetière) et les coordonnées du plus
            # récent (souvent la tombe précise). Sinon (transfert de corps, cœur
            # inhumé à part...), la bonne réponse est ambiguë : on écarte.
            if max(km(a, b) for a in burials for b in burials) > 3:
                continue
            burials.sort(key=lambda b: int(b["qid"][1:]))
            precise = burials[-1]
            burials = [{**burials[0], "lat": precise["lat"], "lon": precise["lon"]}]
        p["burial"] = burials[0]
        out.append(p)
    water = water_places({p["burial"]["qid"] for p in out})
    out = [p for p in out if p["burial"]["qid"] not in water]
    print(f"{len(water)} lieux de type étendue d'eau écartés")
    out.sort(key=lambda p: -p["sitelinks"])
    path = pathlib.Path(__file__).resolve().parent.parent / "site" / "data" / "graves.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    used = {p["burial"]["country"] for p in out}
    data = {"countries": {k: c for k, c in countries.items() if k in used}, "people": out}
    add_languages(data)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    print(f"{len(out)} personnalités retenues -> {path}")


if __name__ == "__main__":
    main()
