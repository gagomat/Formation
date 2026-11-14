import { propsPT, T_MIN, T_MAX, P_MAX } from "./if97.js";
import { renderChart, layout, RANGE, T_UNITS, P_UNITS } from "./chart.js";

const I18N = JSON.parse(document.getElementById("i18n").textContent);
const locale = document.documentElement.lang || "en";
const $ = (id) => document.getElementById(id);

const els = {
  chart: $("pt-chart"), tip: $("pt-tip"),
  t: $("in-t"), p: $("in-p"), tu: $("in-tu"), pu: $("in-pu"), sys: $("in-sys"),
  body: $("res-body"), phase: $("res-phase"), msg: $("res-msg"),
  copyLink: $("btn-link"), copyVals: $("btn-copy"), status: $("copy-status"),
};

const state = { T: 473.15, p: 1.0, tu: "C", pu: "bar", sys: "si" };
let L = null;

/* ---------- formatting ---------- */
const fmt = (v, sig = 6) => {
  if (v == null || !isFinite(v)) return "—";
  const a = Math.abs(v);
  if (a !== 0 && (a < 1e-4 || a >= 1e7))
    return new Intl.NumberFormat(locale, { notation: "scientific", maximumSignificantDigits: sig }).format(v);
  return new Intl.NumberFormat(locale, { maximumSignificantDigits: sig, useGrouping: false }).format(v);
};
const parseNum = (s) => {
  const v = Number(String(s).trim().replace(/\s/g, "").replace(",", "."));
  return String(s).trim() === "" ? NaN : v;
};
const inputVal = (v) => String(Number(v.toPrecision(6)));
const DEC = new Intl.NumberFormat(locale).format(1.5).charAt(1);
const fieldVal = (v) => inputVal(v).replace(".", DEC);
// Clicked points are snapped to round numbers in the displayed units (1° and 3 significant digits).
function snap(T, p) {
  const tu = T_UNITS[state.tu], pu = P_UNITS[state.pu];
  const Ts = tu.toK(Math.round(tu.fromK(T)));
  const ps = Number((p * pu.perMPa).toPrecision(3)) / pu.perMPa;
  return [Math.min(RANGE.tMax, Math.max(RANGE.tMin, Ts)), Math.min(RANGE.pMax, Math.max(RANGE.pMin, ps))];
}

/* ---------- output unit systems ---------- */
// [key, SI unit, SI factor, imperial unit, imperial factor (from internal SI base)]
const ROWS = [
  ["rho", "kg/m³", 1, "lb/ft³", 0.0624279606],
  ["v", "m³/kg", 1, "ft³/lb", 16.0184634],
  ["h", "kJ/kg", 1, "Btu/lb", 0.429922614],
  ["u", "kJ/kg", 1, "Btu/lb", 0.429922614],
  ["s", "kJ/(kg·K)", 1, "Btu/(lb·°R)", 0.238845897],
  ["cp", "kJ/(kg·K)", 1, "Btu/(lb·°R)", 0.238845897],
  ["cv", "kJ/(kg·K)", 1, "Btu/(lb·°R)", 0.238845897],
  ["w", "m/s", 1, "ft/s", 3.2808399],
  ["mu", "µPa·s", 1e6, "lb/(ft·h)", 2419.08831],
  ["nu", "mm²/s", 1e6, "ft²/h", 38750.0775],
  ["lambda", "W/(m·K)", 1, "Btu/(h·ft·°F)", 0.577789317],
  ["prandtl", "–", 1, "–", 1],
  ["z", "–", 1, "–", 1],
];

/* ---------- chart ---------- */
function chartLabels(narrow) {
  const tu = T_UNITS[state.tu], pu = P_UNITS[state.pu];
  return {
    ...I18N.chart,
    critical: narrow ? I18N.chart.critical : `${I18N.chart.critical} · ${fmt(tu.fromK(647.096), 5)} ${tu.label} · ${fmt(22.064 * pu.perMPa, 5)} ${pu.label}`,
  };
}

function drawChart() {
  const w = Math.max(280, Math.round(els.chart.clientWidth));
  const h = Math.round(Math.min(500, Math.max(300, w * 0.68)));
  L = layout(w, h);
  els.chart.style.height = h + "px";
  const tip = els.tip;
  els.chart.innerHTML = renderChart({ width: w, height: h, tUnit: state.tu, pUnit: state.pu, locale, labels: chartLabels(w < 520) });
  els.chart.appendChild(tip);
  drawMarker();
}

const inChart = (T, p) => T >= RANGE.tMin && T <= RANGE.tMax && p >= RANGE.pMin && p <= RANGE.pMax;

function overlay(hover) {
  const g = els.chart.querySelector(".overlay");
  if (!g) return;
  let s = "";
  const x0 = L.m.l, y0 = L.m.t + L.ph;
  if (hover) {
    s += `<path class="cross" d="M${hover.x},${L.m.t}V${y0}M${x0},${hover.y}H${x0 + L.pw}"/>`;
  }
  if (inChart(state.T, state.p)) {
    const x = L.x(state.T).toFixed(1), y = L.y(state.p).toFixed(1);
    s += `<path class="sel-line" d="M${x},${y}V${y0}M${x},${y}H${x0}"/>`;
    s += `<circle class="sel" cx="${x}" cy="${y}" r="6.5"/>`;
  }
  g.innerHTML = s;
}
const drawMarker = () => overlay(null);

function pointFromEvent(e) {
  const r = els.chart.getBoundingClientRect();
  const x = Math.min(L.m.l + L.pw, Math.max(L.m.l, e.clientX - r.left));
  const y = Math.min(L.m.t + L.ph, Math.max(L.m.t, e.clientY - r.top));
  return { x, y, T: L.T(x), p: L.p(y) };
}

function showTip(pt) {
  const tu = T_UNITS[state.tu], pu = P_UNITS[state.pu];
  const st = propsPT(pt.T, pt.p);
  els.tip.innerHTML =
    `<strong>${fmt(tu.fromK(pt.T), 4)} ${tu.label} · ${fmt(pt.p * pu.perMPa, 4)} ${pu.label}</strong>` +
    (st ? `<span>${I18N.phase[st.phase]}</span>` : "");
  els.tip.hidden = false;
  const tw = els.tip.offsetWidth, th = els.tip.offsetHeight;
  let left = pt.x + 14, top = pt.y - th - 10;
  if (left + tw > L.width - 4) left = pt.x - tw - 14;
  if (top < 4) top = pt.y + 14;
  els.tip.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}

function bindChart() {
  const c = els.chart;
  c.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const pt = pointFromEvent(e);
    overlay(pt);
    showTip(pt);
  });
  c.addEventListener("pointerleave", () => {
    els.tip.hidden = true;
    drawMarker();
  });
  c.addEventListener("click", (e) => {
    const pt = pointFromEvent(e);
    setPoint(...snap(pt.T, pt.p), true);
  });
  c.addEventListener("keydown", (e) => {
    const k = e.key;
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(k)) return;
    e.preventDefault();
    const big = e.shiftKey ? 10 : 1;
    let T = Math.min(RANGE.tMax, Math.max(RANGE.tMin, state.T));
    let lp = Math.log10(Math.min(RANGE.pMax, Math.max(RANGE.pMin, state.p)));
    if (k === "ArrowLeft") T -= 2 * big;
    if (k === "ArrowRight") T += 2 * big;
    if (k === "ArrowUp") lp += 0.02 * big;
    if (k === "ArrowDown") lp -= 0.02 * big;
    setPoint(...snap(T, Math.pow(10, lp)), true);
  });
  if ("ResizeObserver" in window) {
    let lastW = 0;
    new ResizeObserver(() => {
      const w = Math.round(c.clientWidth);
      if (w !== lastW) {
        lastW = w;
        drawChart();
      }
    }).observe(c);
  }
}

/* ---------- results ---------- */
function row(label, value, unit) {
  return `<tr><th scope="row">${label}</th><td class="num">${value}</td><td class="unit">${unit}</td></tr>`;
}

function renderResults() {
  const tu = T_UNITS[state.tu], pu = P_UNITS[state.pu];
  const st = propsPT(state.T, state.p);
  if (!st) {
    els.phase.className = "phase";
    els.phase.textContent = "—";
    els.msg.hidden = false;
    els.msg.textContent = I18N.outOfRange;
    els.body.innerHTML = "";
    return null;
  }
  els.msg.hidden = true;
  els.phase.className = "phase phase-" + st.phase;
  els.phase.textContent = I18N.phase[st.phase];
  const imp = state.sys === "imp";
  let html = "";
  html += row(I18N.props.T, fmt(tu.fromK(st.T)), tu.label);
  html += row(I18N.props.p, fmt(st.p * pu.perMPa), pu.label);
  for (const [key, uSi, fSi, uImp, fImp] of ROWS) {
    html += row(I18N.props[key], fmt(st[key] * (imp ? fImp : fSi)), imp ? uImp : uSi);
  }
  html += row(I18N.props.tsat, st.tsat ? fmt(tu.fromK(st.tsat)) : "—", st.tsat ? tu.label : "");
  html += row(I18N.props.psat, st.psat ? fmt(st.psat * pu.perMPa) : "—", st.psat ? pu.label : "");
  html += row(I18N.props.region, String(st.region), "");
  els.body.innerHTML = html;
  return st;
}

/* ---------- state ---------- */
function syncInputs() {
  els.t.value = fieldVal(T_UNITS[state.tu].fromK(state.T));
  els.p.value = fieldVal(state.p * P_UNITS[state.pu].perMPa);
  els.tu.value = state.tu;
  els.pu.value = state.pu;
  els.sys.value = state.sys;
}

function syncUrl() {
  const q = new URLSearchParams();
  q.set("t", inputVal(T_UNITS[state.tu].fromK(state.T)));
  q.set("p", inputVal(state.p * P_UNITS[state.pu].perMPa));
  if (state.tu !== "C") q.set("tu", state.tu);
  if (state.pu !== "bar") q.set("pu", state.pu);
  if (state.sys !== "si") q.set("sys", state.sys);
  history.replaceState(null, "", location.pathname + "?" + q.toString());
}

function setPoint(T, p, fromChart) {
  state.T = T;
  state.p = p;
  if (fromChart) syncInputs();
  renderResults();
  drawMarker();
  syncUrl();
}

function onInput() {
  const t = parseNum(els.t.value), p = parseNum(els.p.value);
  els.t.setAttribute("aria-invalid", String(!isFinite(t)));
  els.p.setAttribute("aria-invalid", String(!isFinite(p) || p <= 0));
  if (!isFinite(t) || !isFinite(p) || p <= 0) return;
  setPoint(T_UNITS[state.tu].toK(t), p / P_UNITS[state.pu].perMPa, false);
}

function readUrl() {
  const q = new URLSearchParams(location.search);
  if (T_UNITS[q.get("tu")]) state.tu = q.get("tu");
  if (P_UNITS[q.get("pu")]) state.pu = q.get("pu");
  if (q.get("sys") === "imp") state.sys = "imp";
  const t = parseNum(q.get("t") ?? ""), p = parseNum(q.get("p") ?? "");
  if (isFinite(t) && isFinite(p) && p > 0) {
    const T = T_UNITS[state.tu].toK(t), pm = p / P_UNITS[state.pu].perMPa;
    if (T >= T_MIN && T <= T_MAX && pm <= P_MAX) {
      state.T = T;
      state.p = pm;
    }
  }
}

async function copy(text, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
    els.status.textContent = okMsg;
  } catch {
    els.status.textContent = I18N.copyFailed;
  }
  setTimeout(() => (els.status.textContent = ""), 2500);
}

function bindControls() {
  els.t.addEventListener("input", onInput);
  els.p.addEventListener("input", onInput);
  els.tu.addEventListener("change", () => {
    state.tu = els.tu.value;
    syncInputs();
    drawChart();
    renderResults();
    syncUrl();
  });
  els.pu.addEventListener("change", () => {
    state.pu = els.pu.value;
    syncInputs();
    drawChart();
    renderResults();
    syncUrl();
  });
  els.sys.addEventListener("change", () => {
    state.sys = els.sys.value;
    renderResults();
    syncUrl();
  });
  els.copyLink.addEventListener("click", () => {
    syncUrl();
    copy(location.href, I18N.linkCopied);
  });
  els.copyVals.addEventListener("click", () => {
    const lines = [...els.body.querySelectorAll("tr")].map((tr) => [...tr.children].map((c) => c.textContent).join("\t"));
    copy([`${I18N.props.phase}\t${els.phase.textContent}`, ...lines].join("\n"), I18N.valuesCopied);
  });
}

readUrl();
syncInputs();
bindControls();
bindChart();
drawChart();
renderResults();
