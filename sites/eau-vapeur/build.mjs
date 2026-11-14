// Static site generator — no dependencies. Usage: node build.mjs  (output in ./dist)
// ADS_PREVIEW=1 node build.mjs  shows labelled placeholders where ads will go.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import config from "./site.config.mjs";
import { strings, routes } from "./src/i18n.mjs";
import { propsPT, saturationT, saturationP, tsat, TC, PC } from "./src/assets/if97.js";
import { renderChart } from "./src/assets/chart.js";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, "src");
const DIST = path.join(ROOT, "dist");
const LANGS = ["en", "fr"];
const SITE = config.siteUrl.replace(/\/$/, "");
const ADS = config.adsense?.client || "";
const ADS_PREVIEW = process.env.ADS_PREVIEW === "1";

const warnings = [];
if (SITE.includes("example.com")) warnings.push("siteUrl is still https://example.com — set your real domain in site.config.mjs");
for (const k of ["name", "contactEmail", "host"]) if (!config.publisher[k]) warnings.push(`publisher.${k} is empty — the legal page shows a placeholder`);
if (!ADS) warnings.push("adsense.client is empty — site built without ads");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
const write = (rel, content) => {
  const file = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};

/* ---------- assets (content-hashed query string for long-term caching) ---------- */
fs.rmSync(DIST, { recursive: true, force: true });
const sha = (buf) => crypto.createHash("sha1").update(buf).digest("hex").slice(0, 8);
const assetVer = {};
const assetDir = path.join(SRC, "assets");
// JS modules import each other: rewrite the imports with the dependency's hash so
// every URL is immutable and a new deploy can never mix old and new modules.
for (const f of ["if97.js", "chart.js", "app.js"]) {
  const code = fs.readFileSync(path.join(assetDir, f), "utf8").replace(/from "\.\/([\w.-]+\.js)"/g, (m, dep) => `from "./${dep}?v=${assetVer[dep]}"`);
  assetVer[f] = sha(code);
  write(path.join("assets", f), code);
}
for (const f of fs.readdirSync(assetDir)) {
  if (assetVer[f]) continue;
  const buf = fs.readFileSync(path.join(assetDir, f));
  assetVer[f] = sha(buf);
  write(path.join("assets", f), buf);
}
const asset = (f) => `/assets/${f}?v=${assetVer[f]}`;

/* ---------- helpers ---------- */
const nf = (lang, sig) => new Intl.NumberFormat(lang, { maximumSignificantDigits: sig, useGrouping: false });
const fx = (lang, digits) => {
  const f = new Intl.NumberFormat(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false });
  return { format: (v) => f.format(Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v) }; // never print "-0.00"
};
const C = (k) => k - 273.15;

function adSlot(lang, slotKey) {
  const slot = config.adsense?.slots?.[slotKey];
  if (ADS && slot) {
    return `<aside class="ad-wrap" aria-label="${esc(strings[lang].adLabel)}"><span class="ad-label">${esc(strings[lang].adLabel)}</span><div class="ad"><ins class="adsbygoogle" style="display:block;width:100%" data-ad-client="${esc(ADS)}" data-ad-slot="${esc(slot)}" data-ad-format="auto" data-full-width-responsive="true"></ins></div><script>(adsbygoogle = window.adsbygoogle || []).push({});</script></aside>`;
  }
  if (ADS_PREVIEW) return `<aside class="ad-wrap"><span class="ad-label">${esc(strings[lang].adLabel)}</span><div class="ad ad-preview">${slotKey}</div></aside>`;
  return "";
}

const LOGO = `<svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#1c5cab"/><path d="M6 25C11 24 15 21 18 15s5-8 8-8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="26" cy="7" r="2.6" fill="#fff"/></svg>`;

function page({ lang, key, title, description, body, head = "", scripts = "", noindex = false }) {
  const t = strings[lang];
  const other = lang === "en" ? "fr" : "en";
  const url = SITE + routes[key]?.[lang];
  const alternates = routes[key]
    ? LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}${routes[key][l]}">`).join("\n") +
      `\n<link rel="alternate" hreflang="x-default" href="${SITE}${routes[key].en}">`
    : "";
  const nav = ["home", "table", "about"]
    .map((k) => `<a href="${routes[k][lang]}"${k === key ? ' aria-current="page"' : ""}>${esc(t.nav[k])}</a>`)
    .join("");
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">\n${alternates}`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(config.siteName[lang])}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${noindex ? "" : `<meta property="og:url" content="${url}">`}
<meta property="og:locale" content="${t.ogLocale}">
<meta property="og:image" content="${SITE}/assets/og-${lang}.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1c5cab">
${config.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(config.googleSiteVerification)}">` : ""}
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${asset("style.css")}">
${ADS ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(ADS)}" crossorigin="anonymous"></script>` : ""}
${head}
</head>
<body>
<a class="skip" href="#main">${esc(t.skip)}</a>
<header class="site-header"><div class="wrap">
<a class="brand" href="${routes.home[lang]}">${LOGO}<span>${esc(config.siteName[lang])}</span></a>
<nav class="site-nav" aria-label="Main">${nav}<a class="lang" href="${routes[key]?.[other] ?? routes.home[other]}" hreflang="${other}" lang="${other}" title="${esc(t.langSwitchLabel)}">${esc(t.langSwitch)}</a></nav>
</div></header>
<main id="main" class="wrap">
${body}
</main>
<footer class="site-footer"><div class="wrap">
<p>${esc(t.footer)}</p>
<a href="${routes.about[lang]}">${esc(t.nav.about)}</a>
<a href="${routes.legal[lang]}">${esc(t.nav.legal)}</a>
<a href="${routes.table[lang]}">${esc(t.nav.table)}</a>
</div></footer>
${scripts}
</body>
</html>
`;
}

/* ---------- home ---------- */
function examplesTable(lang) {
  const t = strings[lang];
  const n = nf(lang, 5);
  const rows = [[25, 1], [80, 1], [150, 10], [200, 10], [400, 100], [550, 250]]
    .map(([tc, bar]) => {
      const s = propsPT(tc + 273.15, bar / 10);
      return `<tr><td>${n.format(tc)} °C</td><td>${n.format(bar)} bar</td><td>${esc(t.app.phase[s.phase])}</td><td>${n.format(s.rho)} kg/m³</td><td>${n.format(s.h)} kJ/kg</td><td>${n.format(s.s)} kJ/(kg·K)</td></tr>`;
    })
    .join("");
  return `<div class="table-scroll"><table class="data"><thead><tr>${t.home.exampleHead.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function homePage(lang) {
  const t = strings[lang], h = t.home;
  const vars = {
    tc: fx(lang, 2).format(C(TC)),
    pc: fx(lang, 2).format(PC * 10),
    boil: fx(lang, 2).format(C(tsat(0.101325))),
    boil10: fx(lang, 1).format(C(tsat(1))),
    tableUrl: routes.table[lang],
    aboutUrl: routes.about[lang],
    examples: examplesTable(lang),
  };
  const chartLabels = { ...t.app.chart, critical: `${t.app.chart.critical} · ${vars.tc} °C · ${vars.pc} bar` };
  const svg = renderChart({ width: 680, height: 460, tUnit: "C", pUnit: "bar", locale: lang, labels: chartLabels });
  const opt = (pairs) => pairs.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
  const sections = h.sections
    .map(([title, html], i) => `<h2>${esc(title)}</h2>${fill(html, vars)}${i === 1 ? adSlot(lang, "inContent") : ""}`)
    .join("\n");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: h.h1,
    url: SITE + routes.home[lang],
    description: h.description,
    inLanguage: lang,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
  };
  const body = `
<div class="hero"><h1>${esc(h.h1)}</h1><p class="lead">${esc(h.lead)}</p></div>
<div class="tool">
<section class="card" aria-labelledby="chart-h">
<h2 id="chart-h">${esc(h.chartTitle)}</h2>
<div class="controls">
<div class="field"><label for="in-t">${esc(h.temperature)}</label><div class="combo"><input id="in-t" type="text" inputmode="decimal" autocomplete="off" value="200"><select id="in-tu" aria-label="${esc(h.tUnit)}">${opt([["C", "°C"], ["K", "K"], ["F", "°F"]])}</select></div></div>
<div class="field"><label for="in-p">${esc(h.pressure)}</label><div class="combo"><input id="in-p" type="text" inputmode="decimal" autocomplete="off" value="10"><select id="in-pu" aria-label="${esc(h.pUnit)}">${opt([["bar", "bar"], ["MPa", "MPa"], ["kPa", "kPa"], ["psi", "psi"], ["atm", "atm"]])}</select></div></div>
<div class="field"><label for="in-sys">${esc(h.units)}</label><select id="in-sys">${opt([["si", esc(h.si)], ["imp", esc(h.imp)]])}</select></div>
</div>
<div id="pt-chart" class="pt-chart" tabindex="0" role="application" aria-label="${esc(h.chartAria)}">${svg}<div id="pt-tip" class="pt-tip" hidden></div></div>
<p class="hint">${esc(h.hint)}</p>
</section>
<section class="card" aria-labelledby="res-h">
<div class="res-head"><h2 id="res-h">${esc(h.results)}</h2><span id="res-phase" class="phase">—</span></div>
<p id="res-msg" class="res-msg" role="alert" hidden></p>
<div aria-live="polite">
<table class="res-table"><thead class="sr-only"><tr><th scope="col">${esc(h.property)}</th><th scope="col">${esc(h.value)}</th><th scope="col">${esc(h.unit)}</th></tr></thead><tbody id="res-body"></tbody></table>
</div>
<div class="actions"><button type="button" class="btn btn-primary" id="btn-copy">${esc(h.copyValues)}</button><button type="button" class="btn" id="btn-link">${esc(h.copyLink)}</button><span id="copy-status" class="copy-status" role="status"></span></div>
</section>
</div>
<noscript><p class="res-msg">JavaScript is required for the interactive calculator. The <a href="${routes.table[lang]}">${esc(t.nav.table)}</a> works without it.</p></noscript>
${adSlot(lang, "belowTool")}
<article class="content">
${sections}
</article>`;
  return page({
    lang, key: "home", title: h.title, description: h.description, body,
    head: `<link rel="modulepreload" href="${asset("if97.js")}">\n<link rel="modulepreload" href="${asset("chart.js")}">\n<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`,
    scripts: `<script type="application/json" id="i18n">${JSON.stringify(t.app).replace(/</g, "\\u003c")}</script>\n<script type="module" src="${asset("app.js")}"></script>`,
  });
}

/* ---------- saturated steam table ---------- */
const T_LIST = [0.01, ...Array.from({ length: 74 }, (_, i) => (i + 1) * 5)]; // °C, up to 370
const P_LIST = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 1.01325, 1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 120, 140, 160, 180, 200, 220]; // bar

function satRow(s) {
  return { T: C(s.T), P: s.p * 10, vf: s.liquid.v, vg: s.vapor.v, hf: s.liquid.h, hfg: s.vapor.h - s.liquid.h, hg: s.vapor.h, sf: s.liquid.s, sg: s.vapor.s };
}
const SAT_T = T_LIST.map((tc) => satRow(saturationT(tc + 273.15)));
const SAT_P = P_LIST.map((bar) => satRow(saturationP(bar / 10)));
const COLS = ["vf", "vg", "hf", "hfg", "hg", "sf", "sg"];
const UNITS = { T: "°C", P: "bar", vf: "m³/kg", vg: "m³/kg", hf: "kJ/kg", hfg: "kJ/kg", hg: "kJ/kg", sf: "kJ/(kg·K)", sg: "kJ/(kg·K)" };

function satTable(lang, rows, first, second) {
  const t = strings[lang].table;
  const n5 = nf(lang, 5);
  const f = { T: (v) => fx(lang, 2).format(v), P: (v) => n5.format(v), vf: (v) => fx(lang, 7).format(v), vg: (v) => n5.format(v), hf: (v) => fx(lang, 2).format(v), hfg: (v) => fx(lang, 1).format(v), hg: (v) => fx(lang, 1).format(v), sf: (v) => fx(lang, 4).format(v), sg: (v) => fx(lang, 4).format(v) };
  const keys = [first, second, ...COLS];
  const head = keys.map((k) => `<th scope="col">${t.cols[k]}<small>${UNITS[k]}</small></th>`).join("");
  const body = rows.map((r) => `<tr>${keys.map((k, i) => (i === 0 ? `<th scope="row">${f[k](r[k])}</th>` : `<td>${f[k](r[k])}</td>`)).join("")}</tr>`).join("\n");
  return `<div class="table-scroll"><table class="data"><thead><tr>${head}</tr></thead><tbody>\n${body}\n</tbody></table></div>`;
}

function tablePage(lang) {
  const t = strings[lang], s = t.table;
  const vars = { tc: fx(lang, 2).format(C(TC)), pc: fx(lang, 2).format(PC * 10) };
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: s.h1,
    description: s.description,
    url: SITE + routes.table[lang],
    inLanguage: lang,
    isAccessibleForFree: true,
    creator: { "@type": "Organization", name: config.siteName[lang], url: SITE },
    distribution: [{ "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${SITE}/assets/saturated-steam-table.csv` }],
    variableMeasured: ["Saturation pressure", "Saturation temperature", "Specific volume", "Specific enthalpy", "Specific entropy"],
  };
  const body = `
<div class="hero"><h1>${esc(s.h1)}</h1><p class="lead">${esc(s.lead)}</p></div>
<p><a class="btn btn-primary" style="display:inline-block;text-decoration:none" href="${routes.home[lang]}">${esc(s.back)}</a> <a class="btn" style="display:inline-block;text-decoration:none" href="/assets/saturated-steam-table.csv" download>${esc(s.csv)}</a></p>
<p class="hint">${s.legend}</p>
<h2 id="by-temperature">${esc(s.byT)}</h2>
${satTable(lang, SAT_T, "T", "P")}
${adSlot(lang, "inContent")}
<h2 id="by-pressure">${esc(s.byP)}</h2>
${satTable(lang, SAT_P, "P", "T")}
<p class="hint">${esc(fill(s.note, vars))}</p>`;
  return page({ lang, key: "table", title: s.title, description: s.description, body, head: `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` });
}

function satCsv() {
  const keys = ["T", "P", ...COLS];
  const head = keys.map((k) => `${k} [${UNITS[k]}]`).join(",");
  const line = (r) => keys.map((k) => Number(r[k].toPrecision(7))).join(",");
  return [head, ...SAT_T.map(line), ...SAT_P.map(line)].join("\n") + "\n";
}

/* ---------- about / legal / 404 ---------- */
function aboutPage(lang) {
  const a = strings[lang].about;
  return page({ lang, key: "about", title: a.title, description: a.description, body: `<div class="hero"><h1>${esc(a.h1)}</h1></div><article class="content">${a.body}</article>` });
}

function legalPage(lang) {
  const l = strings[lang].legal;
  const val = (v) => (v ? esc(v) : `<span class="todo">${esc(l.todo)}</span>`);
  const body = `<div class="hero"><h1>${esc(l.h1)}</h1></div><article class="content">
<h2>${esc(l.publisher)}</h2><p>${val(config.publisher.name)}</p>
<h2>${esc(l.contact)}</h2><p>${val(config.publisher.contactEmail)}</p>
<h2>${esc(l.host)}</h2><p>${val(config.publisher.host)}</p>
${ADS ? l.bodyAds : l.bodyNoAds}
${l.bodyEnd}
</article>`;
  return page({ lang, key: "legal", title: l.title, description: l.description, body });
}

function notFoundPage() {
  const body = LANGS.map((lang) => {
    const n = strings[lang].notFound;
    return `<div class="hero" lang="${lang}"><h1>${esc(n.h1)}</h1><p class="lead">${esc(n.body)} <a href="${routes.home[lang]}">${esc(n.link)}</a></p></div>`;
  }).join("");
  return page({ lang: "en", key: "notfound", title: strings.en.notFound.title, description: strings.en.notFound.body, body, noindex: true });
}

/* ---------- emit ---------- */
const toFile = (route) => path.join(route, "index.html");
for (const lang of LANGS) {
  write(toFile(routes.home[lang]), homePage(lang));
  write(toFile(routes.table[lang]), tablePage(lang));
  write(toFile(routes.about[lang]), aboutPage(lang));
  write(toFile(routes.legal[lang]), legalPage(lang));
}
write("404.html", notFoundPage());
write("assets/saturated-steam-table.csv", satCsv());

const today = new Date().toISOString().slice(0, 10);
const urls = Object.values(routes)
  .flatMap((r) => LANGS.map((lang) => `<url><loc>${SITE}${r[lang]}</loc><lastmod>${today}</lastmod>${LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE}${r[l]}"/>`).join("")}<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${r.en}"/></url>`))
  .join("\n");
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`);
write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
if (ADS) write("ads.txt", `google.com, ${ADS.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0\n`);
// Cache headers for Cloudflare Pages / Netlify (ignored by other hosts).
write("_headers", `/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);

console.log(`Built ${LANGS.length * 4 + 1} pages into ${path.relative(process.cwd(), DIST) || "."}/`);
for (const w of warnings) console.warn("  ! " + w);
