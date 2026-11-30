"use strict";

const LANG = window.I18N[document.documentElement.lang] ? document.documentElement.lang : "en";
const T = window.I18N[LANG];
// Le français met une espace avant les deux-points, pas les autres langues.
const COLON = LANG === "fr" ? "\u00a0: " : ": ";
const ROOT = document.body.dataset.root || "";        // chemin relatif vers la racine du site
const ROUNDS = 5;
const MAX_POINTS = 5000;
const HINT_FACTOR = 0.7;
// Barème : 5000 pts à 0 km, ~1840 pts à 1500 km, ~0 au-delà de 8000 km.
const SCALE_KM = 1500;
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

// Le défi quotidien puise dans les ~400 personnalités les plus connues
// (mesure : nombre d'articles Wikipédia) pour rester accessible au grand public.
const POOLS = { daily: 400, easy: 300, hard: Infinity, country: Infinity };
const GLOBAL_MIN_SITELINKS = 50;   // doit correspondre au seuil de fetch_graves.py

const $ = (id) => document.getElementById(id);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};

let DATA = null;
let state = null;
let guess = null;          // {lng, lat} tel que cliqué (non normalisé)
let guessMarker = null;
let markers = [];
const COUNTRY = new URLSearchParams(location.search).get("c");

// ---------- Carte ----------
const map = new maplibregl.Map({
  container: "map",
  style: STYLE_URL,
  center: [10, 30],
  zoom: 1,
  minZoom: 0,
  dragRotate: false,
  touchPitch: false,
  attributionControl: { compact: true },
});
map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left");
map.touchZoomRotate.disableRotation();

map.on("load", () => {
  localizeLabels(map, LANG);
  map.addSource("lines", { type: "geojson", data: emptyFC() });
  map.addLayer({
    id: "lines", type: "line", source: "lines",
    paint: { "line-color": "#c0392b", "line-width": 2, "line-dasharray": [2, 2] },
  });
});

function emptyFC() { return { type: "FeatureCollection", features: [] }; }
function setLines(pairs) {
  const src = map.getSource("lines");
  if (!src) return;
  src.setData({
    type: "FeatureCollection",
    features: pairs.map(([a, b]) => ({ type: "Feature", geometry: { type: "LineString", coordinates: [a, b] } })),
  });
}

// Libellés de la carte dans la langue du site (repli : nom latin puis nom local).
function localizeLabels(m, lang) {
  for (const layer of m.getStyle().layers) {
    if (layer.type !== "symbol" || !m.getLayoutProperty(layer.id, "text-field")) continue;
    m.setLayoutProperty(layer.id, "text-field",
      ["coalesce", ["get", `name:${lang}`], ["get", "name_en"], ["get", "name:latin"], ["get", "name"]]);
  }
}

function pin(color) {
  const el = document.createElement("div");
  el.innerHTML = `<svg width="26" height="38" viewBox="0 0 26 38" aria-hidden="true"><path d="M13 0C5.8 0 0 5.8 0 13c0 9.7 13 25 13 25s13-15.3 13-25C26 5.8 20.2 0 13 0z" fill="${color}" stroke="#fff" stroke-width="2"/><circle cx="13" cy="13" r="4.5" fill="#fff"/></svg>`;
  el.style.cursor = "pointer";
  return el;
}
const addMarker = (lngLat, color, popup) => {
  const m = new maplibregl.Marker({ element: pin(color), anchor: "bottom" }).setLngLat(lngLat).addTo(map);
  if (popup) m.setPopup(new maplibregl.Popup({ offset: 30, closeButton: false }).setHTML(popup));
  markers.push(m);
  return m;
};

map.on("click", (e) => {
  if (!state || state.revealed || state.finished) return;
  guess = e.lngLat;
  if (guessMarker) guessMarker.setLngLat(guess);
  else guessMarker = new maplibregl.Marker({ element: pin("#c0392b"), anchor: "bottom" }).setLngLat(guess).addTo(map);
  $("guess").disabled = false;
  $("guess").textContent = T.validate;
});

// ---------- Utilitaires ----------
function haversineKm(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
function points(km, hinted) {
  const p = km < 0.5 ? MAX_POINTS : MAX_POINTS * Math.exp(-km / SCALE_KM);
  return Math.round(p * (hinted ? HINT_FACTOR : 1));
}
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function pick(pool, n, rand) {
  const arr = pool.slice();
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  // Un seul personnage par lieu de sépulture dans une même partie.
  const seen = new Set(), out = [];
  for (const p of arr) {
    if (seen.has(p.burial.qid)) continue;
    seen.add(p.burial.qid); out.push(p);
    if (out.length === n) break;
  }
  return out;
}
function fmtDate(iso) {
  if (!iso) return "?";
  const neg = iso.startsWith("-");
  const [y, m, d] = iso.replace(/^-/, "").split("-").map(Number);
  // Wikidata (RDF) numérote les années av. J.-C. de façon astronomique : -0043 = 44 av. J.-C.
  const year = neg ? `${y + 1} ${T.bc}` : String(y);
  // 1er janvier = le plus souvent une date connue à l'année près seulement.
  // Avant 1583, Wikidata convertit en calendrier grégorien : le jour différerait
  // de celui des livres d'histoire (julien). On n'affiche que l'année.
  if (!m || !d || (m === 1 && d === 1) || neg || y < 1583) return year;
  const day = d === 1 ? T.day1 : d;
  if (T.dateOrder === "mdy") return `${T.months[m - 1]} ${d}, ${year}`;
  if (T.dateOrder === "dmy-de") return `${day} de ${T.months[m - 1]} de ${year}`;
  return `${day} ${T.months[m - 1]} ${year}`;
}
const thumb = (url, w = 480) => url ? url.replace(/^http:/, "https:") + `?width=${w}` : "";
const fmtKm = (km) => km < 1 ? `${Math.round(km * 1000)} m` : `${Math.round(km).toLocaleString(T.locale)} km`;
const fmtN = (n) => n.toLocaleString(T.locale);
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
const L10 = (obj) => obj ? (obj[LANG] || obj.en || obj.fr || "") : "";
const countryName = (qid) => qid && DATA.countries[qid] ? L10(DATA.countries[qid]) : "";
const capital = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
const modeLabel = (mode) => mode === "country" ? T.countryMode(countryName(COUNTRY)) : T[mode];

// ---------- Partie ----------
function newGame(mode) {
  let pool = DATA.people.filter((p) => p.img);
  // Les personnalités ajoutées avec un seuil local (pays très peuplés) ne
  // servent qu'au mode pays : les modes mondiaux gardent le seuil de notoriété global.
  if (mode === "country") pool = pool.filter((p) => p.burial.country === COUNTRY);
  else pool = pool.filter((p) => p.sitelinks >= GLOBAL_MIN_SITELINKS);
  pool = pool.slice(0, POOLS[mode]);
  let picks, saved = null;
  if (mode === "daily") {
    const key = todayKey();
    picks = pick(pool, ROUNDS, mulberry32(hashStr("tombes-" + key)));
    saved = store.get("daily-" + key);
  } else {
    picks = pick(pool, ROUNDS, Math.random);
  }
  const ids = picks.map((p) => p.qid);
  state = saved && saved.ids?.join() === ids.join()
    ? { ...saved, mode, people: picks }
    : { mode, people: picks, ids, i: 0, results: [], finished: false };
  state.revealed = false;
  document.querySelectorAll(".modes button").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  if (state.finished) showSummary(); else showRound();
}

function clearMap() {
  markers.forEach((m) => m.remove()); markers = [];
  if (guessMarker) { guessMarker.remove(); guessMarker = null; }
  guess = null;
  setLines([]);
}

function showRound() {
  clearMap();
  const p = state.people[state.i];
  state.revealed = false; state.hinted = false;
  $("summary").hidden = true; $("result").hidden = true;
  $("round").textContent = `${modeLabel(state.mode)} · ${T.round(state.i + 1, state.people.length)}`;
  $("photo").src = thumb(p.img); $("photo").alt = T.portrait(L10(p.name));
  const file = decodeURIComponent(p.img.split("/").pop());
  $("photo-credit").innerHTML = `${T.image}${COLON}<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}" target="_blank" rel="noopener">Wikimedia Commons</a>`;
  $("name").textContent = L10(p.name);
  $("dates").textContent = `${fmtDate(p.birth)} – ${fmtDate(p.death)}`;
  $("desc").textContent = capital(L10(p.desc));
  const showHint = state.mode !== "country" && p.burial.country;
  $("hint").hidden = !showHint; $("hint").disabled = false; $("hint").textContent = T.hint;
  $("guess").hidden = false; $("guess").disabled = true; $("guess").textContent = T.clickMap;
  $("running").textContent = state.results.length ? `${T.runningTotal}${COLON}${fmtN(total())} ${T.pts}` : "";
  if (state.mode === "country") fitCountry(); else map.jumpTo({ center: [10, 30], zoom: 1 });
}

// En mode pays, le joueur connaît déjà le pays : on cadre la carte sur
// l'ensemble des tombes de ce pays plutôt que sur le monde entier.
function fitCountry() {
  const pts = DATA.people.filter((p) => p.burial.country === COUNTRY);
  const b = new maplibregl.LngLatBounds();
  pts.forEach((p) => b.extend([p.burial.lon, p.burial.lat]));
  map.fitBounds(b, { padding: 40, maxZoom: 7, animate: false });
}

const total = () => state.results.reduce((s, r) => s + r.pts, 0);

function reveal() {
  const p = state.people[state.i];
  const g = guess.wrap();
  const truth = new maplibregl.LngLat(p.burial.lon, p.burial.lat);
  const km = haversineKm(g, truth);
  const pts = points(km, state.hinted);
  state.revealed = true;
  state.results.push({ km, pts, hinted: state.hinted });
  state.i += 1;
  if (state.i >= state.people.length) state.finished = true;
  if (state.mode === "daily") store.set("daily-" + todayKey(), { ids: state.ids, i: state.i, results: state.results, finished: state.finished });

  // Copie de la vraie position la plus proche du clic (passage de l'antiméridien).
  const tLng = truth.lng + Math.round((guess.lng - truth.lng) / 360) * 360;
  const placeName = L10(p.burial.name);
  addMarker([tLng, truth.lat], "#2f5d50", esc(placeName));
  setLines([[[guess.lng, guess.lat], [tLng, truth.lat]]]);
  const b = new maplibregl.LngLatBounds([guess.lng, guess.lat], [guess.lng, guess.lat]).extend([tLng, truth.lat]);
  map.fitBounds(b, { padding: 70, maxZoom: 12 });

  $("guess").hidden = true; $("hint").hidden = true;
  $("result").hidden = false;
  $("score").textContent = `${fmtN(pts)} ${T.pts} · ${fmtKm(km)}`;
  $("answer").innerHTML = T.restsAt(esc(L10(p.name)), esc(placeName), esc(countryName(p.burial.country)));
  $("links").innerHTML = `<a href="https://www.wikidata.org/wiki/${p.qid}" target="_blank" rel="noopener">${T.wikidata}</a> · ` +
    `<a href="https://www.wikidata.org/wiki/${p.burial.qid}" target="_blank" rel="noopener">${T.place}</a> · ` +
    `<a href="https://www.openstreetmap.org/?mlat=${p.burial.lat}&mlon=${p.burial.lon}#map=16/${p.burial.lat}/${p.burial.lon}" target="_blank" rel="noopener">${T.osm}</a>`;
  $("next").textContent = state.finished ? T.seeResult : T.next;
  $("running").textContent = `${T.total}${COLON}${fmtN(total())} / ${fmtN(state.people.length * MAX_POINTS)} ${T.pts}`;
  $("result").scrollIntoView({ block: "nearest", behavior: "smooth" });
}

const scoreEmoji = (pts) => pts >= 4500 ? "🟩" : pts >= 3000 ? "🟨" : pts >= 1000 ? "🟧" : "🟥";

function showSummary() {
  clearMap();
  $("result").hidden = true; $("guess").hidden = true; $("hint").hidden = true;
  $("summary").hidden = false;
  $("round").textContent = `${modeLabel(state.mode)} · ${T.finished}`;
  $("photo").src = thumb(state.people[state.people.length - 1].img);
  $("name").textContent = ""; $("dates").textContent = ""; $("desc").textContent = ""; $("photo-credit").textContent = "";
  const max = state.people.length * MAX_POINTS;
  $("total").textContent = `${fmtN(total())} / ${fmtN(max)}`;
  const line = state.results.map((r) => scoreEmoji(r.pts)).join("");
  const label = state.mode === "daily" ? `${T.title} ${todayKey()}` : state.mode === "country" ? `${T.title} · ${countryName(COUNTRY)}` : T.title;
  $("share-text").textContent = `${label}\n${line} ${fmtN(total())} ${T.pts}\n${location.origin}${location.pathname}${location.search}`;
  $("comeback").textContent = state.mode === "daily" ? T.comeback : "";
  $("again").hidden = state.mode === "daily";
  $("running").innerHTML = state.people.map((p, k) =>
    `${scoreEmoji(state.results[k].pts)} ${esc(L10(p.name))} — ${esc(L10(p.burial.name))} (${fmtKm(state.results[k].km)})`).join("<br>");
  const b = new maplibregl.LngLatBounds();
  state.people.forEach((p) => {
    addMarker([p.burial.lon, p.burial.lat], "#2f5d50", `${esc(L10(p.name))}<br>${esc(L10(p.burial.name))}`);
    b.extend([p.burial.lon, p.burial.lat]);
  });
  map.fitBounds(b, { padding: 50, maxZoom: 10 });
}

// ---------- Événements ----------
$("guess").addEventListener("click", () => { if (guess && !state.revealed) reveal(); });
$("hint").addEventListener("click", () => {
  state.hinted = true;
  $("hint").disabled = true;
  $("hint").textContent = T.hintShown(countryName(state.people[state.i].burial.country));
});
$("next").addEventListener("click", () => { if (state.finished) showSummary(); else showRound(); });
$("again").addEventListener("click", () => newGame(state.mode));
$("share").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("share-text").textContent); $("share").textContent = T.copied; }
  catch { $("share").textContent = T.copyFail; }
  setTimeout(() => { $("share").textContent = T.copy; }, 2000);
});
document.querySelectorAll(".modes button").forEach((b) => b.addEventListener("click", () => {
  if (COUNTRY) { location.href = location.pathname + (b.dataset.mode === "daily" ? "" : `?m=${b.dataset.mode}`); return; }
  newGame(b.dataset.mode);
}));

$("round").textContent = T.loading;
fetch(ROOT + "data/graves.json")
  .then((r) => r.json())
  .then((data) => {
    DATA = data;
    const start = () => {
      if (COUNTRY && DATA.countries[COUNTRY]) {
        document.querySelector(".modes").insertAdjacentHTML("beforeend",
          `<button data-mode="country" class="active">${esc(T.countryMode(countryName(COUNTRY)))}</button>`);
        newGame("country");
      } else {
        const m = new URLSearchParams(location.search).get("m");
        newGame(POOLS[m] && m !== "country" ? m : "daily");
      }
    };
    if (map.loaded()) start(); else map.once("load", start);
  })
  .catch(() => { $("round").textContent = T.loadError; });
