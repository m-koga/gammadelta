// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Robust stability =================
   The small-gain theorem: the loop of a stable M and any stable Δ with ‖Δ‖∞ ≤ 1 is stable when ‖M‖∞ < 1. For a
   multiplicative uncertainty G_p = G(1 + W_I Δ) and a controller K that stabilizes G, M = −W_I T, so every plant of
   the set is stabilized when ‖W_I T‖∞ < 1; for an additive one G_p = G + W_A Δ, M = −W_A KS, and with W_A = W_I G
   this is the same number. At each frequency the condition says that the disc of radius |W_I L| around L(jω) does
   not contain −1: |W_I L| < |1 + L|. 1/‖W_I T‖∞ is the factor by which the uncertainty may grow.
   The set of plants itself is checked plant by plant (a dead time by its Padé approximation of order 2).
   An interval polynomial is checked by Kharitonov's four polynomials and by its value sets (039). */
import { eig } from './030-matrix.ts';
import { freq, loopFunctions, series, ss, tf, type SS } from './034-ss.ts';
import { hinfnorm, isStable } from './035-norms.ts';
import { kharitonovTest, valueSet } from './039-kharitonov.ts';
import { setPoints, weightIGain, type Range, type WeightI } from './087-uncertainty.ts';

/** W_I(s) = (τ s + r₀)/((τ/r_∞) s + 1) = r_∞ + (r₀ − r_∞)(r_∞/τ)/(s + r_∞/τ) as a state-space system */
export function weightISS(w: WeightI): SS {
  const a = w.rinf / w.tau;
  return ss([[-a]], [[1]], [[(w.r0 - w.rinf) * a]], [[w.rinf]]);
}

/** The Padé approximation of order 2 of e^{−θs}: (1 − θs/2 + θ²s²/12)/(1 + θs/2 + θ²s²/12) */
export const pade2 = (theta: number): SS =>
  tf([(theta * theta) / 12, -theta / 2, 1], [(theta * theta) / 12, theta / 2, 1]);

export interface RobustResult {
  /** |W_I T| (= |W_A KS| with W_A = W_I G), |T| and 1/|W_I| on the frequencies */
  mag: number[];
  T: number[];
  invW: number[];
  /** ‖W_I T‖∞ and its frequency (Infinity when the nominal loop is unstable) */
  peak: number;
  peakFreq: number;
  /** whether the small-gain condition holds (a stable nominal loop and ‖W_I T‖∞ < 1), and 1/‖W_I T‖∞ */
  robust: boolean;
  margin: number;
  /** the plants of the set checked one by one: how many have a stable loop with K, of how many */
  setStable: number;
  setCount: number;
  /** discs of uncertainty for the Nyquist plot: the centre L(jω), the radius |W_I(jω) L(jω)|, and whether the disc
   *  contains −1 */
  discs: { w: number; re: number; im: number; r: number; hit: boolean }[];
}

/** Robust stability of the loop of G and K for the weight W_I, on the frequencies w (single input and output) */
export function robustStability(
  G: SS,
  K: SS,
  wI: WeightI,
  w: number[],
  plantOf: (factors: Record<string, number>) => SS,
  ranges: Range[],
  n: number,
  delay: number,
): RobustResult {
  const { T } = loopFunctions(G, K),
    L = series(K, G),
    stable = isStable(T),
    abs = (H: SS, x: number) => {
      const F = freq(H, x);
      return Math.hypot(F.re[0][0], F.im[0][0]);
    },
    Tm = w.map(x => abs(T, x)),
    invW = w.map(x => 1 / weightIGain(wI, x)),
    mag = Tm.map((t, i) => t / invW[i]),
    hn = stable ? hinfnorm(series(T, weightISS(wI))) : { norm: Infinity, freq: NaN };
  // the plants of the set, each with the controller K
  const pts = setPoints(ranges, n, delay);
  let ok = 0;
  for (const p of pts) {
    let Gk = Object.keys(p.factors).length ? plantOf(p.factors) : G;
    if (p.theta > 0) Gk = series(pade2(p.theta), Gk);
    if (isStable(loopFunctions(Gk, K).T)) ok++;
  }
  // 40 discs, evenly in log ω over the range of the grid
  const discs = Array.from({ length: 40 }, (_, i) => {
    const x = w[0] * (w[w.length - 1] / w[0]) ** (i / 39),
      F = freq(L, x),
      re = F.re[0][0],
      im = F.im[0][0],
      r = weightIGain(wI, x) * Math.hypot(re, im);
    return { w: x, re, im, r, hit: Math.hypot(re + 1, im) < r };
  });
  return {
    mag,
    T: Tm,
    invW,
    peak: hn.norm,
    peakFreq: hn.freq,
    robust: stable && hn.norm < 1,
    margin: 1 / hn.norm,
    setStable: ok,
    setCount: pts.length,
    discs,
  };
}

export interface IntervalResult {
  /** Kharitonov's four polynomials (coefficients from a₀ upwards), whether each is stable, and the verdict */
  polys: number[][];
  stable: boolean[];
  robust: boolean;
  /** the value sets p(jω) (rectangles) at 31 frequencies from 0 to ω_max */
  sets: { w: number; re: [number, number]; im: [number, number] }[];
  /** whether some value set on a fine grid from 0 to ω_max contains the origin (the box of two neighbouring sets) */
  zeroIn: boolean;
  /** the roots of the four polynomials */
  roots: { re: number; im: number }[][];
}

/** The roots of a polynomial (coefficients from a₀ upwards), as the eigenvalues of its companion matrix */
export function roots(a: number[]): { re: number; im: number }[] {
  const n = a.length - 1;
  if (n < 1) return [];
  const C = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === 0 ? -a[n - 1 - j] / a[n] : i === j + 1 ? 1 : 0)),
  );
  return eig(C);
}

/** The test of an interval polynomial with the bounds lo, hi of its coefficients (from a₀ upwards) */
export function intervalPolynomial(lo: number[], hi: number[], wmax: number): IntervalResult {
  const t = kharitonovTest(lo, hi),
    sets = Array.from({ length: 31 }, (_, i) => {
      const x = (wmax * i) / 30;
      return { w: x, ...valueSet(lo, hi, x) };
    }),
    fine = Array.from({ length: 4001 }, (_, i) => valueSet(lo, hi, (wmax * i) / 4000)),
    // the box of two neighbouring value sets, so that a thin set that crosses the origin between two grid points
    // is not missed
    zeroIn = fine.some((v, i) => {
      const u = fine[Math.min(i + 1, fine.length - 1)];
      return (
        Math.min(v.re[0], u.re[0]) <= 0 &&
        Math.max(v.re[1], u.re[1]) >= 0 &&
        Math.min(v.im[0], u.im[0]) <= 0 &&
        Math.max(v.im[1], u.im[1]) >= 0
      );
    });
  return { ...t, sets, zeroIn, roots: t.polys.map(roots) };
}
