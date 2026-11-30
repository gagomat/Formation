"use strict";

const ROUNDS = 5;
const MAX_POINTS = 5000;
const HINT_FACTOR = 0.7;
// Barème : 5000 pts à 0 km, ~1840 pts à 1500 km, ~0 au-delà de 8000 km.
const SCALE_KM = 1500;

const POOLS = {
  // Le défi quotidien puise dans les ~400 personnalités les plus connues
  // (mesure : nombre d'articles Wikipédia) pour rester accessible au grand public.
  daily: { size: 400, label: "Défi du jour" },
  easy: { size: 300, label: "Libre · facile" },
  hard: { size: Infinity, label: "Libre · expert" },
};

const $ = (id) => document.getElementById(id);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};

let ALL = [];
let state = null;
let guessLatLng = null;
let guessMarker = null;
let layers = [];

// ---------- Carte ----------
const map = L.map("map", { worldCopyJump: true, minZoom: 1 }).setView([30, 10], 2);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 18,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);

const pinIcon = (color) => L.divIcon({
  className: "",
  html: `<svg width="26" height="38" viewBox="0 0 26 38"><path d="M13 0C5.8 0 0 5.8 0 13c0 9.7 13 25 13 25s13-15.3 13-25C26 5.8 20.2 0 13 0z" fill="${color}" stroke="#fff" stroke-width="2"/><circle cx="13" cy="13" r="4.5" fill="#fff"/></svg>`,
  iconSize: [26, 38], iconAnchor: [13, 38],
});

map.on("click", (e) => {
  if (!state || state.revealed || state.finished) return;
  guessLatLng = e.latlng.wrap();
  if (guessMarker) guessMarker.setLatLng(e.latlng);
  else guessMarker = L.marker(e.latlng, { icon: pinIcon("#c0392b") }).addTo(map);
  $("guess").disabled = false;
  $("guess").textContent = "Valider ma réponse";
});

// ---------- Utilitaires ----------
function haversineKm(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function points(km, hinted) {
  const p = MAX_POINTS * Math.exp(-km / SCALE_KM);
  return Math.round((km < 0.5 ? MAX_POINTS : p) * (hinted ? HINT_FACTOR : 1));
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
  const year = neg ? `${y + 1} av. J.-C.` : String(y);
  // Une date au 1er janvier est le plus souvent une date connue à l'année près seulement.
  // Avant 1583, Wikidata convertit les dates en calendrier grégorien : le jour
  // affiché différerait de celui des livres d'histoire (julien). On montre l'année.
  if (!m || !d || (m === 1 && d === 1) || neg || y < 1583) return year;
  return `${d === 1 ? "1er" : d} ${MONTHS[m - 1]} ${year}`;
}
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
function thumb(url, w = 480) {
  if (!url) return null;
  return url.replace(/^http:/, "https:") + `?width=${w}`;
}
function fmtKm(km) { return km < 1 ? `${Math.round(km * 1000)} m` : `${Math.round(km).toLocaleString("fr-FR")} km`; }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

// ---------- Partie ----------
function newGame(mode) {
  const pool = ALL.filter((p) => p.img).slice(0, POOLS[mode].size);
  let picks, saved = null;
  if (mode === "daily") {
    const key = todayKey();
    picks = pick(pool, ROUNDS, mulberry32(hashStr("tombes-" + key)));
    saved = store.get("daily-" + key);
  } else {
    picks = pick(pool, ROUNDS, Math.random);
  }
  state = saved && saved.ids?.join() === picks.map((p) => p.qid).join()
    ? { ...saved, mode, people: picks }
    : { mode, people: picks, ids: picks.map((p) => p.qid), i: 0, results: [], finished: false };
  state.revealed = false;
  document.querySelectorAll(".modes button").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  if (state.finished) showSummary(); else showRound();
}

function clearMap() {
  layers.forEach((l) => map.removeLayer(l)); layers = [];
  if (guessMarker) { map.removeLayer(guessMarker); guessMarker = null; }
  guessLatLng = null;
}

function showRound() {
  clearMap();
  const p = state.people[state.i];
  state.revealed = false; state.hinted = false;
  $("summary").hidden = true; $("result").hidden = true;
  $("round").textContent = `${POOLS[state.mode].label} · manche ${state.i + 1} / ${ROUNDS}`;
  $("photo").src = thumb(p.img); $("photo").alt = `Portrait de ${p.name}`;
  const file = decodeURIComponent(p.img.split("/").pop());
  $("photo-credit").innerHTML = `Image : <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}" target="_blank" rel="noopener">Wikimedia Commons</a>`;
  $("name").textContent = p.name;
  $("dates").textContent = `${fmtDate(p.birth)} – ${fmtDate(p.death)}`;
  $("desc").textContent = p.desc ? p.desc.charAt(0).toUpperCase() + p.desc.slice(1) : "";
  $("hint").disabled = !p.burial.country; $("hint").textContent = "Indice : le pays (−30 %)";
  $("guess").disabled = true; $("guess").textContent = "Cliquez sur la carte";
  $("guess").hidden = false; $("hint").hidden = false;
  $("running").textContent = state.results.length ? `Total provisoire : ${total().toLocaleString("fr-FR")} pts` : "";
  map.setView([30, 10], 2);
}

function total() { return state.results.reduce((s, r) => s + r.pts, 0); }

function reveal() {
  const p = state.people[state.i];
  const truth = L.latLng(p.burial.lat, p.burial.lon);
  // On mesure la distance avec la copie du monde la plus proche du clic.
  const km = haversineKm(guessLatLng, truth);
  const pts = points(km, state.hinted);
  state.revealed = true;
  state.results.push({ km, pts, hinted: state.hinted });
  state.i += 1;
  if (state.i >= ROUNDS) state.finished = true;
  if (state.mode === "daily") store.set("daily-" + todayKey(), { ids: state.ids, i: state.i, results: state.results, finished: state.finished });

  const g = guessMarker.getLatLng();
  const t = L.latLng(truth.lat, truth.lng + Math.round((g.lng - truth.lng) / 360) * 360);
  layers.push(L.marker(t, { icon: pinIcon("#2f5d50") }).addTo(map).bindPopup(esc(p.burial.name)));
  layers.push(L.polyline([g, t], { color: "#c0392b", dashArray: "6 6", weight: 2 }).addTo(map));
  map.fitBounds(L.latLngBounds([g, t]).pad(0.3), { maxZoom: 12 });

  $("guess").hidden = true; $("hint").hidden = true;
  $("result").hidden = false;
  $("result").scrollIntoView({ block: "nearest", behavior: "smooth" });
  $("score").textContent = `${pts.toLocaleString("fr-FR")} pts · ${fmtKm(km)}`;
  $("answer").innerHTML = `${esc(p.name)} repose à <strong>${esc(p.burial.name)}</strong>${p.burial.country ? ` (${esc(p.burial.country)})` : ""}.`;
  $("links").innerHTML = `<a href="https://www.wikidata.org/wiki/${p.qid}" target="_blank" rel="noopener">Fiche Wikidata</a> · ` +
    `<a href="https://www.wikidata.org/wiki/${p.burial.qid}" target="_blank" rel="noopener">Le lieu</a> · ` +
    `<a href="https://www.openstreetmap.org/?mlat=${p.burial.lat}&mlon=${p.burial.lon}#map=16/${p.burial.lat}/${p.burial.lon}" target="_blank" rel="noopener">Voir sur OSM</a>`;
  $("next").textContent = state.finished ? "Voir mon résultat" : "Manche suivante";
  $("running").textContent = `Total : ${total().toLocaleString("fr-FR")} / ${(ROUNDS * MAX_POINTS).toLocaleString("fr-FR")} pts`;
}

function scoreEmoji(pts) { return pts >= 4500 ? "🟩" : pts >= 3000 ? "🟨" : pts >= 1000 ? "🟧" : "🟥"; }

function showSummary() {
  clearMap();
  $("result").hidden = true; $("guess").hidden = true; $("hint").hidden = true;
  $("summary").hidden = false;
  $("round").textContent = POOLS[state.mode].label + " · terminé";
  const last = state.people[ROUNDS - 1];
  $("photo").src = thumb(last.img); $("name").textContent = ""; $("dates").textContent = ""; $("desc").textContent = "";
  $("photo-credit").textContent = "";
  $("total").textContent = `${total().toLocaleString("fr-FR")} / ${(ROUNDS * MAX_POINTS).toLocaleString("fr-FR")}`;
  const line = state.results.map((r) => scoreEmoji(r.pts)).join("");
  const title = state.mode === "daily" ? `Où repose-t-il ? ${todayKey()}` : "Où repose-t-il ?";
  $("share-text").textContent = `${title}\n${line} ${total().toLocaleString("fr-FR")} pts\n${location.origin}${location.pathname}`;
  $("comeback").textContent = state.mode === "daily" ? "Nouveau défi demain à minuit. En attendant, essayez le mode libre !" : "";
  $("running").innerHTML = state.people.map((p, k) =>
    `${scoreEmoji(state.results[k].pts)} ${esc(p.name)} — ${esc(p.burial.name)} (${fmtKm(state.results[k].km)})`).join("<br>");
  state.people.forEach((p) => layers.push(
    L.marker([p.burial.lat, p.burial.lon], { icon: pinIcon("#2f5d50") }).addTo(map).bindPopup(`${esc(p.name)}<br>${esc(p.burial.name)}`)));
  map.fitBounds(L.latLngBounds(state.people.map((p) => [p.burial.lat, p.burial.lon])).pad(0.2));
}

// ---------- Événements ----------
$("guess").addEventListener("click", () => { if (guessLatLng && !state.revealed) reveal(); });
$("hint").addEventListener("click", () => {
  const p = state.people[state.i];
  state.hinted = true;
  $("hint").disabled = true;
  $("hint").textContent = `Pays : ${p.burial.country}`;
});
$("next").addEventListener("click", () => {
  if (state.finished) showSummary(); else showRound();
});
$("share").addEventListener("click", async () => {
  const text = $("share-text").textContent;
  try { await navigator.clipboard.writeText(text); $("share").textContent = "Copié !"; }
  catch { $("share").textContent = "Copie impossible — sélectionnez le texte"; }
  setTimeout(() => { $("share").textContent = "Copier mon résultat"; }, 2000);
});
document.querySelectorAll(".modes button").forEach((b) => b.addEventListener("click", () => newGame(b.dataset.mode)));

fetch("data/graves.json")
  .then((r) => r.json())
  .then((data) => { ALL = data; newGame("daily"); })
  .catch(() => { $("round").textContent = "Impossible de charger les données."; });
