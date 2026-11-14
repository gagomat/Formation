/*
 * Pressure–temperature phase diagram of water, rendered as an SVG string.
 * Shared by the build script (static pre-render, no JS needed to see the
 * diagram) and by the browser app (re-render on resize / unit change).
 */
import { psat, TC, PC } from "./if97.js";

export const RANGE = { tMin: 273.15, tMax: 1073.15, pMin: 1e-4, pMax: 100 }; // K, MPa

export const T_UNITS = {
  C: { label: "°C", fromK: (k) => k - 273.15, toK: (v) => v + 273.15 },
  K: { label: "K", fromK: (k) => k, toK: (v) => v },
  F: { label: "°F", fromK: (k) => (k - 273.15) * 1.8 + 32, toK: (v) => (v - 32) / 1.8 + 273.15 },
};

export const P_UNITS = {
  bar: { label: "bar", perMPa: 10 },
  MPa: { label: "MPa", perMPa: 1 },
  kPa: { label: "kPa", perMPa: 1000 },
  psi: { label: "psi", perMPa: 145.0377377 },
  atm: { label: "atm", perMPa: 1 / 0.101325 },
};

export function layout(width, height) {
  const m = { l: 58, r: 14, t: 14, b: 44 };
  const pw = width - m.l - m.r;
  const ph = height - m.t - m.b;
  const lp0 = Math.log10(RANGE.pMin), lp1 = Math.log10(RANGE.pMax);
  return {
    width, height, m, pw, ph,
    x: (T) => m.l + ((T - RANGE.tMin) / (RANGE.tMax - RANGE.tMin)) * pw,
    y: (p) => m.t + (1 - (Math.log10(p) - lp0) / (lp1 - lp0)) * ph,
    T: (px) => RANGE.tMin + ((px - m.l) / pw) * (RANGE.tMax - RANGE.tMin),
    p: (py) => Math.pow(10, lp0 + (1 - (py - m.t) / ph) * (lp1 - lp0)),
  };
}

function niceStep(span, maxTicks) {
  for (const s of [50, 100, 200, 250, 500, 1000]) if (span / s <= maxTicks) return s;
  return 1000;
}

const r1 = (n) => n.toFixed(1);

/**
 * opts: { width, height, tUnit, pUnit, locale, labels: {liquid, vapor, supercritical,
 *         critical, saturation, temperature, pressure} }
 */
export function renderChart(opts) {
  const { width, height, labels } = opts;
  const tu = T_UNITS[opts.tUnit || "C"];
  const pu = P_UNITS[opts.pUnit || "bar"];
  const L = layout(width, height);
  const nf = new Intl.NumberFormat(opts.locale || "en", { maximumSignificantDigits: 4 });
  const { tMin, tMax, pMin, pMax } = RANGE;
  const x0 = L.x(tMin), x1 = L.x(tMax), y0 = L.y(pMin), y1 = L.y(pMax);
  const xc = L.x(TC), yc = L.y(PC);

  // Saturation curve from 0 °C to the critical point.
  const sat = [];
  for (let i = 0; i <= 120; i++) {
    const T = tMin + ((TC - tMin) * i) / 120;
    sat.push(`${r1(L.x(T))},${r1(L.y(psat(T)))}`);
  }
  const satPath = "M" + sat.join("L");

  const out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" class="pt-svg" aria-hidden="true" focusable="false">`);

  // Phase regions (tinted areas, labelled directly).
  out.push(`<path class="reg reg-liquid" d="${satPath}L${r1(xc)},${r1(y1)}L${r1(x0)},${r1(y1)}Z"/>`);
  out.push(`<path class="reg reg-vapor" d="${satPath}L${r1(x1)},${r1(yc)}L${r1(x1)},${r1(y0)}L${r1(x0)},${r1(y0)}Z"/>`);
  out.push(`<path class="reg reg-super" d="M${r1(xc)},${r1(yc)}L${r1(x1)},${r1(yc)}L${r1(x1)},${r1(y1)}L${r1(xc)},${r1(y1)}Z"/>`);

  // Grid + ticks.
  const tLo = tu.fromK(tMin), tHi = tu.fromK(tMax);
  const step = niceStep(tHi - tLo, Math.max(3, Math.floor(L.pw / 62)));
  for (let v = Math.ceil(tLo / step) * step; v <= tHi + 1e-9; v += step) {
    const px = r1(L.x(tu.toK(v)));
    out.push(`<line class="grid" x1="${px}" x2="${px}" y1="${r1(y1)}" y2="${r1(y0)}"/>`);
    out.push(`<text class="tick" x="${px}" y="${r1(y0 + 16)}" text-anchor="middle">${nf.format(v)}</text>`);
  }
  const kLo = Math.ceil(Math.log10(pMin * pu.perMPa) - 1e-9);
  const kHi = Math.floor(Math.log10(pMax * pu.perMPa) + 1e-9);
  const skip = L.ph / (kHi - kLo + 1) < 22 ? 2 : 1;
  for (let k = kLo; k <= kHi; k++) {
    const val = Math.pow(10, k);
    const py = r1(L.y(val / pu.perMPa));
    out.push(`<line class="grid" x1="${r1(x0)}" x2="${r1(x1)}" y1="${py}" y2="${py}"/>`);
    if ((k - kLo) % skip === 0)
      out.push(`<text class="tick" x="${r1(x0 - 7)}" y="${py}" dy="0.32em" text-anchor="end">${nf.format(Number(val.toPrecision(1)))}</text>`);
  }

  // Supercritical boundaries (conventional, dashed) and saturation curve.
  out.push(`<path class="bound" d="M${r1(xc)},${r1(yc)}L${r1(x1)},${r1(yc)}M${r1(xc)},${r1(yc)}L${r1(xc)},${r1(y1)}"/>`);
  out.push(`<path class="sat" d="${satPath}"/>`);
  out.push(`<rect class="frame" x="${r1(x0)}" y="${r1(y1)}" width="${r1(x1 - x0)}" height="${r1(y0 - y1)}"/>`);

  // Direct labels.
  const lab = (cls, x, y, text, anchor = "middle") =>
    `<text class="${cls}" x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}">${text}</text>`;
  out.push(lab("reg-label", x0 + (xc - x0) * 0.42, y1 + (yc - y1) * 0.5 + 5, labels.liquid));
  out.push(lab("reg-label", xc + (x1 - xc) * 0.5, y1 + (yc - y1) * 0.5 + 5, labels.supercritical));
  out.push(lab("reg-label", x0 + (x1 - x0) * 0.62, yc + (y0 - yc) * 0.55, labels.vapor));
  const sx = L.x(420), sy = L.y(psat(420));
  out.push(`<text class="note" x="${r1(sx + 10)}" y="${r1(sy + 16)}" text-anchor="start">${labels.saturation}</text>`);
  out.push(`<circle class="crit" cx="${r1(xc)}" cy="${r1(yc)}" r="4.5"/>`);
  out.push(`<text class="note" x="${r1(xc + 9)}" y="${r1(yc + 16)}" text-anchor="start">${labels.critical}</text>`);

  // Axis titles.
  out.push(lab("axis-title", x0 + (x1 - x0) / 2, height - 8, `${labels.temperature} (${tu.label})`));
  out.push(`<text class="axis-title" transform="translate(13 ${r1(y1 + (y0 - y1) / 2)}) rotate(-90)" text-anchor="middle">${labels.pressure} (${pu.label})</text>`);

  out.push(`<g class="overlay"></g></svg>`);
  return out.join("");
}
