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
  /** the H∞ design, for the mixed-sensitivity controller */
  hinf: { gammaOpt: number; gamma: number; achieved: number; steps: number } | null;
  /** H∞ norms (Infinity when the loop is unstable) */
  norms: { S: number; T: number; WSS: number; WTT: number; WuKS: number };
  /** an error of the design, if any (the results are then those of K = 0) */
  error: string | null;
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
  const step = stable ? stepResponse(T, st.tEnd) : null,
    u = stable ? stepResponse(KS, st.tEnd).y[0] : null;
  return {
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
