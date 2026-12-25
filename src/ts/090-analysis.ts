// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The results of the settings =================
   analyze(st) computes everything the panels show: the plant G, the controller K (PID, or the H∞ mixed-sensitivity
   controller of the weights), the loop functions L = GK, S = (1 + L)⁻¹, T = L(1 + L)⁻¹, their gains on a grid of
   frequencies, the step response from r to y and u, and the H∞ norms of the weighted functions. */
import { eig } from './030-matrix.ts';
import { csigmaMax } from './032-svd.ts';
import { freq, gain as staticGain, loopFunctions, series, type SS } from './034-ss.ts';
import { hinfnorm, isStable } from './035-norms.ts';
import { MODELS, weightS, weightT, weightU } from './050-models.ts';
import { ctrlDef } from './059-kinds.ts';
import { S as SETTINGS, type Design, type State } from './060-state.ts';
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
import {
  controllerOf,
  diag,
  logspace,
  prefilter,
  type HinfInfo,
  type HlsInfo,
  type Reduction,
} from './082-controller.ts';
import { normInfo, type NormInfo } from './083-norm-info.ts';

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
  hinf: HinfInfo | null;
  /** H∞ norms (Infinity when the loop is unstable) */
  norms: { S: number; T: number; WSS: number; WTT: number; WuKS: number };
  /** the H∞ loop shaping (Glover and McFarlane): γ_min and ε_max = 1/γ_min of the shaped plant G_s = G W₁, the γ and
   *  ε = 1/γ of the controller, its order and poles, and the shaped plant */
  hls: HlsInfo | null;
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
interface CompareRow {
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

interface Variant {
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

// the loops of the plant with the parameter varied by each factor, and of the plant with the gain errors, with the
// same controller K (their poles: the samples of the step responses follow the fastest oscillation of every loop)
function otherLoops(st: State, G: SS, K: SS) {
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
      : null;
  return { loops, gerrLoop };
}
type OtherLoops = ReturnType<typeof otherLoops>;
// the variants (the plant with the varied parameter) and the loop with the gain errors, as the results show them
function variantsOf(o: OtherLoops, ref: (H: SS) => SS, g: (H: SS) => number[], tEnd: number, N: number) {
  const variants: Variant[] = o.loops.map(({ factor, value, lv, poles: pv }) => ({
      factor,
      value,
      stable: isStable(lv.T),
      poles: pv,
      maxRe: pv.length ? Math.max(...pv.map(z => z.re)) : -Infinity,
      y: stepResponse(ref(lv.T), tEnd, N).y[0],
      S: g(lv.S),
      T: g(lv.T),
    })),
    l = o.gerrLoop,
    gerr = l
      ? {
          stable: isStable(l.T),
          maxRe: l.poles.length ? Math.max(...l.poles.map(z => z.re)) : -Infinity,
          ys: stepResponse(ref(l.T), tEnd, N).y,
        }
      : null;
  return { variants, gerr };
}
// the H∞ norms of S, T and of the weighted functions (Infinity when the loop is unstable)
function normsOf(st: State, G: SS, lf: { S: SS; T: SS; KS: SS }, stable: boolean): Result['norms'] {
  const n = (H: SS) => (stable ? norm(H) : Infinity);
  return {
    S: n(lf.S),
    T: n(lf.T),
    WSS: n(series(lf.S, diag(weightS(st.w), G.p))),
    WTT: n(series(lf.T, diag(weightT(st.w), G.p))),
    WuKS: n(series(lf.KS, diag(weightU(st.w), G.m))),
  };
}
// the gains (largest singular values) of the loop functions on the frequencies w, and 1/|W_S|, 1/|W_T|
function gainsOf(g: (H: SS) => number[], G: SS, K: SS, L: SS, S: SS, T: SS, WS: SS, WT: SS): Result['gain'] {
  return {
    G: g(G),
    K: g(K),
    L: g(L),
    S: g(S),
    T: g(T),
    invWS: g(WS).map(x => 1 / x),
    invWT: g(WT).map(x => 1 / x),
  };
}
// the set of plants of a single loop and the plant with factors on its parameters
function setOfState(st: State, G: SS) {
  const params = st.p[st.plant],
    plantOf = (f: Record<string, number>) =>
      MODELS[st.plant].sys({
        ...params,
        ...Object.fromEntries(Object.entries(f).map(([k, x]) => [k, params[k] * x])),
      }),
    uncOn = st.unc.on && G.m === 1 && G.p === 1,
    ranges = st.unc.ranges.filter(r => r.key in params);
  return { plantOf, uncOn, ranges, plants: uncOn ? setPlants(G, plantOf, ranges, st.unc.n, st.unc.delay) : null };
}

export function analyze(st: State = SETTINGS): Result {
  const G = MODELS[st.plant].sys(st.p[st.plant]),
    WS = weightS(st.w),
    WT = weightT(st.w),
    { K, hinf, hls, red, error } = controllerOf(st, G),
    Fr = prefilter(st.pre, G.p),
    ref = (H: SS) => (Fr ? series(Fr, H) : H);
  const { S, T, KS } = loopFunctions(G, K),
    L = series(K, G),
    poles = T.n ? eig(T.A) : [],
    stable = isStable(T);
  const [a, b] = range(G, ctrlDef(st.ctrl).weights ? [st.w.wb, st.w.wt] : []),
    w = logspace(a, b, 400),
    g = (H: SS) => w.map(x => csigmaMax(freq(H, x))),
    gain = gainsOf(g, G, K, L, S, T, WS, WT);
  // the other loops first: the samples of the step responses follow the fastest oscillation of every closed loop
  const other = otherLoops(st, G, K),
    N = samples(st.tEnd, [poles, ...other.loops.map(l => l.poles), ...(other.gerrLoop?.poles ?? [])].flat()),
    step = stable ? stepResponse(ref(T), st.tEnd, N) : null,
    us = stable ? stepResponse(ref(KS), st.tEnd, N).y : null,
    { variants, gerr } = variantsOf(other, ref, g, st.tEnd, N);
  // L(jω) on a finer grid than the gains, so that the loops of the Nyquist plot near a resonance stay smooth
  const siso = L.m === 1 && L.p === 1,
    Lw = siso ? logspace(a, b, 2000).map(x => freq(L, x)) : [],
    set = setOfState(st, G),
    u = st.unc,
    perf = siso ? performance(G, K, WS, set.uncOn ? weightISS(u.wI) : WT, w) : null;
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
    unc: set.uncOn ? uncertainty(G, set.plantOf, set.ranges, u.n, u.delay, u.mode, u.wI, w) : null,
    robust: set.uncOn ? robustStability(G, K, u.wI, w, set.plantOf, set.ranges, u.n, u.delay) : null,
    interval: intervalOf(st),
    specs: specsOf(st, G, K, N, set.plants, perf, Fr),
    compare: compareOf(st, G, siso ? set.plants : st.gerr.on ? gerrCorners(G, st.gerr.where, st.gerr.e) : null, N),
    perf,
    variants,
    gerr,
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
    disc: discOf(st, G, K, set.plants),
    hlsGain: hls ? { Ls: g(hls.Gs), L: gain.L } : null,
    mix: mixedSensitivity(gain, KS, WS, WT, weightU(st.w), G, w),
    norms: normsOf(st, G, { S, T, KS }, stable),
    error,
  };
}
