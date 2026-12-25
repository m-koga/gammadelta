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
import { cmat, cmul, csolve } from './031-complex.ts';
import { freq, loopFunctions, series, type SS } from './034-ss.ts';
import { hinfnorm, isStable } from './035-norms.ts';
import { roots } from './088-robust.ts';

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

/** Robust performance and the limits of the loop of G and K for the weights W_S and W, on the frequencies w */
export function performance(G: SS, K: SS, WS: SS, W: SS, w: number[]): PerformanceResult {
  const { S, T } = loopFunctions(G, K),
    L = series(K, G),
    stable = isStable(T),
    abs = (H: SS, x: number) => {
      const F = freq(H, x);
      return Math.hypot(F.re[0][0], F.im[0][0]);
    },
    ws = w.map(x => abs(WS, x) * abs(S, x)),
    wt = w.map(x => abs(W, x) * abs(T, x)),
    norm = (H: SS) => (stable ? hinfnorm(H) : { norm: Infinity, freq: NaN }),
    np = norm(series(S, WS)),
    rs = norm(series(T, W)),
    sumAt = (x: number) => abs(WS, x) * abs(S, x) + abs(W, x) * abs(T, x);
  // the peak of the sum: on a grid of 2000 points, then refined by golden section between the neighbours
  let rp = Infinity,
    rpFreq = NaN;
  if (stable) {
    const g = Array.from({ length: 2000 }, (_, i) => w[0] * (w[w.length - 1] / w[0]) ** (i / 1999)),
      v = g.map(sumAt);
    const k = v.indexOf(Math.max(...v));
    let a = Math.log(g[Math.max(0, k - 1)]),
      b = Math.log(g[Math.min(g.length - 1, k + 1)]);
    const phi = (Math.sqrt(5) - 1) / 2;
    for (let it = 0; it < 60; it++) {
      const c = b - phi * (b - a),
        d = a + phi * (b - a);
      if (sumAt(Math.exp(c)) > sumAt(Math.exp(d))) b = d;
      else a = c;
    }
    rpFreq = Math.exp((a + b) / 2);
    rp = Math.max(v[k], sumAt(rpFreq));
  }
  // the sensitivity integral on a grid from 10⁻³ ω_min to 10³ ω_max (trapezoids in ω)
  const lo = w[0] * 1e-3,
    hi = w[w.length - 1] * 1e3,
    big = Array.from({ length: 20001 }, (_, i) => lo * (hi / lo) ** (i / 20000)),
    ln = big.map(x => Math.log(abs(S, x)));
  let value = ln[0] * big[0];
  for (let i = 1; i < big.length; i++) value += ((ln[i] + ln[i - 1]) / 2) * (big[i] - big[i - 1]);
  const polesL = L.n ? eig(L.A) : [],
    unstableL = polesL.filter(z => z.re > 0).reduce((acc, z) => acc + z.re, 0),
    proper = L.D[0][0] === 0,
    // lim s L(s) = C B for D = 0
    cb = L.n ? mul(L.C, L.B)[0][0] : 0,
    formula = proper && stable ? Math.PI * unstableL - (Math.PI / 2) * cb : null;
  // ln|S| on a linear grid up to the frequency where |ln|S|| stays below 1 % of its largest value
  const lnMax = Math.max(...ln.map(Math.abs)),
    last = ln.reduce((m, v, i) => (Math.abs(v) > 0.01 * lnMax ? i : m), 0),
    top = Math.min(hi, big[last] * 1.5),
    lw = Array.from({ length: 600 }, (_, i) => (top * i) / 599),
    lnS = lw.map(x => Math.log(abs(S, x)));
  const rz = zerosSISO(G).filter(z => z.re > 1e-9),
    rpG = (G.n ? eig(G.A) : []).filter(z => z.re > 1e-9),
    mag = (H: SS, s: Complex) => {
      const v = evalAt(H, s);
      return Math.hypot(v.re, v.im);
    };
  return {
    WS: ws,
    WT: wt,
    sum: ws.map((x, i) => x + wt[i]),
    np: np.norm,
    npFreq: np.freq,
    rs: rs.norm,
    rsFreq: rs.freq,
    rp,
    rpFreq,
    integral: { value: stable ? value : NaN, formula, w: lw, lnS },
    rhpZeros: rz,
    rhpPoles: rpG,
    boundS: rz.length ? Math.max(...rz.map(z => mag(WS, z))) : null,
    boundT: rpG.length ? Math.max(...rpG.map(p => mag(W, p))) : null,
  };
}
