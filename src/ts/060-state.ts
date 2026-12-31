// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings S =================
   Everything the results depend on, in one object that the page edits, saves (localStorage), and writes into a link
   (080): its type, its defaults and the settings of the page. A saved or linked object is read by readState()
   (061-read-state.ts), which keeps only valid values. */
import { defaults, MODELS, PID_PARAMS, SHAPE_PARAMS, WEIGHT_PARAMS } from './050-models.ts';
import { ENTERED_DEFAULTS, type EnteredTexts, type PlantKey } from './051-entered-plant.ts';
import { FIRST_PANELS, type PanelId } from './057-panels.ts';
import { type CardKey, type CtrlKind, type NormSys, type TaskKind } from './059-kinds.ts';
import { type QuizKind } from './052-quiz-kinds.ts';
import { type Signals } from './056-signal-kinds.ts';
import { LMI_RANGES, type LmiSettings } from './055-lmi-plane.ts';

// T: Balanced truncation
// T: Hankel norm approximation
// T: Coprime factors
// T: Weighted by the closed loop
/** The methods of controller reduction (105-reduction.ts), with their names */
export const RED_NAMES = {
  balanced: 'Balanced truncation',
  hankel: 'Hankel norm approximation',
  coprime: 'Coprime factors',
  weighted: 'Weighted by the closed loop',
};
export type RedMethod = keyof typeof RED_NAMES;
export const RED_METHODS = Object.keys(RED_NAMES) as RedMethod[];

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

/** Copies a state into S */
export function setState(st: State) {
  Object.assign(S, structuredClone(st));
}
