// Verification against the computer-program check values published in the
// IAPWS-IF97 release (Tables 5, 15, 33, 35, 36, 42) http://www.iapws.org/relguide/IF97-Rev.html
import test from "node:test";
import assert from "node:assert/strict";
import { propsPT, region3, psat, tsat, p23, t23, viscosity, saturationT } from "../src/assets/if97.js";

const close = (actual, expected, rel = 5e-9, label = "") =>
  assert.ok(Math.abs(actual - expected) <= rel * Math.abs(expected), `${label}: got ${actual}, expected ${expected}`);

const check = (st, exp) => {
  for (const k of Object.keys(exp)) close(st[k], exp[k], 5e-9, k);
};

test("Region 1 (Table 5)", () => {
  check(propsPT(300, 3), { v: 0.100215168e-2, h: 0.115331273e3, u: 0.112324818e3, s: 0.392294792, cp: 0.417301218e1, w: 0.150773921e4 });
  check(propsPT(300, 80), { v: 0.971180894e-3, h: 0.184142828e3, u: 0.106448356e3, s: 0.368563852, cp: 0.401008987e1, w: 0.163469054e4 });
  check(propsPT(500, 3), { v: 0.120241800e-2, h: 0.975542239e3, u: 0.971934985e3, s: 0.258041912e1, cp: 0.465580682e1, w: 0.124071337e4 });
});

test("Region 2 (Table 15)", () => {
  check(propsPT(300, 0.0035), { v: 0.394913866e2, h: 0.254991145e4, u: 0.241169160e4, s: 0.852238967e1, cp: 0.191300162e1, w: 0.427920172e3 });
  check(propsPT(700, 0.0035), { v: 0.923015898e2, h: 0.333568375e4, u: 0.301262819e4, s: 0.101749996e2, cp: 0.208141274e1, w: 0.644289068e3 });
  check(propsPT(700, 30), { v: 0.542946619e-2, h: 0.263149474e4, u: 0.246861076e4, s: 0.517540298e1, cp: 0.103505092e2, w: 0.480386523e3 });
});

test("Region 3 (Table 33)", () => {
  check(region3(500, 650), { p: 0.255837018e2, h: 0.186343019e4, u: 0.181226279e4, s: 0.405427273e1, cp: 0.138935717e2, w: 0.502005554e3 });
  check(region3(200, 650), { p: 0.222930643e2, h: 0.237512401e4, u: 0.226365868e4, s: 0.485438792e1, cp: 0.446579342e2, w: 0.383444594e3 });
  check(region3(500, 750), { p: 0.783095639e2, h: 0.225868845e4, u: 0.210206932e4, s: 0.446971906e1, cp: 0.634165359e1, w: 0.760696041e3 });
});

test("Region 3 density solver round-trips", () => {
  for (const [rho, T] of [[500, 650], [200, 650], [500, 750]]) {
    const p = region3(rho, T).p;
    close(propsPT(T, p).rho, rho, 1e-8, "rho");
  }
});

test("Saturation line (Tables 35, 36)", () => {
  close(psat(300), 0.353658941e-2);
  close(psat(500), 0.263889776e1);
  close(psat(600), 0.123443146e2);
  close(tsat(0.1), 0.372755919e3);
  close(tsat(1), 0.453035632e3);
  close(tsat(10), 0.584149488e3);
});

test("Boundary 2/3", () => {
  close(p23(623.15), 0.165291643e2);
  close(t23(0.165291643e2), 623.15, 1e-8);
});

test("Region 5 (Table 42)", () => {
  check(propsPT(1500, 0.5), { v: 0.138455090e1, h: 0.521976855e4, u: 0.452749310e4, s: 0.965408875e1, cp: 0.261609445e1, w: 0.917068690e3 });
  check(propsPT(1500, 30), { v: 0.230761299e-1, h: 0.516723514e4, u: 0.447495124e4, s: 0.772970133e1, cp: 0.272724317e1, w: 0.928548002e3 });
  check(propsPT(2000, 30), { v: 0.311385219e-1, h: 0.657122604e4, u: 0.563707038e4, s: 0.853640523e1, cp: 0.288569882e1, w: 0.106736948e4 });
});

test("Viscosity (IAPWS 2008, Table 4)", () => {
  close(viscosity(998, 298.15) * 1e6, 889.735100, 1e-8);
  close(viscosity(1, 433.15) * 1e6, 14.538324, 1e-7);
  close(viscosity(1000, 373.15) * 1e6, 307.883622, 1e-8);
  close(viscosity(100, 873.15) * 1e6, 35.802262, 1e-7);
  close(viscosity(600, 873.15) * 1e6, 77.430195, 1e-7);
});

test("Everyday sanity: boiling water at 1 atm", () => {
  close(tsat(0.101325) - 273.15, 99.97, 1e-3);
  const s = saturationT(373.15);
  close(s.vapor.h - s.liquid.h, 2256.5, 1e-3, "latent heat");
});

test("Out of range returns null", () => {
  assert.equal(propsPT(200, 1), null);
  assert.equal(propsPT(300, 150), null);
  assert.equal(propsPT(1500, 60), null);
});
