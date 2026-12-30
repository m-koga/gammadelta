// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings S =================
   Everything the results depend on, in one object that the page edits, saves (localStorage), and writes into a link
   (080). readState() checks a saved or linked object and keeps only valid values. */
import { defaults, MODELS, PID_PARAMS, SHAPE_PARAMS, WEIGHT_PARAMS, type Param } from './050-models.ts';
import { ENTERED_DEFAULTS, enteredPlant, type EnteredTexts, isPlant, type PlantKey } from './051-entered-plant.ts';
import { FIRST_PANELS, PANEL_IDS, type PanelId, renamedPanels } from './057-panels.ts';
import {
  CARD_KEYS,
  CTRL_KINDS,
  MAX_FACTORS,
  MAX_RANGES,
  NORM_SYSTEMS,
  TASK_KINDS,
  type CardKey,
  type CtrlKind,
  type NormSys,
  type TaskKind,
} from './059-kinds.ts';
import { QUIZ_KINDS, type QuizKind } from './052-quiz-kinds.ts';
import { DIST_NAMES, REF_NAMES, type DistKind, type RefKind, type Signals } from './056-signal-kinds.ts';
import { LMI_RANGES, type LmiSettings } from './055-lmi-plane.ts';

/** The methods of controller reduction (105-reduction.ts) */
export const RED_METHODS = ['balanced', 'hankel', 'coprime', 'weighted'] as const;
export type RedMethod = (typeof RED_METHODS)[number];

export interface State {
  /** the plant: an example (050) or one entered as a state-space model or as transfer functions (051) */
  plant: PlantKey;
  /** the texts of the entered plants (valid ones only) */
  entered: EnteredTexts;
  /** the parameters of each plant, by plant (none for an entered one) */
  p: Record<string, Record<string, number>>;
  ctrl: CtrlKind;
  pid: Record<string, number>;
  /** the compensator of classical loop shaping (050: SHAPE_PARAMS) */
  shape: Record<string, number>;
  /** the H∞ loop shaping of a multivariable plant: whether the shaping weight includes G(0)⁻¹ (W₁ = G(0)⁻¹ diag(W),
   *  the shaped plant aligned at low frequencies) */
  align: boolean;
  w: Record<string, number>;
  /** γ of the H∞ controller as a multiple of γ_opt (below 1: the test of a level without a controller) */
  gammaFactor: number;
  /** the end of the step response (s) */
  tEnd: number;
  /** a parameter of the plant varied by factors, with the controller of the nominal plant: on, the key of the
   *  parameter, the factors */
  vary: { on: boolean; key: string; factors: number[] };
  /** the initial state of each physical model (x1, x2, … in the order of its states, 050-models.ts; none: 0) */
  x0: Record<string, Record<string, number>>;
  /** the panel Norms and singular values: the system, the frequency of the SVD (rad/s), the input direction (deg) */
  norm: { sys: NormSys; w0: number; theta: number };
  /** the set of plants (087-uncertainty.ts): on, relative or additive errors, up to two parameters with their ranges of
   *  factors, the points of each range, the largest dead time (s), and the weight W_I */
  unc: {
    on: boolean;
    mode: 'mult' | 'add';
    ranges: { key: string; lo: number; hi: number }[];
    n: number;
    delay: number;
    wI: { r0: number; rinf: number; tau: number };
  };
  /** the uncertain real parameters (054-umodels.ts): the range of each parameter of each example plant as a
   *  percentage of its value (p = p₀(1 ± pct/100); 0 or none: certain); the two parameters of the panel Parameter
   *  plane ('' : the first two uncertain ones); robust performance in the panel Structured singular value μ; the order
   *  of the fits of D and the most iterations of the panel D–K iteration */
  upar: {
    pct: Record<string, Record<string, number>>;
    x: string;
    y: string;
    rp: boolean;
    dk: { order: number; iter: number };
    /** the dynamics left out of the model at the input, W_I Δ_I (W_I of the card Uncertainty of the plant) */
    unmod: boolean;
  };
  /** the panel Linear matrix inequalities (055-lmi-plane.ts): the example, A of the Lyapunov inequality, F₀, F₁, F₂
   *  of the custom LMI, the cost c and the range of the plane */
  lmi: LmiSettings;
  /** the panel Analysis with LMIs (100-lmi-analysis.ts): the loop function of the norms */
  lmian: { sys: 'T' | 'S' | 'KS' };
  /** the panel Design with LMIs (101-lmi-design.ts): the objective, the weight ρ of u, the decay rate α and the
   *  damping ζ of the poles (0: none), and whether K must serve every vertex of the box */
  lmides: { obj: 'hinf' | 'h2'; rho: number; alpha: number; zeta: number; robust: boolean };
  h2kf: { W: number; V: number; rho: number; loop: 'est' | 'lqg'; state: number; seed: number };
  lqg: { W: number; V: number; rho: number; q: number[] };
  lpv: { key: string; r: number; rho: number; w: number; period: number };
  /** controller reduction: the controller reduced (the best of D–K iteration, or that of the settings), the method
   *  and the order shown */
  kred: { source: 'dk' | 'ctrl'; method: RedMethod; order: number };
  /** sampled-data control: the sampling period h, the fast samples N of the lifting of the design, the bandwidth ω_r
   *  of the reference and whether the periods about h are swept */
  sdata: { h: number; N: number; wr: number; sweep: boolean };
  /** the design specifications (086): limits on the overshoot (%), the settling time (s) and the largest |u| of the
   *  step response (0: not required), the verdicts of nominal performance, robust stability and robust performance,
   *  and whether the limits of the response apply to every plant of the set too */
  spec: { os: number; ts: number; umax: number; np: boolean; rs: boolean; rp: boolean; set: boolean };
  /** gain errors of the plant for the simulation: on, at the input G(I + E) or at the output (I + E)G, and the
   *  relative errors of the channels E = diag(e) */
  gerr: { on: boolean; where: 'input' | 'output'; e: number[] };
  /** an interval polynomial (039, 088): the lower and upper bounds of its coefficients from a₀ upwards, and the
   *  largest frequency of its value sets (rad/s) */
  kh: { lo: number[]; hi: number[]; wmax: number };
  /** the prefilter of the reference (two degrees of freedom): F(s) = 1/(s/ω_F + 1)^order on every channel (ω_F = 0:
   *  none) */
  pre: { wf: number; order: number };
  /** the designs kept for the panel Comparison of designs (their controllers on the plant of the state), and the
   *  limit of |u| of their step responses (0: none) */
  compare: { items: Design[]; sat: number };
  /** the reduction of the controller by balanced truncation: the order kept (0: the full controller; for H∞ loop
   *  shaping the order of K∞) */
  red: { order: number };
  /** the digital implementation: the sampling period Ts (0: none) and the discretization of the controller (the
   *  plant is held over each period) */
  disc: { Ts: number; method: 'zoh' | 'tustin' };
  /** the design task: its kind ('none': no task) and number */
  task: { kind: TaskKind; n: number };
  /** the self-check exercise: its kind ('none': no exercise) and number (the same number, the same problem) */
  quiz: { kind: QuizKind; n: number };
  /** the panels shown (the menus Plots to show and Analysis and design) */
  panels: PanelId[];
  /** the section of the settings shown */
  card: CardKey;
  /** the panel Block diagram: the control system ('loop') or the generalized plant P with the controller ('plant') */
  block: { mode: 'loop' | 'plant' };
  /** the reference r₁ of the time response: its kind, amplitude and angular frequency (of a sine) */
  ref: Signals['ref'];
  /** the disturbance: its kind, where it enters (the input or the output of the plant), its channel (0, 1, …), its
   *  amplitude, start time and angular frequency */
  dist: Signals['dist'];
  /** the standard deviation of the noise added to every measured output (0: none) */
  noise: number;
  /** the saturation of the input of the plant: each |u_i| at most max (as LambdaPhi) */
  sat: { on: boolean; max: number };
}
/** The settings that make a controller and its prefilter (a design kept for comparison keeps them) */
const DESIGN_KEYS = ['ctrl', 'pid', 'shape', 'align', 'w', 'gammaFactor', 'pre', 'red'] as const;
/** A design kept for comparison: its name and the settings that make its controller and prefilter */
export type Design = Pick<State, (typeof DESIGN_KEYS)[number]> & { name: string };
/** The most designs kept for comparison */
export const MAX_DESIGNS = 4;
/** The design of a state (to keep it for comparison) */
export const designOf = (st: State, name: string): Design =>
  structuredClone({
    name,
    ...(Object.fromEntries(DESIGN_KEYS.map(k => [k, st[k]])) as Pick<State, (typeof DESIGN_KEYS)[number]>),
  });
/** The most coefficients of an interval polynomial */
export const MAX_COEFFS = 9;

export function defaultState(): State {
  return {
    plant: 'twoMotor',
    entered: { ...ENTERED_DEFAULTS },
    p: { ...Object.fromEntries(Object.entries(MODELS).map(([k, m]) => [k, defaults(m.params)])), ss: {}, tf: {} },
    ctrl: 'mixsyn',
    pid: defaults(PID_PARAMS),
    shape: defaults(SHAPE_PARAMS),
    align: false,
    w: defaults(WEIGHT_PARAMS),
    gammaFactor: 1.1,
    tEnd: 1,
    vary: { on: false, key: 'JL', factors: [0.5, 2] },
    x0: {},
    norm: { sys: 'G', w0: 1, theta: 0 },
    unc: {
      on: false,
      mode: 'mult',
      ranges: [{ key: 'JL', lo: 0.5, hi: 2 }],
      n: 5,
      delay: 0,
      wI: { r0: 0.1, rinf: 2, tau: 0.05 },
    },
    upar: {
      pct: {
        twoMotor: { JL: 5, k: 5, c: 20 },
        twoLoad: { JL: 5, k: 5, c: 20 },
        msd: { m: 15, k: 20 },
        lag: { K: 20, T: 20 },
      },
      x: '',
      y: '',
      rp: false,
      dk: { order: 1, iter: 3 },
      unmod: false,
    },
    lmi: {
      ex: 'schur',
      A: '[0 1; -2 -1]',
      F: ['[1 0 0; 0 1 0; 0 0 1]', '[0 1 0; 1 0 0; 0 0 0]', '[0 0 1; 0 0 0; 1 0 0]'],
      c: [1, 1],
      range: LMI_RANGES.schur.slice(),
    },
    lmian: { sys: 'T' },
    lmides: { obj: 'h2', rho: 0.1, alpha: 0, zeta: 0, robust: false },
    h2kf: { W: 0.01, V: 0.01, rho: 0.1, loop: 'est', state: 1, seed: 1 },
    lqg: { W: 0.01, V: 0.01, rho: 0.1, q: [0, 100, 10000] },
    lpv: { key: 'JL', r: 80, rho: 1, w: 1, period: 1 },
    kred: { source: 'ctrl', method: 'balanced', order: 3 },
    sdata: { h: 0.02, N: 4, wr: 20, sweep: false },
    spec: { os: 0, ts: 0, umax: 0, np: false, rs: false, rp: false, set: false },
    gerr: { on: false, where: 'input', e: [0.2, -0.2] },
    kh: { lo: [1, 3, 2, 1], hi: [2, 5, 4, 1], wmax: 3 },
    pre: { wf: 0, order: 1 },
    compare: { items: [], sat: 0 },
    red: { order: 0 },
    disc: { Ts: 0, method: 'tustin' },
    task: { kind: 'none', n: 1 },
    quiz: { kind: 'none', n: 1 },
    panels: [...FIRST_PANELS],
    card: 'plant',
    block: { mode: 'loop' },
    ref: { kind: 'step', amp: 1, freq: 1 },
    dist: { kind: 'none', where: 'input', ch: 0, amp: 1, t0: 1, freq: 1 },
    noise: 0,
    sat: { on: false, max: 1 },
  };
}
/** The settings of the page */
export const S: State = defaultState();

// a number of a parameter, if valid
const valid = (p: Param, x: unknown): x is number =>
  typeof x === 'number' && Number.isFinite(x) && x >= p.min && x <= p.max;
function readParams(ps: Param[], src: unknown, into: Record<string, number>) {
  if (!src || typeof src !== 'object') return;
  const o = src as Record<string, unknown>;
  for (const p of ps) if (valid(p, o[p.key])) into[p.key] = o[p.key] as number;
}

// the prefilter of a saved or linked object, if valid
function readPre(src: unknown, into: { wf: number; order: number }) {
  if (!src || typeof src !== 'object') return;
  const q = src as Record<string, unknown>;
  if (typeof q.wf === 'number' && Number.isFinite(q.wf) && q.wf >= 0 && q.wf <= 1e6) into.wf = q.wf;
  if (q.order === 1 || q.order === 2) into.order = q.order;
}

// an object of a saved or linked state, or null
const objectOf = (x: unknown): Record<string, unknown> | null =>
  x && typeof x === 'object' ? (x as Record<string, unknown>) : null;
// a finite number within [lo, hi]
const within = (x: unknown, lo: number, hi: number): x is number =>
  typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi;
// a positive finite number up to max
const positive = (x: unknown, max = 1e6): x is number =>
  typeof x === 'number' && Number.isFinite(x) && x > 0 && x <= max;
// an integer within [lo, hi]
const integer = (x: unknown, lo: number, hi: number): x is number => Number.isInteger(x) && within(x, lo, hi);

// the parameter varied by factors
function readVary(v: Record<string, unknown>, st: State) {
  if (typeof v.on === 'boolean') st.vary.on = v.on;
  if (typeof v.key === 'string' && /^\w{1,20}$/.test(v.key)) st.vary.key = v.key;
  if (Array.isArray(v.factors)) {
    const f = v.factors.filter(x => positive(x)).slice(0, MAX_FACTORS);
    if (f.length) st.vary.factors = f as number[];
  }
}
// the initial states of the physical models: x1, x2, … of each, finite numbers
function readX0(v: Record<string, unknown>, st: State) {
  for (const [plant, x] of Object.entries(v)) {
    const o = objectOf(x);
    if (!/^\w{1,20}$/.test(plant) || !o) continue;
    const kept = Object.fromEntries(Object.entries(o).filter(([k, y]) => /^x\d{1,2}$/.test(k) && within(y, -1e6, 1e6)));
    if (Object.keys(kept).length) st.x0[plant] = kept as Record<string, number>;
  }
}
// the system of the panel Norms and singular values
function readNorm(n: Record<string, unknown>, st: State) {
  if (NORM_SYSTEMS.includes(n.sys as NormSys)) st.norm.sys = n.sys as NormSys;
  if (typeof n.w0 === 'number' && n.w0 > 0 && n.w0 <= 1e7) st.norm.w0 = n.w0;
  if (within(n.theta, -360, 360)) st.norm.theta = n.theta;
}
// the set of plants and its weight
function readUnc(u: Record<string, unknown>, st: State) {
  if (typeof u.on === 'boolean') st.unc.on = u.on;
  if (u.mode === 'mult' || u.mode === 'add') st.unc.mode = u.mode;
  if (Array.isArray(u.ranges))
    st.unc.ranges = u.ranges
      .filter(
        (r): r is { key: string; lo: number; hi: number } =>
          !!r &&
          typeof r === 'object' &&
          typeof r.key === 'string' &&
          /^\w{1,20}$/.test(r.key) &&
          positive(r.lo) &&
          positive(r.hi),
      )
      .slice(0, MAX_RANGES)
      .map(r => ({ key: r.key, lo: Math.min(r.lo, r.hi), hi: Math.max(r.lo, r.hi) }));
  if (integer(u.n, 2, 9)) st.unc.n = u.n;
  if (typeof u.delay === 'number' && u.delay >= 0 && u.delay <= 1e4) st.unc.delay = u.delay;
  const wi = objectOf(u.wI);
  if (wi) for (const k of ['r0', 'rinf', 'tau'] as const) if (positive(wi[k])) st.unc.wI[k] = wi[k];
}
// the uncertain real parameters: the percentages of each plant (0 to 99), the parameters of the plane
function readUpar(u: Record<string, unknown>, st: State) {
  const pct = objectOf(u.pct);
  if (pct)
    for (const [plant, x] of Object.entries(pct)) {
      const o = objectOf(x);
      if (!/^\w{1,20}$/.test(plant) || !o) continue;
      st.upar.pct[plant] = Object.fromEntries(
        Object.entries(o).filter(([k, y]) => /^\w{1,20}$/.test(k) && within(y, 0, 99)),
      ) as Record<string, number>;
    }
  for (const k of ['x', 'y'] as const) if (typeof u[k] === 'string' && /^\w{0,20}$/.test(u[k])) st.upar[k] = u[k];
  if (typeof u.rp === 'boolean') st.upar.rp = u.rp;
  if (typeof u.unmod === 'boolean') st.upar.unmod = u.unmod;
  const dk = objectOf(u.dk);
  if (dk && integer(dk.order, 0, 4)) st.upar.dk.order = dk.order;
  if (dk && integer(dk.iter, 1, 8)) st.upar.dk.iter = dk.iter;
}
// the LMI of two variables: the example, the texts of its matrices, the cost and the range of the plane
function readLmi(o: Record<string, unknown>, st: State) {
  if (o.ex === 'schur' || o.ex === 'lyap' || o.ex === 'custom') st.lmi.ex = o.ex;
  if (typeof o.A === 'string' && o.A.length <= 400) st.lmi.A = o.A;
  if (Array.isArray(o.F) && o.F.length === 3 && o.F.every(t => typeof t === 'string' && t.length <= 1000))
    st.lmi.F = (o.F as string[]).slice();
  const nums = (a: unknown, n: number): a is number[] =>
    Array.isArray(a) && a.length === n && a.every(x => within(x, -1e6, 1e6));
  if (nums(o.c, 2)) st.lmi.c = o.c.slice();
  if (nums(o.range, 4) && o.range[0] < o.range[1] && o.range[2] < o.range[3]) st.lmi.range = o.range.slice();
}
// the design with LMIs: the objective, ρ, the region of the poles, and the robust design
function readLmides(o: Record<string, unknown>, st: State) {
  const d = st.lmides;
  if (o.obj === 'hinf' || o.obj === 'h2') d.obj = o.obj;
  if (within(o.rho, 1e-6, 1e6)) d.rho = o.rho;
  if (within(o.alpha, 0, 1e6)) d.alpha = o.alpha;
  if (within(o.zeta, 0, 0.99)) d.zeta = o.zeta;
  if (typeof o.robust === 'boolean') d.robust = o.robust;
}
// H2 control and the Kalman filter: the intensities of the noises, ρ, the loop, the state shown and the seed
function readH2kf(o: Record<string, unknown>, st: State) {
  const d = st.h2kf;
  if (within(o.W, 1e-12, 1e12)) d.W = o.W;
  if (within(o.V, 1e-12, 1e12)) d.V = o.V;
  if (within(o.rho, 1e-9, 1e9)) d.rho = o.rho;
  if (o.loop === 'est' || o.loop === 'lqg') d.loop = o.loop;
  if (within(o.state, 0, 20) && Number.isInteger(o.state)) d.state = o.state;
  if (within(o.seed, 0, 1e9) && Number.isInteger(o.seed)) d.seed = o.seed;
}
// LQG and loop transfer recovery: the intensities, ρ and the recovery parameters q (one to five, ≥ 0)
function readLqg(o: Record<string, unknown>, st: State) {
  const d = st.lqg;
  if (within(o.W, 1e-12, 1e12)) d.W = o.W;
  if (within(o.V, 1e-12, 1e12)) d.V = o.V;
  if (within(o.rho, 1e-9, 1e9)) d.rho = o.rho;
  if (Array.isArray(o.q) && o.q.length >= 1 && o.q.length <= 5 && o.q.every(x => within(x, 0, 1e8)))
    d.q = (o.q as number[]).slice();
}
// gain scheduling and LPV: the parameter, its range (%), ρ, the input of the disturbance (−1: with u) and the period
function readLpv(o: Record<string, unknown>, st: State) {
  const d = st.lpv;
  if (typeof o.key === 'string' && /^\w{1,20}$/.test(o.key)) d.key = o.key;
  if (within(o.r, 1, 95)) d.r = o.r;
  if (within(o.rho, 1e-6, 1e6)) d.rho = o.rho;
  if (within(o.w, -1, 20) && Number.isInteger(o.w)) d.w = o.w;
  if (within(o.period, 1e-3, 1e4)) d.period = o.period;
}
// controller reduction: the controller, the method and the order
function readKred(o: Record<string, unknown>, st: State) {
  const d = st.kred;
  if (o.source === 'dk' || o.source === 'ctrl') d.source = o.source;
  if (RED_METHODS.includes(o.method as RedMethod)) d.method = o.method as RedMethod;
  if (within(o.order, 1, 100) && Number.isInteger(o.order)) d.order = o.order;
}
// sampled-data control: the period, the fast samples, the bandwidth of the reference and the sweep
function readSdata(o: Record<string, unknown>, st: State) {
  const d = st.sdata;
  if (within(o.h, 1e-4, 10)) d.h = o.h;
  if (within(o.N, 1, 16) && Number.isInteger(o.N)) d.N = o.N;
  if (within(o.wr, 1e-3, 1e4)) d.wr = o.wr;
  if (typeof o.sweep === 'boolean') d.sweep = o.sweep;
}
// the design specifications
function readSpec(sp: Record<string, unknown>, st: State) {
  for (const k of ['os', 'ts', 'umax'] as const) if (within(sp[k], 0, 1e6)) st.spec[k] = sp[k] as number;
  for (const k of ['np', 'rs', 'rp', 'set'] as const) if (typeof sp[k] === 'boolean') st.spec[k] = sp[k] as boolean;
}
// the gain errors of the simulation
function readGerr(g: Record<string, unknown>, st: State) {
  if (typeof g.on === 'boolean') st.gerr.on = g.on;
  if (g.where === 'input' || g.where === 'output') st.gerr.where = g.where;
  if (
    Array.isArray(g.e) &&
    g.e.length >= 1 &&
    g.e.length <= 4 &&
    g.e.every(x => typeof x === 'number' && Number.isFinite(x) && x > -1 && x <= 100)
  )
    st.gerr.e = g.e.slice();
}
// the interval polynomial
function readKh(k: Record<string, unknown>, st: State) {
  const coeffs = (a: unknown): a is number[] =>
    Array.isArray(a) && a.length >= 2 && a.length <= MAX_COEFFS && a.every(x => within(x, -1e9, 1e9));
  if (coeffs(k.lo) && coeffs(k.hi) && k.lo.length === k.hi.length) {
    st.kh.lo = k.lo.slice();
    st.kh.hi = k.hi.slice();
  }
  if (typeof k.wmax === 'number' && k.wmax > 0 && k.wmax <= 1e6) st.kh.wmax = k.wmax;
}
// a design kept for comparison
function readDesign(d: Record<string, unknown>): Design {
  const x: Design = designOf(defaultState(), typeof d.name === 'string' ? d.name.slice(0, 40) : '');
  if (CTRL_KINDS.includes(d.ctrl as CtrlKind)) x.ctrl = d.ctrl as CtrlKind;
  readParams(PID_PARAMS, d.pid, x.pid);
  readParams(SHAPE_PARAMS, d.shape, x.shape);
  if (typeof d.align === 'boolean') x.align = d.align;
  readParams(WEIGHT_PARAMS, d.w, x.w);
  if (typeof d.gammaFactor === 'number' && d.gammaFactor >= 0.5 && d.gammaFactor <= 100) x.gammaFactor = d.gammaFactor;
  readPre(d.pre, x.pre);
  const ro = objectOf(d.red)?.order;
  if (integer(ro, 0, 100)) x.red.order = ro;
  return x;
}
// the designs kept for comparison and the limit of |u|
function readCompare(c: Record<string, unknown>, st: State) {
  if (within(c.sat, 0, 1e6)) st.compare.sat = c.sat;
  if (Array.isArray(c.items))
    st.compare.items = c.items
      .map(objectOf)
      .filter((d): d is Record<string, unknown> => !!d)
      .slice(0, MAX_DESIGNS)
      .map(readDesign);
}
// the reduction and the digital implementation
function readImpl(o: Record<string, unknown>, st: State) {
  const r = objectOf(o.red)?.order;
  if (integer(r, 0, 100)) st.red.order = r;
  const d = objectOf(o.disc);
  if (d && within(d.Ts, 0, 1e4)) st.disc.Ts = d.Ts;
  if (d && (d.method === 'zoh' || d.method === 'tustin')) st.disc.method = d.method;
}
// the design task, the self-check exercise, the panels shown (a list of them, or 'all' as the links of the textbook give), the section of the
// settings and the mode of the block diagram
function readView(o: Record<string, unknown>, st: State) {
  const t = objectOf(o.task);
  if (t && TASK_KINDS.includes(t.kind as TaskKind)) st.task.kind = t.kind as TaskKind;
  if (t && integer(t.n, 1, 9999)) st.task.n = t.n;
  const q = objectOf(o.quiz);
  if (q && QUIZ_KINDS.includes(q.kind as QuizKind)) st.quiz.kind = q.kind as QuizKind;
  if (q && integer(q.n, 1, 9999)) st.quiz.n = q.n;
  if (o.panels === 'all') st.panels = [...PANEL_IDS];
  else if (Array.isArray(o.panels))
    st.panels = PANEL_IDS.filter(id => renamedPanels(o.panels as unknown[]).includes(id));
  if (CARD_KEYS.includes(o.card as CardKey)) st.card = o.card as CardKey;
  const bm = objectOf(o.block)?.mode;
  if (bm === 'loop' || bm === 'plant') st.block.mode = bm;
}
// the sections of a state read by their readers
const SECTIONS: [key: string, read: (x: Record<string, unknown>, st: State) => void][] = [
  ['vary', readVary],
  ['x0', readX0],
  ['norm', readNorm],
  ['unc', readUnc],
  ['upar', readUpar],
  ['lmi', readLmi],
  ['lmides', readLmides],
  ['h2kf', readH2kf],
  ['lqg', readLqg],
  ['lpv', readLpv],
  ['kred', readKred],
  ['sdata', readSdata],
  [
    'lmian',
    (o, st) => {
      if (o.sys === 'T' || o.sys === 'S' || o.sys === 'KS') st.lmian.sys = o.sys;
    },
  ],
  ['spec', readSpec],
  ['gerr', readGerr],
  ['kh', readKh],
  ['compare', readCompare],
];

// the texts of the entered plants: those of each form kept when they make a plant together (else its defaults)
function readEntered(src: unknown, st: State) {
  const e = objectOf(src);
  if (!e) return;
  const t = { ...st.entered };
  for (const k of ['A', 'B', 'C', 'D', 'G'] as const)
    if (typeof e[k] === 'string' && (e[k] as string).length <= 4000) t[k] = e[k] as string;
  const ok = (kind: 'ss' | 'tf') => enteredPlant(kind, t).G !== null;
  if (ok('ss')) Object.assign(st.entered, { A: t.A, B: t.B, C: t.C, D: t.D });
  if (ok('tf')) st.entered.G = t.G;
}
// the reference, the disturbance, the noise and the saturation: each value kept when valid
function readSignals(o: Record<string, unknown>, st: State) {
  const r = objectOf(o.ref),
    d = objectOf(o.dist),
    finite = (x: unknown, lo: number, hi: number): x is number => typeof x === 'number' && x >= lo && x <= hi;
  if (r) {
    if (typeof r.kind === 'string' && r.kind in REF_NAMES) st.ref.kind = r.kind as RefKind;
    if (finite(r.amp, -1e6, 1e6)) st.ref.amp = r.amp;
    if (finite(r.freq, 1e-6, 1e6)) st.ref.freq = r.freq;
  }
  if (d) {
    if (typeof d.kind === 'string' && d.kind in DIST_NAMES) st.dist.kind = d.kind as DistKind;
    if (d.where === 'input' || d.where === 'output') st.dist.where = d.where;
    if (finite(d.ch, 0, 3) && Number.isInteger(d.ch)) st.dist.ch = d.ch;
    if (finite(d.amp, -1e6, 1e6)) st.dist.amp = d.amp;
    if (finite(d.t0, 0, 1e4)) st.dist.t0 = d.t0;
    if (finite(d.freq, 1e-6, 1e6)) st.dist.freq = d.freq;
  }
  if (finite(o.noise, 0, 1e6)) st.noise = o.noise;
  const sat = objectOf(o.sat);
  if (sat) {
    if (typeof sat.on === 'boolean') st.sat.on = sat.on;
    if (finite(sat.max, 1e-9, 1e9)) st.sat.max = sat.max;
  }
}
/** A state from a saved or linked object: every valid value of it over the defaults */
export function readState(src: unknown): State {
  const st = defaultState(),
    o = objectOf(src);
  if (!o) return st;
  if (isPlant(o.plant)) st.plant = o.plant;
  readEntered(o.entered, st);
  const ps = objectOf(o.p);
  if (ps) for (const [k, m] of Object.entries(MODELS)) readParams(m.params, ps[k], st.p[k]);
  if (CTRL_KINDS.includes(o.ctrl as CtrlKind)) st.ctrl = o.ctrl as CtrlKind;
  readParams(PID_PARAMS, o.pid, st.pid);
  readParams(SHAPE_PARAMS, o.shape, st.shape);
  if (typeof o.align === 'boolean') st.align = o.align;
  readParams(WEIGHT_PARAMS, o.w, st.w);
  if (typeof o.gammaFactor === 'number' && o.gammaFactor >= 0.5 && o.gammaFactor <= 100) st.gammaFactor = o.gammaFactor;
  if (typeof o.tEnd === 'number' && o.tEnd > 0 && o.tEnd <= 1e4) st.tEnd = o.tEnd;
  readPre(o.pre, st.pre);
  for (const [key, read] of SECTIONS) {
    const x = objectOf(o[key]);
    if (x) read(x, st);
  }
  readImpl(o, st);
  readView(o, st);
  readSignals(o, st);
  return st;
}
/** Copies a state into S */
export function setState(st: State) {
  Object.assign(S, structuredClone(st));
}
