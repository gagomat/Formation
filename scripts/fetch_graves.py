"""Extrait depuis Wikidata les personnalités décédées dont le lieu de sépulture
(P119) possède des coordonnées (P625). Produit site/data/graves.json.

Usage : python scripts/fetch_graves.py [min_sitelinks]
Source : Wikidata (données CC0) — https://query.wikidata.org

La « notoriété » est approximée par le nombre d'articles Wikipédia
(sitelinks) consacrés à la personne, toutes langues confondues.
"""
import json
import math
import pathlib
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

# Étape 2 : détails pour un lot de personnes.
Q_DETAILS = """
SELECT ?p ?pLabel ?pDesc ?img ?birth ?death ?b ?bLabel ?coord ?countryLabel WHERE {
  VALUES ?p { %s }
  ?p wdt:P31 wd:Q5 ; wdt:P119 ?b .
  ?b wdt:P625 ?coord .
  OPTIONAL { ?p wdt:P18 ?img }
  OPTIONAL { ?p wdt:P569 ?birth }
  OPTIONAL { ?p wdt:P570 ?death }
  OPTIONAL { ?b wdt:P17 ?country }
  OPTIONAL { ?p schema:description ?pDesc FILTER(LANG(?pDesc) = "fr") }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". }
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


def km(a, b):
    r = math.pi / 180
    h = (math.sin((b["lat"] - a["lat"]) * r / 2) ** 2
         + math.cos(a["lat"] * r) * math.cos(b["lat"] * r)
         * math.sin((b["lon"] - a["lon"]) * r / 2) ** 2)
    return 2 * 6371 * math.asin(math.sqrt(h))


def main():
    pairs = sparql(Q_PAIRS % MIN_SITELINKS)
    sitelinks = {qid(r["p"]["value"]): int(r["sl"]["value"]) for r in pairs}
    print(f"{len(sitelinks)} personnes avec >= {MIN_SITELINKS} sitelinks et un P119")

    ids = sorted(sitelinks)
    people = {}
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
                "name": r["bLabel"]["value"],
                "qid": qid(r["b"]["value"]),
                "lat": round(float(lat), 5),
                "lon": round(float(lon), 5),
                "country": r.get("countryLabel", {}).get("value"),
            }
            p = people.get(pid)
            if p is None:
                name = r["pLabel"]["value"]
                if name.startswith("Q") and name[1:].isdigit():
                    continue  # pas de libellé exploitable
                p = people[pid] = {
                    "qid": pid,
                    "name": name,
                    "desc": r.get("pDesc", {}).get("value"),
                    "img": r.get("img", {}).get("value"),
                    "birth": r.get("birth", {}).get("value", "").split("T")[0] or None,
                    "death": r.get("death", {}).get("value", "").split("T")[0] or None,
                    "sitelinks": sitelinks[pid],
                    "burials": {},
                }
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
    out.sort(key=lambda p: -p["sitelinks"])
    path = pathlib.Path(__file__).resolve().parent.parent / "site" / "data" / "graves.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(out, ensure_ascii=False, indent=1))
    print(f"{len(out)} personnalités retenues -> {path}")


if __name__ == "__main__":
    main()
