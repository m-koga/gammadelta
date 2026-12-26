// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Robust stability =================
   The small-gain theorem: the loop of a stable M and any stable Δ with ‖Δ‖∞ ≤ 1 is stable when ‖M‖∞ < 1. For a
   multiplicative uncertainty G_p = G(1 + W_I Δ) and a controller K that stabilizes G, M = −W_I T, so every plant of
   the set is stabilized when ‖W_I T‖∞ < 1; for an additive one G_p = G + W_A Δ, M = −W_A KS, and with W_A = W_I G
   this is the same number. At each frequency the condition says that the disc of radius |W_I L| around L(jω) does
   not contain −1: |W_I L| < |1 + L|. 1/‖W_I T‖∞ is the factor by which the uncertainty may grow.
   The set of plants itself is checked plant by plant (a dead time by its Padé approximation of order 2).
   An interval polynomial is checked by Kharitonov's four polynomials and by its value sets (039).
   The plants of the set (setPlants), the plant with gain errors at its input or output (and the corners of the box of
   errors), and the loops of the plant with a parameter varied by factors, with the same controller and signals. */
import { eig } from './030-matrix.ts';
import { freq, gain as staticGain, loopFunctions, series, ss, tf, type SS } from './034-ss.ts';
import { hinfnorm, isStable } from './035-norms.ts';
import { kharitonovTest, valueSet } from './039-kharitonov.ts';
import { plantSys } from './051-entered-plant.ts';
import type { State } from './060-state.ts';
import type { Signals } from './056-signal-kinds.ts';
import { loopResponse } from './072-signals.ts';
import { setPoints, weightIGain, type Range, type WeightI } from './087-uncertainty.ts';

/** W_I(s) = (τ s + r₀)/((τ/r_∞) s + 1) = r_∞ + (r₀ − r_∞)(r_∞/τ)/(s + r_∞/τ) as a state-space system */
export function weightISS(w: WeightI): SS {
  const a = w.rinf / w.tau;
  return ss([[-a]], [[1]], [[(w.r0 - w.rinf) * a]], [[w.rinf]]);
}

/** The Padé approximation of order 2 of e^{−θs}: (1 − θs/2 + θ²s²/12)/(1 + θs/2 + θ²s²/12) */
export const pade2 = (theta: number): SS =>
  tf([(theta * theta) / 12, -theta / 2, 1], [(theta * theta) / 12, theta / 2, 1]);

/** The gain |H(jw)| of a system of one input and one output */
export const gainAt = (H: SS, w: number) => {
  const F = freq(H, w);
  return Math.hypot(F.re[0][0], F.im[0][0]);
};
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
    Tm = w.map(x => gainAt(T, x)),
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

/** The plants of the set (a dead time by its Padé approximation of order 2) */
export function setPlants(
  G: SS,
  plantOf: (f: Record<string, number>) => SS,
  ranges: { key: string; lo: number; hi: number }[],
  n: number,
  delay: number,
): SS[] {
  return setPoints(ranges, n, delay).map(p => {
    const Gk = Object.keys(p.factors).length ? plantOf(p.factors) : G;
    return p.theta > 0 ? series(pade2(p.theta), Gk) : Gk;
  });
}
/** The plant with gain errors e (one per channel) at its input, G(I + diag(e)), or output, (I + diag(e))G */
function gerrPlant(G: SS, where: 'input' | 'output', e: number[]): SS {
  const k = where === 'input' ? G.m : G.p,
    E = staticGain(
      Array.from({ length: k }, (_, i) =>
        Array.from({ length: k }, (_, j) => (i === j ? 1 + (e[i] ?? e[e.length - 1]) : 0)),
      ),
    );
  return where === 'input' ? series(E, G) : series(G, E);
}
/** The plants with the gain errors of the settings at every combination of their signs (±|e_i|), the corners of the
 *  box of errors (for the comparison of designs of a multivariable plant) */
export function gerrCorners(G: SS, where: 'input' | 'output', e: number[]): SS[] {
  const k = where === 'input' ? G.m : G.p,
    mag = Array.from({ length: k }, (_, i) => Math.abs(e[i] ?? e[e.length - 1]));
  return Array.from({ length: 2 ** k }, (_, c) =>
    gerrPlant(
      G,
      where,
      mag.map((m, i) => ((c >> i) & 1 ? -m : m)),
    ),
  );
}

/** A loop of the plant with its parameter varied by a factor, as the results show it */
export interface Variant {
  factor: number;
  /** the value of the parameter */
  value: number;
  stable: boolean;
  /** the poles of the closed loop and the largest real part */
  poles: { re: number; im: number }[];
  maxRe: number;
  /** the step response from r to y, the gains of S and T */
  y: number[];
  S: number[];
  T: number[];
}
// the loops of the plant with the parameter varied by each factor, and of the plant with the gain errors, with the
// same controller K (their poles: the samples of the step responses follow the fastest oscillation of every loop)
export function otherLoops(st: State, G: SS, K: SS) {
  const params = st.p[st.plant],
    vkey = st.vary.key,
    loops =
      st.vary.on && vkey in params
        ? st.vary.factors.map(factor => {
            const value = params[vkey] * factor,
              Gv = plantSys(st, { ...params, [vkey]: value }),
              lv = loopFunctions(Gv, K);
            return { factor, value, G: Gv, lv, poles: lv.T.n ? eig(lv.T.A) : [] };
          })
        : [],
    gerrLoop = st.gerr.on
      ? (() => {
          const Ge = gerrPlant(G, st.gerr.where, st.gerr.e),
            lf = loopFunctions(Ge, K);
          return { G: Ge, lf, poles: lf.T.n ? eig(lf.T.A) : [] };
        })()
      : null;
  return { K, loops, gerrLoop };
}
type OtherLoops = ReturnType<typeof otherLoops>;
// the variants (the plant with the varied parameter) and the loop with the gain errors, as the results show them:
// their responses to the same signals (with the prefilter F, null: none)
export function variantsOf(o: OtherLoops, F: SS | null, sig: Signals, g: (H: SS) => number[], tEnd: number, N: number) {
  const variants: Variant[] = o.loops.map(({ factor, value, G, lv, poles: pv }) => ({
      factor,
      value,
      stable: isStable(lv.T),
      poles: pv,
      maxRe: pv.length ? Math.max(...pv.map(z => z.re)) : -Infinity,
      y: loopResponse(G, o.K, lv, F, sig, tEnd, N).ys[0],
      S: g(lv.S),
      T: g(lv.T),
    })),
    l = o.gerrLoop,
    gerr = l
      ? {
          stable: isStable(l.lf.T),
          maxRe: l.poles.length ? Math.max(...l.poles.map(z => z.re)) : -Infinity,
          ys: loopResponse(l.G, o.K, l.lf, F, sig, tEnd, N).ys,
        }
      : null;
  return { variants, gerr };
}
