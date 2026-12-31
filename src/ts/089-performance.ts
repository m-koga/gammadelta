// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Robust performance and the limits of performance =================
   For one input and output, with a performance weight W_S on S and a weight W on T (the weight W_I of the
   uncertainty, or W_T): nominal performance ‖W_S S‖∞ < 1, robust stability ‖W T‖∞ < 1, and robust performance
   (‖W_S S_p‖∞ < 1 for every plant G(1 + W Δ) of the set) exactly when ‖ |W_S S| + |W T| ‖∞ < 1.
   Limits: Bode's sensitivity integral ∫₀^∞ ln|S(jω)| dω = π Σ Re pᵢ − (π/2) lim_{s→∞} s L(s) over the unstable poles
   pᵢ of L (for a strictly proper L and a stable closed loop); an unstable zero z of G makes S(z) = 1, so
   ‖W_S S‖∞ ≥ |W_S(z)|, and an unstable pole p makes T(p) = 1, so ‖W T‖∞ ≥ |W(p)|. */
import { eig, eye, mul, scale, sub, type Complex } from './030-matrix.ts';
import { cmat, cmul, csolve, freqFn } from './031-complex.ts';
import { loopFunctions, series, type SS } from './034-ss.ts';
import { hinfnorm, isStable, gainFn } from './035-norms.ts';
import { roots } from './039-kharitonov.ts';

/** G(s) at a complex point s = σ + jω (single input and output) */
export function evalAt(G: SS, s: Complex): Complex {
  if (!G.n) return { re: G.D[0][0], im: 0 };
  const X = csolve({ re: sub(scale(eye(G.n), s.re), G.A), im: scale(eye(G.n), s.im) }, cmat(G.B)),
    Y = cmul(cmat(G.C), X);
  return { re: Y.re[0][0] + G.D[0][0], im: Y.im[0][0] };
}

/** The coefficients (from the constant upwards) of the monic polynomial with the given roots */
export function polyFromRoots(r: Complex[]): number[] {
  let re = [1],
    im = [0];
  for (const z of r) {
    // (s − z) times the polynomial
    const nr = new Array<number>(re.length + 1).fill(0),
      ni = new Array<number>(re.length + 1).fill(0);
    re.forEach((a, k) => {
      nr[k + 1] += a;
      ni[k + 1] += im[k];
      nr[k] -= z.re * a - z.im * im[k];
      ni[k] -= z.re * im[k] + z.im * a;
    });
    re = nr;
    im = ni;
  }
  return re;
}

/** The zeros of a single-input single-output system: the roots of its numerator
 *  n(s) = D det(sI − A) + C adj(sI − A) B = D det(sI − A) + det(sI − A + BC) − det(sI − A) */
export function zerosSISO(G: SS): Complex[] {
  if (!G.n) return [];
  const d = polyFromRoots(eig(G.A)),
    e = polyFromRoots(eig(sub(G.A, mul(G.B, G.C)))),
    D = G.D[0][0],
    n = d.map((x, k) => D * x + e[k] - x);
  // the leading coefficients that are zero up to rounding are dropped
  const big = Math.max(...n.map(Math.abs));
  let m = n.length;
  while (m > 1 && Math.abs(n[m - 1]) <= 1e-9 * big) m--;
  return roots(n.slice(0, m));
}

export interface PerformanceResult {
  /** |W_S S|, |W T| and their sum on the frequencies */
  WS: number[];
  WT: number[];
  sum: number[];
  /** ‖W_S S‖∞, ‖W T‖∞ and ‖ |W_S S| + |W T| ‖∞ with their frequencies (Infinity when the loop is unstable) */
  np: number;
  npFreq: number;
  rs: number;
  rsFreq: number;
  rp: number;
  rpFreq: number;
  /** Bode's sensitivity integral: its value computed on a wide grid, the value of the formula (null when L is not
   *  strictly proper), and ln|S| on a linear grid for the plot */
  integral: { value: number; formula: number | null; w: number[]; lnS: number[] };
  /** the unstable zeros and poles of G, and the lower bounds max |W_S(z)| and max |W(p)| (null without them) */
  rhpZeros: Complex[];
  rhpPoles: Complex[];
  boundS: number | null;
  boundT: number | null;
}

// the peak of f over [w₀, w_end]: on a grid of 2000 points, then refined by golden section between the neighbours
function peakOf(f: (x: number) => number, w: number[]): { value: number; freq: number } {
  const g = Array.from({ length: 2000 }, (_, i) => w[0] * (w[w.length - 1] / w[0]) ** (i / 1999)),
    v = g.map(f),
    k = v.indexOf(Math.max(...v)),
    phi = (Math.sqrt(5) - 1) / 2;
  let a = Math.log(g[Math.max(0, k - 1)]),
    b = Math.log(g[Math.min(g.length - 1, k + 1)]);
  for (let it = 0; it < 60; it++) {
    const c = b - phi * (b - a),
      d = a + phi * (b - a);
    if (f(Math.exp(c)) > f(Math.exp(d))) b = d;
    else a = c;
  }
  const freq = Math.exp((a + b) / 2);
  return { value: Math.max(v[k], f(freq)), freq };
}

// Bode's sensitivity integral of the loop L from 10⁻³ ω_min to 10⁶ ω_max (sensitivityIntegral), with the value of the
// formula and ln|S| on a linear grid for the plot (|S| from its gain function gS)
function integralOf(L: SS, gS: (x: number) => number, stable: boolean, w: number[]): PerformanceResult['integral'] {
  // ln|S| = −½ ln(1 + 2 Re L + |L|²) computed from L so that it keeps its accuracy where |S| is close to 1
  const fL = freqFn(L.A, L.B, L.C, L.D),
    lnS1 = (x: number) => {
      const F = fL(x),
        re = F.re[0][0],
        im = F.im[0][0];
      return -0.5 * Math.log1p(2 * re + re * re + im * im);
    },
    hi = w[w.length - 1] * 1e6,
    { value, samples } = sensitivityIntegral(lnS1, w[0] * 1e-3, hi),
    big = samples.map(q => q[0]),
    ln = samples.map(q => q[1]);
  const unstableL = (L.n ? eig(L.A) : []).filter(z => z.re > 0).reduce((acc, z) => acc + z.re, 0),
    proper = L.D[0][0] === 0,
    // lim s L(s) = C B for D = 0
    cb = L.n ? mul(L.C, L.B)[0][0] : 0,
    formula = proper && stable ? Math.PI * unstableL - (Math.PI / 2) * cb : null;
  // ln|S| on a linear grid up to the frequency where |ln|S|| stays below 1 % of its largest value
  const lnMax = Math.max(...ln.map(Math.abs)),
    last = ln.reduce((m, v, i) => (Math.abs(v) > 0.01 * lnMax ? i : m), 0),
    top = Math.min(hi, big[last] * 1.5),
    lw = Array.from({ length: 600 }, (_, i) => (top * i) / 599);
  return { value: stable ? value : NaN, formula, w: lw, lnS: lw.map(x => Math.log(gS(x))) };
}

// the unstable zeros and poles of G, and the lower bounds max |W_S(z)| and max |W(p)| (null without them)
function rhpBounds(G: SS, WS: SS, W: SS) {
  const rz = zerosSISO(G).filter(z => z.re > 1e-9),
    rpG = (G.n ? eig(G.A) : []).filter(z => z.re > 1e-9),
    mag = (H: SS, s: Complex) => {
      const v = evalAt(H, s);
      return Math.hypot(v.re, v.im);
    };
  return {
    rhpZeros: rz,
    rhpPoles: rpG,
    boundS: rz.length ? Math.max(...rz.map(z => mag(WS, z))) : null,
    boundT: rpG.length ? Math.max(...rpG.map(p => mag(W, p))) : null,
  };
}

/** Robust performance and the limits of the loop of G and K for the weights W_S and W, on the frequencies w */
export function robustPerformance(G: SS, K: SS, WS: SS, W: SS, w: number[]): PerformanceResult {
  const { S, T } = loopFunctions(G, K),
    stable = isStable(T),
    [gWS, gS, gW, gT] = [WS, S, W, T].map(gainFn),
    ws = w.map(x => gWS(x) * gS(x)),
    wt = w.map(x => gW(x) * gT(x)),
    norm = (H: SS) => (stable ? hinfnorm(H) : { norm: Infinity, freq: NaN }),
    np = norm(series(S, WS)),
    rs = norm(series(T, W)),
    rp = stable ? peakOf(x => gWS(x) * gS(x) + gW(x) * gT(x), w) : { value: Infinity, freq: NaN };
  return {
    WS: ws,
    WT: wt,
    sum: ws.map((x, i) => x + wt[i]),
    np: np.norm,
    npFreq: np.freq,
    rs: rs.norm,
    rsFreq: rs.freq,
    rp: rp.value,
    rpFreq: rp.freq,
    integral: integralOf(series(K, G), gS, stable, w),
    ...rhpBounds(G, WS, W),
  };
}

/** ∫ ln|S(jω)| dω from 0 to ∞ for ln|S(jω)| = lnS(ω): adaptive Simpson's rule in u = ln ω on [ln lo, ln hi]
 *  (each panel halved until its two halves agree with the whole to 10⁻⁷ of the integral of |ln|S|| ω du, so that a
 *  sharp resonance is followed), with the parts below lo and above hi from the way ln|S| behaves there.
 *  Returns the value and the samples (ω, ln|S|) in the order of ω. */
function sensitivityIntegral(lnS: (w: number) => number, lo: number, hi: number) {
  const pts = new Map<number, number>(),
    f = (u: number) => {
      let v = pts.get(u);
      if (v === undefined) pts.set(u, (v = lnS(Math.exp(u))));
      return v * Math.exp(u);
    },
    a = Math.log(lo),
    b = Math.log(hi),
    n = 128,
    h = (b - a) / n;
  // a first pass on n panels gives the scale of the tolerance
  let scale = 0;
  for (let i = 0; i <= 2 * n; i++) scale += Math.abs(f(a + (i * h) / 2)) * (h / 2);
  const tol = 1e-7 * (scale || 1);
  const simpson = (x: number, y: number, fx: number, fm: number, fy: number) => ((y - x) / 6) * (fx + 4 * fm + fy);
  const adapt = (
    x: number,
    y: number,
    fx: number,
    fm: number,
    fy: number,
    whole: number,
    eps: number,
    depth: number,
  ): number => {
    const m = (x + y) / 2,
      fl = f((x + m) / 2),
      fr = f((m + y) / 2),
      left = simpson(x, m, fx, fl, fm),
      right = simpson(m, y, fm, fr, fy),
      d = left + right - whole;
    if (depth >= 24 || Math.abs(d) <= 15 * eps) return left + right + d / 15;
    return adapt(x, m, fx, fl, fm, left, eps / 2, depth + 1) + adapt(m, y, fm, fr, fy, right, eps / 2, depth + 1);
  };
  let value = 0;
  for (let i = 0; i < n; i++) {
    const x = a + i * h,
      y = x + h,
      fx = f(x),
      fm = f(x + h / 2),
      fy = f(y);
    value += adapt(x, y, fx, fm, fy, simpson(x, y, fx, fm, fy), tol / n, 0);
  }
  // below lo, ln|S| ≈ α + β ln ω (β = 0, or the number of integrators of L): ∫₀^lo = lo (ln|S(j lo)| − β); above hi,
  // ln|S| ≈ c ω⁻ᵏ (k = 2 for a loop of relative degree 1 or more): ∫_hi^∞ = hi ln|S(j hi)| / (k − 1); β and k from the
  // slopes over the last factor 2, rounded to the integers they are for a rational S
  const lnAt = (u: number) => f(u) / Math.exp(u),
    beta = Math.min(4, Math.max(0, Math.round((lnAt(a + Math.LN2) - lnAt(a)) / Math.LN2))),
    lb = lnAt(b),
    lb2 = lnAt(b - Math.LN2),
    kr = lb !== 0 && lb2 / lb > 0 ? Math.log(lb2 / lb) / Math.LN2 : 2,
    k = Number.isFinite(kr) ? Math.max(2, Math.round(kr)) : 2;
  value += lo * (lnAt(a) - beta) + (hi * lb) / (k - 1);
  const samples = [...pts.entries()].sort((p, q) => p[0] - q[0]).map(([u, v]) => [Math.exp(u), v] as const);
  return { value, samples };
}
