/*
 * Water & steam properties — IAPWS-IF97 (Industrial Formulation 1997, revised 2007)
 * plus IAPWS 2008 viscosity and IAPWS 2011 thermal conductivity (industrial use).
 *
 * Internal units: T [K], p [MPa], rho [kg/m3], v [m3/kg], h/u [kJ/kg],
 * s/cp/cv [kJ/(kg K)], w [m/s], mu [Pa s], lambda [W/(m K)].
 *
 * Reference documents (free): http://www.iapws.org/relguide/IF97-Rev.html
 *                             http://www.iapws.org/relguide/viscosity.html
 *                             http://www.iapws.org/relguide/ThCond.html
 */

export const R = 0.461526; // kJ/(kg K)
export const TC = 647.096; // K
export const PC = 22.064; // MPa
export const RHOC = 322; // kg/m3
export const T_MIN = 273.15;
export const T_MAX = 2273.15;
export const P_MAX = 100;
export const T_TRIPLE = 273.16;
export const P_TRIPLE = 611.657e-6;

/* ---------- Region 1 ---------- */
const I1 = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 8, 8, 21, 23, 29, 30, 31, 32];
const J1 = [-2, -1, 0, 1, 2, 3, 4, 5, -9, -7, -1, 0, 1, 3, -3, 0, 1, 3, 17, -4, 0, 6, -5, -2, 10, -8, -11, -6, -29, -31, -38, -39, -40, -41];
const N1 = [0.14632971213167, -0.84548187169114, -3.756360367204, 3.3855169168385, -0.95791963387872, 0.15772038513228, -0.016616417199501, 0.00081214629983568, 0.00028319080123804, -0.00060706301565874, -0.018990068218419, -0.032529748770505, -0.021841717175414, -5.283835796993e-05, -0.00047184321073267, -0.00030001780793026, 4.7661393906987e-05, -4.4141845330846e-06, -7.2694996297594e-16, -3.1679644845054e-05, -2.8270797985312e-06, -8.5205128120103e-10, -2.2425281908e-06, -6.5171222895601e-07, -1.4341729937924e-13, -4.0516996860117e-07, -1.2734301741641e-09, -1.7424871230634e-10, -6.8762131295531e-19, 1.4478307828521e-20, 2.6335781662795e-23, -1.1947622640071e-23, 1.8228094581404e-24, -9.3537087292458e-26];

/* ---------- Region 2 ---------- */
const J2O = [0, 1, -5, -4, -3, -2, -1, 2, 3];
const N2O = [-9.6927686500217, 10.086655968018, -0.005608791128302, 0.071452738081455, -0.40710498223928, 1.4240819171444, -4.383951131945, -0.28408632460772, 0.021268463753307];
const I2 = [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 5, 6, 6, 6, 7, 7, 7, 8, 8, 9, 10, 10, 10, 16, 16, 18, 20, 20, 20, 21, 22, 23, 24, 24, 24];
const J2 = [0, 1, 2, 3, 6, 1, 2, 4, 7, 36, 0, 1, 3, 6, 35, 1, 2, 3, 7, 3, 16, 35, 0, 11, 25, 8, 36, 13, 4, 10, 14, 29, 50, 57, 20, 35, 48, 21, 53, 39, 26, 40, 58];
const N2 = [-0.0017731742473213, -0.017834862292358, -0.045996013696365, -0.057581259083432, -0.05032527872793, -3.3032641670203e-05, -0.00018948987516315, -0.0039392777243355, -0.043797295650573, -2.6674547914087e-05, 2.0481737692309e-08, 4.3870667284435e-07, -3.227767723857e-05, -0.0015033924542148, -0.040668253562649, -7.8847309559367e-10, 1.2790717852285e-08, 4.8225372718507e-07, 2.2922076337661e-06, -1.6714766451061e-11, -0.0021171472321355, -23.895741934104, -5.905956432427e-18, -1.2621808899101e-06, -0.038946842435739, 1.1256211360459e-11, -8.2311340897998, 1.9809712802088e-08, 1.0406965210174e-19, -1.0234747095929e-13, -1.0018179379511e-09, -8.0882908646985e-11, 0.10693031879409, -0.33662250574171, 8.9185845355421e-25, 3.0629316876232e-13, -4.2002467698208e-06, -5.9056029685639e-26, 3.7826947613457e-06, -1.2768608934681e-15, 7.3087610595061e-29, 5.5414715350778e-17, -9.436970724121e-07];

/* ---------- Region 3 ---------- */
const N3_LN = 1.0658070028513;
const I3 = [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 6, 6, 6, 7, 8, 9, 9, 10, 10, 11];
const J3 = [0, 1, 2, 7, 10, 12, 23, 2, 6, 15, 17, 0, 2, 6, 7, 22, 26, 0, 2, 4, 16, 26, 0, 2, 4, 26, 1, 3, 26, 0, 2, 26, 2, 26, 2, 26, 0, 1, 26];
const N3 = [-15.732845290239, 20.944396974307, -7.6867707878716, 2.6185947787954, -2.808078114862, 1.2053369696517, -0.0084566812812502, -1.2654315477714, -1.1524407806681, 0.88521043984318, -0.64207765181607, 0.38493460186671, -0.85214708824206, 4.8972281541877, -3.0502617256965, 0.039420536879154, 0.12558408424308, -0.2799932969871, 1.389979956946, -2.018991502357, -0.0082147637173963, -0.47596035734923, 0.0439840744735, -0.44476435428739, 0.90572070719733, 0.70522450087967, 0.10770512626332, -0.32913623258954, -0.50871062041158, -0.022175400873096, 0.094260751665092, 0.16436278447961, -0.013503372241348, -0.014834345352472, 0.00057922953628084, 0.0032308904703711, 8.0964802996215e-05, -0.00016557679795037, -4.4923899061815e-05];

/* ---------- Region 4 (saturation line) ---------- */
const N4 = [0, 0.11670521452767e4, -0.72421316703206e6, -0.17073846940092e2, 0.12020824702470e5, -0.32325550322333e7, 0.14915108613530e2, -0.48232657361591e4, 0.40511340542057e6, -0.23855557567849, 0.65017534844798e3];

/* ---------- Region 5 ---------- */
const J5O = [0, 1, -3, -2, -1, 2];
const N5O = [-13.179983674201, 6.8540841634434, -0.024805148933466, 0.36901534980333, -3.1161318213925, -0.32961626538917];
const I5 = [1, 1, 1, 2, 2, 3];
const J5 = [1, 2, 3, 3, 9, 7];
const N5 = [0.0015736404855259, 0.00090153761673944, -0.0050270077677648, 2.2440037409485e-06, -4.1163275453471e-06, 3.7919454822955e-08];

/* ---------- Boundary between regions 2 and 3 ---------- */
const B23 = [0.34805185628969e3, -0.11671859879975e1, 0.10192970039326e-2, 0.57254459862746e3, 0.13918839778870e2];

/** Saturation pressure [MPa] for 273.15 K <= T <= 647.096 K (IF97 eq. 30). */
export function psat(T) {
  const th = T + N4[9] / (T - N4[10]);
  const A = th * th + N4[1] * th + N4[2];
  const B = N4[3] * th * th + N4[4] * th + N4[5];
  const C = N4[6] * th * th + N4[7] * th + N4[8];
  return Math.pow((2 * C) / (-B + Math.sqrt(B * B - 4 * A * C)), 4);
}

/** Saturation temperature [K] for 611.213 Pa <= p <= 22.064 MPa (IF97 eq. 31). */
export function tsat(p) {
  const b = Math.pow(p, 0.25);
  const E = b * b + N4[3] * b + N4[6];
  const F = N4[1] * b * b + N4[4] * b + N4[7];
  const G = N4[2] * b * b + N4[5] * b + N4[8];
  const D = (2 * G) / (-F - Math.sqrt(F * F - 4 * E * G));
  return (N4[10] + D - Math.sqrt((N4[10] + D) ** 2 - 4 * (N4[9] + N4[10] * D))) / 2;
}

/** Pressure on the region 2/3 boundary [MPa] (IF97 eq. 5). */
export function p23(T) {
  return B23[0] + B23[1] * T + B23[2] * T * T;
}

/** Temperature on the region 2/3 boundary [K] (IF97 eq. 6). */
export function t23(p) {
  return B23[3] + Math.sqrt((p - B23[4]) / B23[2]);
}

function region1(T, p) {
  const pi = p / 16.53;
  const tau = 1386 / T;
  const a = 7.1 - pi;
  const b = tau - 1.222;
  let g = 0, gp = 0, gpp = 0, gt = 0, gtt = 0, gpt = 0;
  for (let k = 0; k < 34; k++) {
    const n = N1[k], i = I1[k], j = J1[k];
    const ai = Math.pow(a, i), bj = Math.pow(b, j);
    g += n * ai * bj;
    gp -= n * i * (ai / a) * bj;
    gpp += n * i * (i - 1) * (ai / (a * a)) * bj;
    gt += n * ai * j * (bj / b);
    gtt += n * ai * j * (j - 1) * (bj / (b * b));
    gpt -= n * i * (ai / a) * j * (bj / b);
  }
  const v = (pi * gp * R * T) / p / 1000;
  const cp = -R * tau * tau * gtt;
  const d = gp - tau * gpt;
  return {
    region: 1,
    v,
    rho: 1 / v,
    h: R * T * tau * gt,
    u: R * T * (tau * gt - pi * gp),
    s: R * (tau * gt - g),
    cp,
    cv: R * (-tau * tau * gtt + (d * d) / gpp),
    w: Math.sqrt((1000 * R * T * gp * gp) / ((d * d) / (tau * tau * gtt) - gpp)),
    drhodp: (-(R * T * gpp) / (16.53 * 16.53) / 1000) / (v * v),
  };
}

function gasRegion(T, p, tauStar, tauShift, JO, NO, I, J, N, region) {
  const pi = p;
  const tau = tauStar / T;
  let go = Math.log(pi), got = 0, gott = 0;
  for (let k = 0; k < JO.length; k++) {
    const n = NO[k], j = JO[k];
    const tj = Math.pow(tau, j);
    go += n * tj;
    got += n * j * (tj / tau);
    gott += n * j * (j - 1) * (tj / (tau * tau));
  }
  const b = tau - tauShift;
  let gr = 0, grp = 0, grpp = 0, grt = 0, grtt = 0, grpt = 0;
  for (let k = 0; k < N.length; k++) {
    const n = N[k], i = I[k], j = J[k];
    const pii = Math.pow(pi, i), bj = Math.pow(b, j);
    gr += n * pii * bj;
    grp += n * i * (pii / pi) * bj;
    grpp += n * i * (i - 1) * (pii / (pi * pi)) * bj;
    grt += n * pii * j * (bj / b);
    grtt += n * pii * j * (j - 1) * (bj / (b * b));
    grpt += n * i * (pii / pi) * j * (bj / b);
  }
  const v = (pi * (1 / pi + grp) * R * T) / p / 1000;
  const a = 1 + pi * grp - tau * pi * grpt;
  const c = 1 - pi * pi * grpp;
  const cp = -R * tau * tau * (gott + grtt);
  return {
    region,
    v,
    rho: 1 / v,
    h: R * T * tau * (got + grt),
    u: R * T * (tau * (got + grt) - (1 + pi * grp)),
    s: R * (tau * (got + grt) - (go + gr)),
    cp,
    cv: cp - (R * a * a) / c,
    w: Math.sqrt(
      (1000 * R * T * (1 + 2 * pi * grp + pi * pi * grp * grp)) /
        (c + (a * a) / (tau * tau * (gott + grtt)))
    ),
    drhodp: (-(R * T * (-1 / (pi * pi) + grpp)) / 1000) / (v * v),
  };
}

const region2 = (T, p) => gasRegion(T, p, 540, 0.5, J2O, N2O, I2, J2, N2, 2);
const region5 = (T, p) => gasRegion(T, p, 1000, 0, J5O, N5O, I5, J5, N5, 5);

/** Region 3 as a function of density and temperature. Returns p as well. */
export function region3(rho, T) {
  const d = rho / RHOC;
  const tau = TC / T;
  let f = N3_LN * Math.log(d), fd = N3_LN / d, fdd = -N3_LN / (d * d), ft = 0, ftt = 0, fdt = 0;
  for (let k = 0; k < 39; k++) {
    const n = N3[k], i = I3[k], j = J3[k];
    const di = Math.pow(d, i), tj = Math.pow(tau, j);
    f += n * di * tj;
    fd += n * i * (di / d) * tj;
    fdd += n * i * (i - 1) * (di / (d * d)) * tj;
    ft += n * di * j * (tj / tau);
    ftt += n * di * j * (j - 1) * (tj / (tau * tau));
    fdt += n * i * (di / d) * j * (tj / tau);
  }
  const a = d * fd - d * tau * fdt;
  const b = 2 * d * fd + d * d * fdd;
  const cv = -R * tau * tau * ftt;
  return {
    region: 3,
    p: (rho * R * T * d * fd) / 1000,
    v: 1 / rho,
    rho,
    h: R * T * (tau * ft + d * fd),
    u: R * T * tau * ft,
    s: R * (tau * ft - f),
    cv,
    cp: R * (-tau * tau * ftt + (a * a) / b),
    w: Math.sqrt(1000 * R * T * (b - (a * a) / (tau * tau * ftt))),
    drhodp: 1000 / (R * T * b),
  };
}

/**
 * Density in region 3 for given p, T. Scans from the dense side (liquid-like)
 * or from the dilute side (vapour-like) so that the first crossing is always
 * on the stable branch, then refines by bisection.
 */
function rho3(T, p, fromDense) {
  const step = 5;
  const pOf = (rho) => region3(rho, T).p;
  let lo, hi;
  if (fromDense) {
    hi = 850;
    while (hi > 40 && pOf(hi - step) > p) hi -= step;
    lo = hi - step;
  } else {
    lo = 40;
    while (lo < 850 && pOf(lo + step) < p) lo += step;
    hi = lo + step;
  }
  for (let k = 0; k < 60; k++) {
    const mid = 0.5 * (lo + hi);
    if (pOf(mid) > p) hi = mid;
    else lo = mid;
  }
  return 0.5 * (lo + hi);
}

/** Dynamic viscosity [Pa s], IAPWS 2008 (industrial use: no critical enhancement). */
export function viscosity(rho, T) {
  const Tr = T / TC;
  const Dr = rho / RHOC;
  const H = [1.67752, 2.20462, 0.6366564, -0.241605];
  let s0 = 0;
  for (let i = 0; i < 4; i++) s0 += H[i] / Math.pow(Tr, i);
  const mu0 = (100 * Math.sqrt(Tr)) / s0;
  const li = [0, 1, 2, 3, 0, 1, 2, 3, 5, 0, 1, 2, 3, 4, 0, 1, 0, 3, 4, 3, 5];
  const lj = [0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 4, 4, 5, 6, 6];
  const Hij = [0.520094, 0.850895e-1, -0.108374e1, -0.289555, 0.222531, 0.999115, 0.188797e1, 0.126613e1, 0.120573, -0.281378, -0.906851, -0.772479, -0.489837, -0.25704, 0.161913, 0.257399, -0.325372e-1, 0.698452e-1, 0.872102e-2, -0.435673e-2, -0.593264e-3];
  let s1 = 0;
  for (let k = 0; k < 21; k++) s1 += Math.pow(1 / Tr - 1, li[k]) * Hij[k] * Math.pow(Dr - 1, lj[k]);
  return mu0 * Math.exp(Dr * s1) * 1e-6;
}

/** Thermal conductivity [W/(m K)], IAPWS 2011 with the industrial critical enhancement. */
export function conductivity(rho, T, cp, cv, mu, drhodp) {
  const d = rho / RHOC;
  const Tr = T / TC;
  const no = [2.443221e-3, 1.323095e-2, 6.770357e-3, -3.454586e-3, 4.096266e-4];
  let s0 = 0;
  for (let i = 0; i < 5; i++) s0 += no[i] / Math.pow(Tr, i);
  const k0 = Math.sqrt(Tr) / s0;
  const nij = [
    [1.60397357, -0.646013523, 0.111443906, 0.102997357, -0.0504123634, 0.00609859258],
    [2.33771842, -2.78843778, 1.53616167, -0.463045512, 0.0832827019, -0.00719201245],
    [2.19650529, -4.54580785, 3.55777244, -1.40944978, 0.275418278, -0.0205938816],
    [-1.21051378, 1.60812989, -0.621178141, 0.0716373224, 0, 0],
    [-2.720337, 4.57586331, -3.18369245, 1.1168348, -0.19268305, 0.012913842],
  ];
  let s1 = 0;
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 6; j++) s1 += Math.pow(1 / Tr - 1, i) * nij[i][j] * Math.pow(d - 1, j);
  const k1 = Math.exp(d * s1);

  let k2 = 0;
  if (cp > 0 && cv > 0 && isFinite(cp)) {
    let ai;
    if (d <= 0.310559006) ai = [6.53786807199516, -5.61149954923348, 3.39624167361325, -2.27492629730878, 10.2631854662709, 1.97815050331519];
    else if (d <= 0.776397516) ai = [6.52717759281799, -6.30816983387575, 8.08379285492595, -9.82240510197603, 12.1358413791395, -5.54349664571295];
    else if (d <= 1.242236025) ai = [5.35500529896124, -3.96415689925446, 8.91990208918795, -12.033872950579, 9.19494865194302, -2.16866274479712];
    else if (d <= 1.863354037) ai = [1.55225959906681, 0.464621290821181, 8.93237374861479, -11.0321960061126, 6.1678099993336, -0.965458722086812];
    else ai = [1.11999926419994, 0.595748562571649, 9.8895256507892, -10.325505114704, 4.66861294457414, -0.503243546373828];
    let sa = 0;
    for (let i = 0; i < 6; i++) sa += ai[i] * Math.pow(d, i);
    const zetaRef = 1 / sa;
    const zeta = (PC / RHOC) * drhodp;
    let dX = d * (zeta - (zetaRef * 1.5) / Tr);
    if (dX < 0) dX = 0;
    const X = 0.13 * Math.pow(dX / 0.06, 0.63 / 1.239);
    const y = X / 0.4;
    if (y >= 1.2e-7) {
      const k = cp / cv;
      const Z = (2 / Math.PI / y) * ((1 - 1 / k) * Math.atan(y) + y / k - (1 - Math.exp(-1 / (1 / y + (y * y) / 3 / (d * d)))));
      k2 = (177.8514 * d * (cp / 0.46151805) * Tr * Z) / (mu * 1e6);
    }
  }
  return 1e-3 * (k0 * k1 + k2);
}

function withTransport(st, T, p) {
  st.T = T;
  st.p = p;
  st.mu = viscosity(st.rho, T);
  st.nu = st.mu / st.rho;
  st.lambda = conductivity(st.rho, T, st.cp, st.cv, st.mu, st.drhodp);
  st.prandtl = (st.cp * 1000 * st.mu) / st.lambda;
  st.z = (p * 1000 * st.v) / (R * T);
  return st;
}

/** IF97 region number for (T [K], p [MPa]); 0 when outside the validity range. */
export function regionOf(T, p) {
  if (!(T >= T_MIN && T <= T_MAX && p > 0 && p <= P_MAX)) return 0;
  if (T > 1073.15) return p <= 50 ? 5 : 0;
  if (T <= 623.15) return p >= psat(T) ? 1 : 2;
  if (T <= 863.15) return p > p23(T) ? 3 : 2;
  return 2;
}

/** Phase label key: "liquid" | "vapor" | "supercritical". */
export function phaseOf(T, p) {
  if (T >= TC) return p >= PC ? "supercritical" : "vapor";
  return p >= psat(T) ? "liquid" : "vapor";
}

/**
 * Single-phase properties at temperature T [K] and pressure p [MPa].
 * Returns null when (T, p) is outside the IAPWS-IF97 range of validity.
 */
export function propsPT(T, p) {
  const reg = regionOf(T, p);
  if (!reg) return null;
  let st;
  if (reg === 1) st = region1(T, p);
  else if (reg === 2) st = region2(T, p);
  else if (reg === 5) st = region5(T, p);
  else {
    const dense = T < TC ? p >= psat(T) : true;
    st = region3(rho3(T, p, dense), T);
  }
  st.phase = phaseOf(T, p);
  st.tsat = p <= PC && p >= psat(T_MIN) ? tsat(p) : null;
  st.psat = T <= TC ? psat(T) : null;
  return withTransport(st, T, p);
}

/** Saturated liquid and saturated vapour states at temperature T [K]. */
export function saturationT(T) {
  if (!(T >= T_MIN && T <= TC)) return null;
  const p = psat(T);
  let liq, vap;
  if (T <= 623.15) {
    liq = region1(T, p);
    vap = region2(T, p);
  } else {
    liq = region3(rho3(T, p, true), T);
    vap = region3(rho3(T, p, false), T);
  }
  liq.phase = "liquid";
  vap.phase = "vapor";
  return { T, p, liquid: withTransport(liq, T, p), vapor: withTransport(vap, T, p) };
}

/** Saturated liquid and saturated vapour states at pressure p [MPa]. */
export function saturationP(p) {
  if (!(p >= psat(T_MIN) && p <= PC)) return null;
  return saturationT(tsat(p));
}
