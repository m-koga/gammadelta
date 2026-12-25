// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The results of the settings =================
   analyze(st) computes everything the panels show: the plant G, the controller K (PID, or the H∞ mixed-sensitivity
   controller of the weights), the loop functions L = GK, S = (1 + L)⁻¹, T = L(1 + L)⁻¹, their gains on a grid of
   frequencies, the step response from r to y and u, and the H∞ norms of the weighted functions. */
import { eig, eye, inv } from './030-matrix.ts';
import { cmat, csolve } from './031-complex.ts';
import { csigmaMax, csvd, type CVec } from './032-svd.ts';
import { append, freq, parallel, tf, gain as staticGain, loopFunctions, scaled, series, type SS } from './034-ss.ts';
import { h2norm, hinfnorm, isStable } from './035-norms.ts';
import { hinfLevel, hinfsyn, mixsynPlant } from './036-hinf.ts';
import { minEig } from './033-riccati.ts';
import { ncfController, ncfMargin } from './037-loopshaping.ts';
import { balred, hankelSV } from './038-balred.ts';
import { MODELS, pid, shapeCompensator, weightS, weightT, weightU } from './050-models.ts';
import { saturatedStep, stepResponse } from './070-response.ts';
import { c2d, dmargins, dstep, spectralRadius } from './071-discrete.ts';
import { mixedSensitivity, type MixResult } from './084-mixed.ts';
import { margins, unwrappedPhase, type Margins } from './085-margins.ts';
import { checkSpecs, stepMeasures, type SpecRow, type StepMeasures } from './086-specs.ts';
import { setPoints, uncertainty, type UncertaintyResult } from './087-uncertainty.ts';
import {
  intervalPolynomial,
  pade2,
  robustStability,
  weightISS,
  type IntervalResult,
  type RobustResult,
} from './088-robust.ts';
import { performance, type PerformanceResult } from './089-performance.ts';
import { S as SETTINGS, type Design, type NormSys, type State } from './060-state.ts';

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
  /** sufficient bounds on |L| from the weights: |L| > |W_S| + 1 gives |S| < 1/|W_S| (where |W_S| > 1), and
   *  |L| < 1/(|W_T| + 1) gives |T| < 1/|W_T| (where |W_T| > 1); NaN elsewhere */
  bounds: { low: number[]; high: number[] };
  /** the step response from the first reference r₁: the first output y, every output ys, the first input u, and the
   *  largest |u| of every input */
  step: { t: number[]; y: number[]; ys: number[][]; u: number[]; uPeak: number } | null;
  /** the times of the step responses */
  stepTimes: number[];
  /** the H∞ design, for the mixed-sensitivity controller */
  hinf: {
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
  } | null;
  /** H∞ norms (Infinity when the loop is unstable) */
  norms: { S: number; T: number; WSS: number; WTT: number; WuKS: number };
  /** the H∞ loop shaping (Glover and McFarlane): γ_min and ε_max = 1/γ_min of the shaped plant G_s = G W₁, the γ and
   *  ε = 1/γ of the controller, its order and poles, and the shaped plant */
  hls: {
    gammaMin: number;
    epsMax: number;
    gamma: number;
    eps: number;
    order: number;
    kpoles: { re: number; im: number }[];
    Gs: SS;
  } | null;
  /** the gains of the shaped loop G W₁ and of the achieved loop G K on the frequencies (H∞ loop shaping only) */
  hlsGain: { Ls: number[]; L: number[] } | null;
  /** the reduction of the controller (null for a controller that is not built, as after an error) */
  red: Reduction | null;
  /** the digital implementation (null when the sampling period is 0): the discretized controller, the spectral
   *  radius of the sampled closed loop, its step response at the samples (y₁ and u₁ from r₁), the margins of the
   *  sampled single loop, and the plants of the set with a stable sampled loop */
  disc: {
    Ts: number;
    Kd: SS;
    rho: number;
    stable: boolean;
    t: number[];
    y: number[];
    u: number[];
    margins: { pm: number; gmDb: number; vm: number } | null;
    setStable: number | null;
    setCount: number | null;
  } | null;
  /** the designs kept for comparison, each with its controller on the plant of the state */
  compare: CompareRow[];
  /** the evaluation of the weighted functions of the mixed-sensitivity problem (for any controller) */
  mix: MixResult;
  /** an error of the design, if any (the results are then those of K = 0) */
  error: string | null;
  /** the norms and singular values of the system chosen in the panel Norms and singular values */
  norm: NormInfo;
  /** the set of plants and the weight that covers it (null when off, or for a multivariable plant) */
  unc: UncertaintyResult | null;
  /** robust stability for the weight of the set (null when the set is off, or for a multivariable plant) */
  robust: RobustResult | null;
  /** robust performance and the limits for W_S and the weight of T: W_I of the set when it is on, else W_T (null
   *  for a multivariable plant) */
  perf: PerformanceResult | null;
  /** the design specifications: the measures of the nominal step response (from r₁ to y₁), the worst over the set
   *  (when the set is on and asked for), the rows of the specifications asked for and whether all are met */
  specs: {
    nominal: StepMeasures;
    set: (StepMeasures & { stable: number; count: number }) | null;
    rows: SpecRow[];
    all: boolean;
  };
  /** the interval polynomial of the settings, or the error of its bounds */
  interval: IntervalResult | { error: string };
  /** the plant with gain errors at its input or output (the settings gerr), with the same controller K: whether the
   *  loop is stable, the largest real part of its poles and the step responses of every output from r₁ */
  gerr: { stable: boolean; maxRe: number; ys: number[][] } | null;
  /** the plant with a parameter varied by each factor, with the same controller K */
  variants: Variant[];
  /** the stability margins of the loop L (null for a multivariable loop) */
  margins: Margins | null;
  /** the phase of L in degrees (unwrapped) on the frequencies w, and L(jω) on a finer grid of the same range, for
   *  the Bode and Nyquist plots */
  phaseL: number[];
  nyquist: { re: number[]; im: number[] };
}
export interface CompareRow {
  name: string;
  ctrl: Design['ctrl'];
  error: string | null;
  /** the nominal step response (with the prefilter and the limit of |u|) and its measures */
  t: number[];
  y: number[];
  u: number[];
  nominal: StepMeasures;
  /** the responses of the plants of the set (when the set is on) and their worst measures */
  ys: number[][];
  set: (StepMeasures & { stable: number; count: number }) | null;
  /** ‖S‖∞ and ‖T‖∞ of the nominal loop (linear), and ε of the H∞ loop shaping */
  normS: number;
  normT: number;
  eps: number | null;
  /** the interaction after the step of r₁: the largest |y_j| of the other outputs, nominal and worst over the set
   *  (0 for a single loop) */
  cross: number;
  crossSet: number | null;
}

export interface NormInfo {
  /** the system (G, L, S, T or KS), its numbers of inputs and outputs */
  sys: NormSys;
  m: number;
  p: number;
  /** every singular value on the frequencies w (sv[i][k]: the i-th largest at w[k]) */
  sv: number[][];
  /** the H∞ norm and its frequency (Infinity when the system is unstable), the H2 norm */
  hinf: number;
  hinfFreq: number;
  h2: number;
  /** the relative gain array Λ = G(jw0) ∘ (G(jw0)⁻¹)ᵀ of a square system with two or more inputs (null otherwise) */
  rga: { re: number[][]; im: number[][] } | null;
  /** the singular value decomposition at the frequency w0: G(jw0) V[i] = s[i] U[i] */
  w0: number;
  svd: { s: number[]; U: CVec[]; V: CVec[] };
  /** for two inputs: the gain |G(jw0) v| in the direction v = [cos θ; sin θ] */
  dirGain: number | null;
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

/** The norms and singular values of a system on the frequencies w, its SVD at w0 and its gain in the direction θ
 *  (degrees) of its two inputs */
export function normInfo(H: SS, sys: NormSys, w: number[], w0: number, theta: number): NormInfo {
  const k = Math.min(H.m, H.p),
    svs = w.map(x => csvd(freq(H, x)).s),
    stable = isStable(H),
    hn = stable ? hinfnorm(H) : { norm: Infinity, freq: NaN },
    F0 = freq(H, w0),
    d = csvd(F0);
  let dirGain: number | null = null;
  if (H.m === 2) {
    const c = Math.cos((theta * Math.PI) / 180),
      s = Math.sin((theta * Math.PI) / 180);
    dirGain = Math.sqrt(
      F0.re.reduce((acc, r, i) => acc + (r[0] * c + r[1] * s) ** 2 + (F0.im[i][0] * c + F0.im[i][1] * s) ** 2, 0),
    );
  }
  // a pair of singular vectors is unique up to a common factor e^{jφ}: the one whose largest input component is real
  // and positive
  const rot = (v: CVec, c: number, sn: number): CVec => ({
    re: v.re.map((x, i) => x * c + v.im[i] * sn),
    im: v.im.map((y, i) => y * c - v.re[i] * sn),
  });
  d.V.forEach((v, i) => {
    let j = 0;
    v.re.forEach((x, l) => (Math.hypot(x, v.im[l]) > Math.hypot(v.re[j], v.im[j]) + 1e-12 ? (j = l) : 0));
    const phi = Math.atan2(v.im[j], v.re[j]),
      c = Math.cos(phi),
      sn = Math.sin(phi);
    d.V[i] = rot(v, c, sn);
    d.U[i] = rot(d.U[i], c, sn);
  });
  let rga: NormInfo['rga'] = null;
  if (H.m === H.p && H.m >= 2) {
    try {
      const X = csolve(F0, cmat(eye(H.m)));
      // Λ_ij = G_ij (G⁻¹)_ji
      rga = {
        re: F0.re.map((r, i) => r.map((g, j) => g * X.re[j][i] - F0.im[i][j] * X.im[j][i])),
        im: F0.re.map((r, i) => r.map((g, j) => g * X.im[j][i] + F0.im[i][j] * X.re[j][i])),
      };
    } catch (e) {
      rga = null;
    }
  }
  return {
    rga,
    sys,
    m: H.m,
    p: H.p,
    sv: Array.from({ length: k }, (_, i) => svs.map(v => v[i])),
    hinf: hn.norm,
    hinfFreq: hn.freq,
    h2: stable ? h2norm(H) : Infinity,
    w0,
    svd: { s: d.s, U: d.U, V: d.V },
    dirGain,
  };
}

// the plants of the set (a dead time by its Padé approximation of order 2)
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

// the design specifications of a state; the norms on the frequencies of the results
function specsOf(
  st: State,
  G: SS,
  K: SS,
  N: number,
  plants: SS[] | null,
  perf: PerformanceResult | null,
  F: SS | null,
): Result['specs'] {
  const sp = st.spec,
    nominal = loopStep(G, K, F, st.tEnd, N).m,
    set = sp.set && plants ? worstOf(plants.map(Gk => loopStep(Gk, K, F, st.tEnd, N).m)) : null;
  return { nominal, set, ...checkSpecs(sp, nominal, set, perf && { np: perf.np, rs: perf.rs, rp: perf.rp }) };
}

/** The plant with gain errors e (one per channel) at its input, G(I + diag(e)), or output, (I + diag(e))G */
export function gerrPlant(G: SS, where: 'input' | 'output', e: number[]): SS {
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

// the sampled loop of the settings: the plant held over each period (zero-order hold), the controller discretized
function discOf(st: State, G: SS, K: SS, plants: SS[] | null): Result['disc'] {
  const Ts = st.disc.Ts;
  if (!(Ts > 0)) return null;
  const Kd = c2d(K, Ts, st.disc.method),
    { T, KS } = loopFunctions(c2d(G, Ts, 'zoh'), Kd),
    rho = spectralRadius(T),
    stable = rho < 1,
    N = Math.min(5000, Math.max(1, Math.round(st.tEnd / Ts))),
    t = Array.from({ length: N + 1 }, (_, k) => k * Ts),
    siso = G.m === 1 && G.p === 1,
    sampledStable = (Gk: SS) => spectralRadius(loopFunctions(c2d(Gk, Ts, 'zoh'), Kd).T) < 1;
  return {
    Ts,
    Kd,
    rho,
    stable,
    t,
    y: stable ? dstep(T, N)[0] : t.map(() => NaN),
    u: stable ? dstep(KS, N)[0] : t.map(() => NaN),
    margins: siso && stable ? dmargins(series(Kd, c2d(G, Ts, 'zoh')), Ts) : null,
    setStable: plants ? plants.filter(sampledStable).length : null,
    setCount: plants ? plants.length : null,
  };
}

// the worst measures of the loops of a set, and how many are stable
function worstOf(ms: StepMeasures[]): StepMeasures & { stable: number; count: number } {
  return {
    overshoot: Math.max(...ms.map(m => m.overshoot)),
    settling: Math.max(...ms.map(m => m.settling)),
    umax: Math.max(...ms.map(m => m.umax)),
    stable: ms.filter(m => Number.isFinite(m.overshoot)).length,
    count: ms.length,
  };
}

/** The designs kept for comparison, each with its controller on the plant G (and the plants of the set) */
function compareOf(st: State, G: SS, plants: SS[] | null, N: number): CompareRow[] {
  return st.compare.items.map(d => {
    const sd: State = { ...st, ...structuredClone(d) },
      c = controllerOf(sd, G),
      F = prefilter(d.pre, G.p),
      nom = loopStep(G, c.K, F, st.tEnd, N, st.compare.sat),
      lf = loopFunctions(G, c.K),
      stable = isStable(lf.T),
      set = plants ? plants.map(Gk => loopStep(Gk, c.K, F, st.tEnd, N, st.compare.sat)) : null;
    return {
      name: d.name,
      ctrl: d.ctrl,
      error: c.error,
      t: nom.t,
      y: nom.y,
      u: nom.u,
      nominal: nom.m,
      ys: set ? set.map(r => r.y) : [],
      set: set ? worstOf(set.map(r => r.m)) : null,
      normS: stable ? norm(lf.S) : Infinity,
      normT: stable ? norm(lf.T) : Infinity,
      eps: c.hls && !c.error ? c.hls.eps : null,
      cross: nom.cross,
      crossSet: set ? Math.max(...set.map(r => r.cross)) : null,
    };
  });
}

// the interval polynomial of a state, or the error of its bounds
function intervalOf(st: State): IntervalResult | { error: string } {
  try {
    return intervalPolynomial(st.kh.lo, st.kh.hi, st.kh.wmax);
  } catch (e) {
    return { error: (e as Error).message };
  }
}

const norm = (G: SS) => (isStable(G) ? hinfnorm(G).norm : Infinity);

/** The results of a state */
/** The prefilter of the reference on p channels: 1/(s/ω_F + 1)^order, or null (ω_F = 0: none) */
export function prefilter(pre: { wf: number; order: number }, p: number): SS | null {
  if (!(pre.wf > 0)) return null;
  const one = tf([1], pre.order === 2 ? [1 / pre.wf ** 2, 2 / pre.wf, 1] : [1 / pre.wf, 1]);
  return diag(one, p);
}

/** The step response of a loop (from r₁: y₁ and u₁) and its measures, with the prefilter F and the limit umax of |u|
 *  (0: none; for a single loop only) */
export function loopStep(
  G: SS,
  K: SS,
  F: SS | null,
  tEnd: number,
  N: number,
  umax = 0,
): { t: number[]; y: number[]; u: number[]; m: StepMeasures; cross: number } {
  const bad = { overshoot: Infinity, settling: Infinity, umax: Infinity };
  if (umax > 0 && G.m === 1 && G.p === 1) {
    const r = saturatedStep(G, K, F, tEnd, N, umax);
    return { t: r.t, y: r.y, u: r.u, m: r.diverged ? bad : stepMeasures(r.t, r.y, r.u), cross: 0 };
  }
  const { T, KS } = loopFunctions(G, K),
    ref = (H: SS) => (F ? series(F, H) : H),
    t = Array.from({ length: N + 1 }, (_, k) => (k * tEnd) / N);
  if (!isStable(T)) return { t, y: t.map(() => NaN), u: t.map(() => NaN), m: bad, cross: Infinity };
  const ys = stepResponse(ref(T), tEnd, N).y,
    y = ys[0],
    u = stepResponse(ref(KS), tEnd, N).y[0],
    // the interaction: the largest |y_j| of the other outputs after the step of r₁
    cross = Math.max(0, ...ys.slice(1).flatMap(v => v.map(Math.abs)));
  return { t, y, u, m: stepMeasures(t, y, u), cross };
}

// a multivariable plant: the same PID controller or weight on each channel (a diagonal controller or weight)
const diag = (H: SS, k: number) => Array.from({ length: k - 1 }, () => H).reduce((a, h) => append(a, h), H);

/** The controller of a state for the plant G: the controller K (K = 0 after an error of the design), the H∞ design
 *  of mixed sensitivity, the H∞ loop shaping, and the error, if any */
export function controllerOf(
  st: State,
  G: SS,
): { K: SS; hinf: Result['hinf']; hls: Result['hls']; red: Reduction | null; error: string | null } {
  let K: SS,
    red: Reduction | null = null,
    hinf: Result['hinf'] = null,
    hls: Result['hls'] = null,
    error: string | null = null;
  const WSd = diag(weightS(st.w), G.p),
    WTd = diag(weightT(st.w), G.p),
    Wud = diag(weightU(st.w), G.m);
  // a multivariable PID: one loop per channel, with the sign of the diagonal element of G(0) (negative feedback on
  // each loop); the decoupler: G(0)⁻¹ after the same PID on every channel
  const G0 = freq(G, 0).re,
    pidLoops = () =>
      Array.from({ length: G.p }, (_, i) => scaled(pid(st.pid), G.p > 1 && G0[i][i] < 0 ? -1 : 1)).reduce((a, h) =>
        append(a, h),
      );
  if (st.ctrl === 'pid') K = pidLoops();
  else if (st.ctrl === 'shape') K = diag(shapeCompensator(st.shape), G.p);
  else if (st.ctrl === 'hinfls')
    try {
      // H∞ loop shaping: the shaped plant G W₁ with the compensator of loop shaping on every channel as W₁
      // aligned: G(0)⁻¹ after the compensator, so that G W₁ is the compensator times I at low frequencies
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
        rd = reduce(r.K, st.red.order, 'Kinf', G, series(W1, G), series(r.K, W1));
      red = rd.red;
      K = series(rd.K, W1);
      hls.order = K.n;
      hls.kpoles = K.n ? eig(K.A) : [];
    } catch (e) {
      error = (e as Error).message;
      K = diag(pid({ kp: 0, ki: 0, kd: 0, tau: 1 }), G.p);
    }
  else if (st.ctrl === 'decouple')
    try {
      if (G.m !== G.p) throw new Error('the decoupler needs as many inputs as outputs');
      K = series(diag(pid(st.pid), G.p), staticGain(inv(G0)));
      if (!K.D.flat().every(Number.isFinite) || !K.C.flat().every(Number.isFinite)) throw new Error('G(0) is singular');
    } catch (e) {
      error = (e as Error).message;
      K = diag(pid({ kp: 0, ki: 0, kd: 0, tau: 1 }), G.p);
    }
  else
    try {
      // a factor below 1 asks for a level below γ_opt: the test there tells why no controller exists
      const P = mixsynPlant(G, WSd, Wud, WTd),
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
      K = r.K;
    } catch (e) {
      error = (e as Error).message;
      K = diag(pid({ kp: 0, ki: 0, kd: 0, tau: 1 }), G.p);
    }
  // the other controllers are reduced as a whole (a controller with unstable poles cannot be)
  if (st.ctrl !== 'hinfls' && !error && K.n) {
    const rd = reduce(K, st.red.order, 'K', G, G, K);
    red = rd.red;
    K = rd.K;
  }
  return { K, hinf, hls, red, error };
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

export function analyze(st: State = SETTINGS): Result {
  const G = MODELS[st.plant].sys(st.p[st.plant]),
    WS = weightS(st.w),
    WT = weightT(st.w),
    Wu = weightU(st.w),
    WSd = diag(WS, G.p),
    WTd = diag(WT, G.p),
    Wud = diag(Wu, G.m),
    { K, hinf, hls, red, error } = controllerOf(st, G),
    Fr = prefilter(st.pre, G.p),
    ref = (H: SS) => (Fr ? series(Fr, H) : H);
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
    gerrLoop = st.gerr.on
      ? (() => {
          const T = loopFunctions(gerrPlant(G, st.gerr.where, st.gerr.e), K).T;
          return { T, poles: T.n ? eig(T.A) : [] };
        })()
      : null,
    N = samples(st.tEnd, [poles, ...loops.map(l => l.poles), ...(gerrLoop?.poles ?? [])].flat());
  const step = stable ? stepResponse(ref(T), st.tEnd, N) : null,
    us = stable ? stepResponse(ref(KS), st.tEnd, N).y : null;
  // the plant with the varied parameter, the same controller
  const variants: Variant[] = loops.map(({ factor, value, lv, poles: pv }) => ({
    factor,
    value,
    stable: isStable(lv.T),
    poles: pv,
    maxRe: pv.length ? Math.max(...pv.map(z => z.re)) : -Infinity,
    y: stepResponse(ref(lv.T), st.tEnd, N).y[0],
    S: g(lv.S),
    T: g(lv.T),
  }));
  // L(jω) on a finer grid than the gains, so that the loops of the Nyquist plot near a resonance stay smooth
  const siso = L.m === 1 && L.p === 1,
    plantOf = (f: Record<string, number>) =>
      MODELS[st.plant].sys({
        ...params,
        ...Object.fromEntries(Object.entries(f).map(([k, x]) => [k, params[k] * x])),
      }),
    uncOn = st.unc.on && G.m === 1 && G.p === 1,
    ranges = st.unc.ranges.filter(r => r.key in params),
    Lw = siso ? logspace(a, b, 2000).map(x => freq(L, x)) : [];
  const setOf = uncOn ? setPlants(G, plantOf, ranges, st.unc.n, st.unc.delay) : null;
  const perf = siso ? performance(G, K, WS, uncOn ? weightISS(st.unc.wI) : WT, w) : null;
  return {
    margins: siso ? margins(L, a - 2, b + 2) : null,
    phaseL: siso ? unwrappedPhase(L, w) : [],
    nyquist: { re: Lw.map(F => F.re[0][0]), im: Lw.map(F => F.im[0][0]) },
    norm: normInfo(
      { G, L, S, T, KS, SI: loopFunctions(K, G).S, TI: loopFunctions(K, G).T }[st.norm.sys],
      st.norm.sys,
      w,
      st.norm.w0,
      st.norm.theta,
    ),
    unc: uncOn ? uncertainty(G, plantOf, ranges, st.unc.n, st.unc.delay, st.unc.mode, st.unc.wI, w) : null,
    robust: uncOn ? robustStability(G, K, st.unc.wI, w, plantOf, ranges, st.unc.n, st.unc.delay) : null,
    interval: intervalOf(st),
    specs: specsOf(st, G, K, N, setOf, perf, Fr),
    compare: compareOf(st, G, siso ? setOf : st.gerr.on ? gerrCorners(G, st.gerr.where, st.gerr.e) : null, N),
    perf,
    variants,
    gerr: gerrLoop
      ? {
          stable: isStable(gerrLoop.T),
          maxRe: gerrLoop.poles.length ? Math.max(...gerrLoop.poles.map(z => z.re)) : -Infinity,
          ys: stepResponse(ref(gerrLoop.T), st.tEnd, N).y,
        }
      : null,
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
    bounds: {
      low: gain.invWS.map(x => (1 / x > 1 ? 1 / x + 1 : NaN)),
      high: gain.invWT.map(x => (1 / x > 1 ? 1 / (1 / x + 1) : NaN)),
    },
    step:
      step && us
        ? { t: step.t, y: step.y[0], ys: step.y, u: us[0], uPeak: Math.max(...us.flat().map(Math.abs)) }
        : null,
    stepTimes: Array.from({ length: N + 1 }, (_, k) => (k * st.tEnd) / N),
    hinf,
    hls,
    red,
    disc: discOf(st, G, K, setOf),
    hlsGain: hls ? { Ls: g(hls.Gs), L: gain.L } : null,
    mix: mixedSensitivity(gain, KS, WS, WT, Wu, G, w),
    norms: {
      S: stable ? norm(S) : Infinity,
      T: stable ? norm(T) : Infinity,
      WSS: stable ? norm(series(S, WSd)) : Infinity,
      WTT: stable ? norm(series(T, WTd)) : Infinity,
      WuKS: stable ? norm(series(KS, Wud)) : Infinity,
    },
    error,
  };
}
