// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The results of the settings =================
   analyze(st) computes everything the panels show: the plant G, the controller K (PID, or the H∞ mixed-sensitivity
   controller of the weights), the loop functions L = GK, S = (1 + L)⁻¹, T = L(1 + L)⁻¹, their gains on a grid of
   frequencies, the step response from r to y and u, and the H∞ norms of the weighted functions. */
import { eig } from './030-matrix.ts';
import { csigmaMax } from './032-svd.ts';
import { freq, loopFunctions, series, type SS } from './034-ss.ts';
import { hinfnorm, isStable } from './035-norms.ts';
import { hinfsyn, mixsynPlant } from './036-hinf.ts';
import { MODELS, pid, weightS, weightT, weightU } from './050-models.ts';
import { stepResponse } from './070-response.ts';
import { margins, unwrappedPhase, type Margins } from './085-margins.ts';
import { S as SETTINGS, type State } from './060-state.ts';

export interface Result {
  G: SS;
  K: SS;
  L: SS;
  S: SS;
  T: SS;
  KS: SS;
  stable: boolean;
  /** the poles of the closed loop */
  poles: { re: number; im: number }[];
  w: number[];
  gain: { G: number[]; K: number[]; L: number[]; S: number[]; T: number[]; invWS: number[]; invWT: number[] };
  step: { t: number[]; y: number[]; u: number[] } | null;
  /** the times of the step responses */
  stepTimes: number[];
  /** the H∞ design, for the mixed-sensitivity controller */
  hinf: { gammaOpt: number; gamma: number; achieved: number; steps: number } | null;
  /** H∞ norms (Infinity when the loop is unstable) */
  norms: { S: number; T: number; WSS: number; WTT: number; WuKS: number };
  /** an error of the design, if any (the results are then those of K = 0) */
  error: string | null;
  /** the plant with a parameter varied by each factor, with the same controller K */
  variants: Variant[];
  /** the stability margins of the loop L */
  margins: Margins;
  /** the phase of L in degrees (unwrapped) on the frequencies w, and L(jω) on a finer grid of the same range, for
   *  the Bode and Nyquist plots */
  phaseL: number[];
  nyquist: { re: number[]; im: number[] };
}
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

/** Logarithmically spaced frequencies from 10^a to 10^b */
export const logspace = (a: number, b: number, n: number): number[] =>
  Array.from({ length: n }, (_, i) => 10 ** (a + ((b - a) * i) / (n - 1)));

// the range of frequencies: from the poles of G and the corners of the weights, with margins of two decades
function range(G: SS, corners: number[]): [number, number] {
  const mags = [...(G.n ? eig(G.A) : []).map(z => Math.hypot(z.re, z.im)), ...corners].filter(x => x > 1e-9);
  if (!mags.length) return [-2, 3];
  const lo = Math.floor(Math.log10(Math.min(...mags)) - 1.5),
    hi = Math.ceil(Math.log10(Math.max(...mags)) + 1.5);
  return [Math.max(-4, lo), Math.min(7, Math.max(hi, lo + 3))];
}

/** The number of samples of a step response to tEnd: 20 a period of the fastest oscillating pole, from 500 to 5000 */
export function samples(tEnd: number, poles: { re: number; im: number }[]): number {
  const w = Math.max(0, ...poles.map(z => Math.abs(z.im)));
  return Math.min(5000, Math.max(500, Math.ceil(((tEnd * w) / (2 * Math.PI)) * 20)));
}

const norm = (G: SS) => (isStable(G) ? hinfnorm(G).norm : Infinity);

/** The results of a state */
export function analyze(st: State = SETTINGS): Result {
  const G = MODELS[st.plant].sys(st.p[st.plant]),
    WS = weightS(st.w),
    WT = weightT(st.w),
    Wu = weightU(st.w);
  let K: SS,
    hinf: Result['hinf'] = null,
    error: string | null = null;
  if (st.ctrl === 'pid') K = pid(st.pid);
  else
    try {
      const r = hinfsyn(mixsynPlant(G, WS, Wu, WT), { factor: st.gammaFactor });
      K = r.K;
      hinf = { gammaOpt: r.gammaOpt, gamma: r.gamma, achieved: r.achieved, steps: r.steps.length };
    } catch (e) {
      error = (e as Error).message;
      K = pid({ kp: 0, ki: 0, kd: 0, tau: 1 });
    }
  const { S, T, KS } = loopFunctions(G, K),
    L = series(K, G),
    poles = T.n ? eig(T.A) : [],
    stable = isStable(T);
  const [a, b] = range(G, st.ctrl === 'mixsyn' ? [st.w.wb, st.w.wt] : []),
    w = logspace(a, b, 400),
    g = (H: SS) => w.map(x => csigmaMax(freq(H, x)));
  const gain = {
    G: g(G),
    K: g(K),
    L: g(L),
    S: g(S),
    T: g(T),
    invWS: g(WS).map(x => 1 / x),
    invWT: g(WT).map(x => 1 / x),
  };
  // the variants first: the samples of the step responses follow the fastest oscillation of every closed loop
  const params = st.p[st.plant],
    vkey = st.vary.key,
    loops =
      st.vary.on && vkey in params
        ? st.vary.factors.map(factor => {
            const value = params[vkey] * factor,
              lv = loopFunctions(MODELS[st.plant].sys({ ...params, [vkey]: value }), K);
            return { factor, value, lv, poles: lv.T.n ? eig(lv.T.A) : [] };
          })
        : [],
    N = samples(st.tEnd, [poles, ...loops.map(l => l.poles)].flat());
  const step = stable ? stepResponse(T, st.tEnd, N) : null,
    u = stable ? stepResponse(KS, st.tEnd, N).y[0] : null;
  // the plant with the varied parameter, the same controller
  const variants: Variant[] = loops.map(({ factor, value, lv, poles: pv }) => ({
    factor,
    value,
    stable: isStable(lv.T),
    poles: pv,
    maxRe: pv.length ? Math.max(...pv.map(z => z.re)) : -Infinity,
    y: stepResponse(lv.T, st.tEnd, N).y[0],
    S: g(lv.S),
    T: g(lv.T),
  }));
  // L(jω) on a finer grid than the gains, so that the loops of the Nyquist plot near a resonance stay smooth
  const Lw = logspace(a, b, 2000).map(x => freq(L, x));
  return {
    margins: margins(L, a - 2, b + 2),
    phaseL: unwrappedPhase(L, w),
    nyquist: { re: Lw.map(F => F.re[0][0]), im: Lw.map(F => F.im[0][0]) },
    variants,
    G,
    K,
    L,
    S,
    T,
    KS,
    stable,
    poles,
    w,
    gain,
    step: step && u ? { t: step.t, y: step.y[0], u } : null,
    stepTimes: Array.from({ length: N + 1 }, (_, k) => (k * st.tEnd) / N),
    hinf,
    norms: {
      S: stable ? norm(S) : Infinity,
      T: stable ? norm(T) : Infinity,
      WSS: stable ? norm(series(S, WS)) : Infinity,
      WTT: stable ? norm(series(T, WT)) : Infinity,
      WuKS: stable ? norm(series(KS, Wu)) : Infinity,
    },
    error,
  };
}
