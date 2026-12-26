// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The controller of the settings =================
   controllerOf(st, G) makes the controller of the settings for the plant G: the PID controller (one loop per channel),
   the compensator of loop shaping, the decoupler G(0)⁻¹ with PID, the H∞ mixed-sensitivity controller of the weights
   (with the record of its design) or the H∞ loop-shaping controller (with γ_min and ε of the shaped plant), each
   reduced by balanced truncation to the order of the settings; and the prefilter of the reference. */
import { eig, inv } from './030-matrix.ts';
import { csigmaMax } from './032-svd.ts';
import { minEig } from './033-riccati.ts';
import { append, freq, parallel, tf, gain as staticGain, loopFunctions, scaled, series, type SS } from './034-ss.ts';
import { hinfnorm, isStable } from './035-norms.ts';
import { hinfLevel, hinfsyn, mixsynPlant } from './036-hinf.ts';
import { ncfController, ncfMargin } from './037-loopshaping.ts';
import { balred, hankelSV } from './038-balred.ts';
import { pid, shapeCompensator, weightS, weightT, weightU } from './050-models.ts';
import type { CtrlKind } from './059-kinds.ts';
import type { State } from './060-state.ts';

/** Logarithmically spaced frequencies from 10^a to 10^b */
export const logspace = (a: number, b: number, n: number): number[] =>
  Array.from({ length: n }, (_, i) => 10 ** (a + ((b - a) * i) / (n - 1)));

// a multivariable plant: the same PID controller or weight on each channel (a diagonal controller or weight)
export const diag = (H: SS, k: number) => Array.from({ length: k - 1 }, () => H).reduce((a, h) => append(a, h), H);

/** The prefilter of the reference on p channels: 1/(s/ω_F + 1)^order, or null (ω_F = 0: none) */
export function prefilter(pre: { wf: number; order: number }, p: number): SS | null {
  if (!(pre.wf > 0)) return null;
  const one = tf([1], pre.order === 2 ? [1 / pre.wf ** 2, 2 / pre.wf, 1] : [1 / pre.wf, 1]);
  return diag(one, p);
}

/** The H∞ design of the mixed-sensitivity controller */
export interface HinfInfo {
  gammaOpt: number;
  gamma: number;
  achieved: number;
  steps: number;
  /** the levels tested by the bisection, in order (γ, whether a controller exists, why not, ρ(X∞Y∞)) */
  levels: { gamma: number; ok: boolean; reason?: string; rho?: number }[];
  /** the test at the γ of the controller: the least eigenvalues of X∞ and Y∞, ρ(X∞Y∞) and γ² (when a level
   *  below γ_opt is asked for, its reason of failure) */
  at: { xmin: number; ymin: number; rho: number; g2: number; ok: boolean; reason?: string };
  /** the order and the poles of the controller */
  order: number;
  kpoles: { re: number; im: number }[];
}

/** The H∞ loop shaping (Glover and McFarlane): γ_min and ε_max = 1/γ_min of the shaped plant G_s = G W₁, the γ and
 *  ε = 1/γ of the controller, its order and poles, and the shaped plant */
export interface HlsInfo {
  gammaMin: number;
  epsMax: number;
  gamma: number;
  eps: number;
  order: number;
  kpoles: { re: number; im: number }[];
  Gs: SS;
}

/** The reduction of a controller: its Hankel singular values, the order kept, the bound 2 Σ σᵢ of the error and the
 *  actual error ‖K − K_r‖∞ (null without reduction), or why it cannot be reduced */
export interface Reduction {
  part: 'K' | 'Kinf';
  hsv: number[];
  full: number;
  order: number;
  bound: number;
  err: number;
  /** the largest error of the reduced part that keeps the closed loop stable for sure, 1/‖S G_s‖∞ (the small-gain
   *  theorem for the additive error of K or K∞; G_s = G W₁ for H∞ loop shaping, G otherwise) */
  allowed: number;
  error: string | null;
}
// the balanced truncation of a controller to the order r (0 or ≥ its order: the full controller)
// (G: the plant, Gs: the plant seen by the reduced part, Kfull: the whole controller applied to G, for the allowed
// error)
function reduce(K: SS, r: number, part: Reduction['part'], G: SS, Gs: SS, Kfull: SS): { K: SS; red: Reduction } {
  const base = { part, full: K.n, order: K.n, bound: 0, err: 0, allowed: NaN };
  if (!isStable(K)) return { K, red: { ...base, hsv: [], error: 'the controller has unstable poles' } };
  // the loop seen by an additive error of the reduced part: (I + G K)⁻¹ G_s
  // the peak on a grid of frequencies: S G_s may keep a cancelled pole at 0 in its realization (an integrator of W₁)
  const { S, T } = loopFunctions(G, Kfull),
    SGs = series(Gs, S),
    allowed = isStable(T) ? 1 / Math.max(...logspace(-4, 6, 1500).map(w => csigmaMax(freq(SGs, w)))) : NaN;
  let hsv: number[], b: ReturnType<typeof balred>;
  try {
    hsv = hankelSV(K);
    if (!(r > 0 && r < K.n)) return { K, red: { ...base, hsv, allowed, error: null } };
    b = balred(K, r);
  } catch (e) {
    // a badly scaled controller (poles far apart) whose Gramians cannot be computed
    return { K, red: { ...base, hsv: [], allowed, error: 'the Gramians of the controller could not be computed' } };
  }
  const E = parallel(K, scaled(b.sys, -1)),
    err = E.n ? hinfnorm(E).norm : 0;
  return { K: b.sys, red: { ...base, hsv, order: r, bound: b.bound, err, allowed, error: null } };
}

/** A controller and what its design tells: the H∞ design of mixed sensitivity, the H∞ loop shaping, the reduction,
 *  and the error of the design (K = 0 after an error) */
export interface Controller {
  K: SS;
  hinf: HinfInfo | null;
  hls: HlsInfo | null;
  red: Reduction | null;
  error: string | null;
}
// the zero controller on the p channels (after an error of the design)
const zero = (p: number) => diag(pid({ kp: 0, ki: 0, kd: 0, tau: 1 }), p);

// H∞ loop shaping: the shaped plant G W₁ with the compensator of loop shaping on every channel as W₁ (aligned: G(0)⁻¹
// after the compensator, so that G W₁ is the compensator times I at low frequencies); K∞ reduced, then K = W₁ K∞
function loopShaping(st: State, G: SS, G0: number[][]): Controller {
  let hls: HlsInfo | null = null;
  try {
    const W1 =
        st.align && G.m > 1 && G.m === G.p
          ? series(diag(shapeCompensator(st.shape), G.m), staticGain(inv(G0)))
          : diag(shapeCompensator(st.shape), G.m),
      Gs = series(W1, G),
      mg = ncfMargin(Gs);
    if (!mg) throw new Error('the shaped plant has no stabilizable and detectable realization');
    const gamma = st.gammaFactor * mg.gammaMin;
    hls = { gammaMin: mg.gammaMin, epsMax: mg.epsMax, gamma, eps: 1 / gamma, order: 0, kpoles: [], Gs };
    if (st.gammaFactor <= 1) throw new Error(`no controller for γ = ${+gamma.toPrecision(4)} ≤ γ_min`);
    const r = ncfController(Gs, gamma),
      rd = reduce(r.K, st.red.order, 'Kinf', G, series(W1, G), series(r.K, W1)),
      K = series(rd.K, W1);
    hls.order = K.n;
    hls.kpoles = K.n ? eig(K.A) : [];
    return { K, hinf: null, hls, red: rd.red, error: null };
  } catch (e) {
    return { K: zero(G.p), hinf: null, hls, red: null, error: (e as Error).message };
  }
}

// the H∞ mixed-sensitivity controller of the weights, with the record of its design; a factor below 1 asks for a level
// below γ_opt: the test there tells why no controller exists
function mixedSensitivityController(st: State, G: SS): { K: SS; hinf: HinfInfo | null; error: string | null } {
  let hinf: HinfInfo | null = null;
  try {
    const P = mixsynPlant(G, diag(weightS(st.w), G.p), diag(weightU(st.w), G.m), diag(weightT(st.w), G.p)),
      r = hinfsyn(P, { factor: Math.max(1, st.gammaFactor) }),
      gamma = st.gammaFactor < 1 ? st.gammaFactor * r.gammaOpt : r.gamma,
      t = hinfLevel(P, gamma);
    hinf = {
      gammaOpt: r.gammaOpt,
      gamma,
      achieved: r.achieved,
      steps: r.steps.length,
      levels: r.steps.map(l => ({ gamma: l.gamma, ok: l.ok, reason: l.reason, rho: l.rho })),
      at: {
        xmin: t.X ? minEig(t.X) : NaN,
        ymin: t.Y ? minEig(t.Y) : NaN,
        rho: t.rho ?? NaN,
        g2: gamma * gamma,
        ok: t.ok,
        reason: t.reason,
      },
      order: r.K.n,
      kpoles: r.K.n ? eig(r.K.A) : [],
    };
    if (st.gammaFactor < 1) throw new Error(`no controller for γ = ${+gamma.toPrecision(4)} < γ_opt (${t.reason})`);
    return { K: r.K, hinf, error: null };
  } catch (e) {
    return { K: zero(G.p), hinf, error: (e as Error).message };
  }
}

// the decoupler: G(0)⁻¹ after the same PID controller on every channel
function decoupler(st: State, G: SS, G0: number[][]): { K: SS; error: string | null } {
  try {
    if (G.m !== G.p) throw new Error('the decoupler needs as many inputs as outputs');
    const K = series(diag(pid(st.pid), G.p), staticGain(inv(G0)));
    if (!K.D.flat().every(Number.isFinite) || !K.C.flat().every(Number.isFinite)) throw new Error('G(0) is singular');
    return { K, error: null };
  } catch (e) {
    return { K: zero(G.p), error: (e as Error).message };
  }
}

// a controller designed as a whole, reduced as a whole (a controller with unstable poles cannot be)
function reduced(st: State, G: SS, c: { K: SS; hinf?: HinfInfo | null; error: string | null }): Controller {
  let K = c.K,
    red: Reduction | null = null;
  if (!c.error && K.n) ({ K, red } = reduce(K, st.red.order, 'K', G, G, K));
  return { K, hinf: c.hinf ?? null, hls: null, red, error: c.error };
}
// the design of each kind of controller for the plant G with its gain G0 = G(0): a new kind (CONTROLLERS of
// 059-kinds.ts) has its design here, which the type asks for
const DESIGNS: Record<CtrlKind, (st: State, G: SS, G0: number[][]) => Controller> = {
  // a multivariable PID: one loop per channel, with the sign of the diagonal element of G(0) (negative feedback on
  // each loop)
  pid: (st, G, G0) =>
    reduced(st, G, {
      K: Array.from({ length: G.p }, (_, i) => scaled(pid(st.pid), G.p > 1 && G0[i][i] < 0 ? -1 : 1)).reduce((a, h) =>
        append(a, h),
      ),
      error: null,
    }),
  mixsyn: (st, G) => reduced(st, G, mixedSensitivityController(st, G)),
  decouple: (st, G, G0) => reduced(st, G, decoupler(st, G, G0)),
  shape: (st, G) => reduced(st, G, { K: diag(shapeCompensator(st.shape), G.p), error: null }),
  // reduced by its own steps
  hinfls: loopShaping,
};

/** The controller of a state for the plant G: the controller K (K = 0 after an error of the design), the H∞ design
 *  of mixed sensitivity, the H∞ loop shaping, and the error, if any */
export const controllerOf = (st: State, G: SS): Controller => DESIGNS[st.ctrl](st, G, dcGain(G));
// the gain G(0) of the plant (NaN for a plant with a pole at s = 0, as an integrator: the designs that need G(0)⁻¹
// then report that it is singular)
function dcGain(G: SS): number[][] {
  try {
    return freq(G, 0).re;
  } catch {
    return Array.from({ length: G.p }, () => new Array<number>(G.m).fill(NaN));
  }
}
