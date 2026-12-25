// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings S =================
   Everything the results depend on, in one object that the page edits, saves (localStorage), and writes into a link
   (080). readState() checks a saved or linked object and keeps only valid values. */
import {
  defaults,
  isModel,
  MODELS,
  PID_PARAMS,
  SHAPE_PARAMS,
  WEIGHT_PARAMS,
  type ModelKey,
  type Param,
} from './050-models.ts';
import { FIRST_PANELS, PANEL_IDS, type PanelId } from './057-panels.ts';

/** The most parameters of the set of plants */
export const MAX_RANGES = 2;
/** The most factors of a varied parameter */
export const MAX_FACTORS = 8;
/** The sections of the settings (the cards; one shown at a time, chosen in the menu System setup) */
export const CARD_KEYS = ['plant', 'controller', 'uncertainty', 'spec', 'interval', 'simulation'] as const;
export type CardKey = (typeof CARD_KEYS)[number];
/** The systems whose norms the panel Norms and singular values shows */
export const NORM_SYSTEMS = ['G', 'L', 'S', 'T', 'KS', 'SI', 'TI'] as const;
export type NormSys = (typeof NORM_SYSTEMS)[number];
/** The kinds of design task (060 keeps the kind and number; 092 makes the task) */
export const TASK_KINDS = ['none', 'twoinertia', 'lagdelay'] as const;
export type TaskKind = (typeof TASK_KINDS)[number];
/** The kinds of controller */
export const CTRL_KINDS = ['pid', 'mixsyn', 'decouple', 'shape', 'hinfls'] as const;
export type CtrlKind = (typeof CTRL_KINDS)[number];

export interface State {
  plant: ModelKey;
  /** the parameters of each plant, by plant */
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
  /** the panels shown (the menus Plots to show and Analysis and design) */
  panels: PanelId[];
  /** the section of the settings shown */
  card: CardKey;
  /** the panel Block diagram: the control system ('loop') or the generalized plant P with the controller ('plant') */
  block: { mode: 'loop' | 'plant' };
}
/** A design kept for comparison: the settings that make its controller and prefilter */
export interface Design {
  name: string;
  ctrl: CtrlKind;
  pid: Record<string, number>;
  shape: Record<string, number>;
  align: boolean;
  w: Record<string, number>;
  gammaFactor: number;
  pre: { wf: number; order: number };
  red: { order: number };
}
/** The most designs kept for comparison */
export const MAX_DESIGNS = 4;
/** The design of a state (to keep it for comparison) */
export const designOf = (st: State, name: string): Design =>
  structuredClone({
    name,
    ctrl: st.ctrl,
    pid: st.pid,
    shape: st.shape,
    align: st.align,
    w: st.w,
    gammaFactor: st.gammaFactor,
    pre: st.pre,
    red: st.red,
  });
/** The most coefficients of an interval polynomial */
export const MAX_COEFFS = 9;

export function defaultState(): State {
  return {
    plant: 'twoMotor',
    p: Object.fromEntries(Object.entries(MODELS).map(([k, m]) => [k, defaults(m.params)])),
    ctrl: 'mixsyn',
    pid: defaults(PID_PARAMS),
    shape: defaults(SHAPE_PARAMS),
    align: false,
    w: defaults(WEIGHT_PARAMS),
    gammaFactor: 1.1,
    tEnd: 1,
    vary: { on: false, key: 'JL', factors: [0.5, 2] },
    norm: { sys: 'G', w0: 1, theta: 0 },
    unc: {
      on: false,
      mode: 'mult',
      ranges: [{ key: 'JL', lo: 0.5, hi: 2 }],
      n: 5,
      delay: 0,
      wI: { r0: 0.1, rinf: 2, tau: 0.05 },
    },
    spec: { os: 0, ts: 0, umax: 0, np: false, rs: false, rp: false, set: false },
    gerr: { on: false, where: 'input', e: [0.2, -0.2] },
    kh: { lo: [1, 3, 2, 1], hi: [2, 5, 4, 1], wmax: 3 },
    pre: { wf: 0, order: 1 },
    compare: { items: [], sat: 0 },
    red: { order: 0 },
    disc: { Ts: 0, method: 'tustin' },
    task: { kind: 'none', n: 1 },
    panels: [...FIRST_PANELS],
    card: 'plant',
    block: { mode: 'loop' },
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

/** A state from a saved or linked object: every valid value of it over the defaults */
export function readState(src: unknown): State {
  const st = defaultState();
  if (!src || typeof src !== 'object') return st;
  const o = src as Record<string, unknown>;
  if (isModel(o.plant)) st.plant = o.plant;
  if (o.p && typeof o.p === 'object')
    for (const [k, m] of Object.entries(MODELS)) readParams(m.params, (o.p as Record<string, unknown>)[k], st.p[k]);
  if (CTRL_KINDS.includes(o.ctrl as CtrlKind)) st.ctrl = o.ctrl as CtrlKind;
  readParams(PID_PARAMS, o.pid, st.pid);
  readParams(SHAPE_PARAMS, o.shape, st.shape);
  if (typeof o.align === 'boolean') st.align = o.align;
  readParams(WEIGHT_PARAMS, o.w, st.w);
  if (typeof o.gammaFactor === 'number' && o.gammaFactor >= 0.5 && o.gammaFactor <= 100) st.gammaFactor = o.gammaFactor;
  if (typeof o.tEnd === 'number' && o.tEnd > 0 && o.tEnd <= 1e4) st.tEnd = o.tEnd;
  if (o.vary && typeof o.vary === 'object') {
    const v = o.vary as Record<string, unknown>;
    if (typeof v.on === 'boolean') st.vary.on = v.on;
    if (typeof v.key === 'string' && /^\w{1,20}$/.test(v.key)) st.vary.key = v.key;
    if (Array.isArray(v.factors)) {
      const f = v.factors
        .filter(x => typeof x === 'number' && Number.isFinite(x) && x > 0 && x <= 1e6)
        .slice(0, MAX_FACTORS);
      if (f.length) st.vary.factors = f as number[];
    }
  }
  if (o.norm && typeof o.norm === 'object') {
    const n = o.norm as Record<string, unknown>;
    if (NORM_SYSTEMS.includes(n.sys as NormSys)) st.norm.sys = n.sys as NormSys;
    if (typeof n.w0 === 'number' && n.w0 > 0 && n.w0 <= 1e7) st.norm.w0 = n.w0;
    if (typeof n.theta === 'number' && Number.isFinite(n.theta) && Math.abs(n.theta) <= 360) st.norm.theta = n.theta;
  }
  if (o.unc && typeof o.unc === 'object') {
    const u = o.unc as Record<string, unknown>,
      pos = (x: unknown, max = 1e6): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0 && x <= max;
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
            pos(r.lo) &&
            pos(r.hi),
        )
        .slice(0, MAX_RANGES)
        .map(r => ({ key: r.key, lo: Math.min(r.lo, r.hi), hi: Math.max(r.lo, r.hi) }));
    if (typeof u.n === 'number' && Number.isInteger(u.n) && u.n >= 2 && u.n <= 9) st.unc.n = u.n;
    if (typeof u.delay === 'number' && u.delay >= 0 && u.delay <= 1e4) st.unc.delay = u.delay;
    if (u.wI && typeof u.wI === 'object') {
      const wi = u.wI as Record<string, unknown>;
      if (pos(wi.r0)) st.unc.wI.r0 = wi.r0;
      if (pos(wi.rinf)) st.unc.wI.rinf = wi.rinf;
      if (pos(wi.tau)) st.unc.wI.tau = wi.tau;
    }
  }
  if (o.spec && typeof o.spec === 'object') {
    const sp = o.spec as Record<string, unknown>;
    for (const k of ['os', 'ts', 'umax'] as const) {
      const v = sp[k];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1e6) st.spec[k] = v;
    }
    for (const k of ['np', 'rs', 'rp', 'set'] as const) if (typeof sp[k] === 'boolean') st.spec[k] = sp[k] as boolean;
  }
  if (o.gerr && typeof o.gerr === 'object') {
    const g = o.gerr as Record<string, unknown>;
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
  if (o.kh && typeof o.kh === 'object') {
    const k = o.kh as Record<string, unknown>,
      coeffs = (a: unknown): a is number[] =>
        Array.isArray(a) &&
        a.length >= 2 &&
        a.length <= MAX_COEFFS &&
        a.every(x => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= 1e9);
    if (coeffs(k.lo) && coeffs(k.hi) && k.lo.length === k.hi.length) {
      st.kh.lo = k.lo.slice();
      st.kh.hi = k.hi.slice();
    }
    if (typeof k.wmax === 'number' && k.wmax > 0 && k.wmax <= 1e6) st.kh.wmax = k.wmax;
  }
  if (o.pre && typeof o.pre === 'object') readPre(o.pre, st.pre);
  if (o.compare && typeof o.compare === 'object') {
    const c = o.compare as Record<string, unknown>;
    if (typeof c.sat === 'number' && Number.isFinite(c.sat) && c.sat >= 0 && c.sat <= 1e6) st.compare.sat = c.sat;
    if (Array.isArray(c.items))
      st.compare.items = c.items
        .filter((d): d is Record<string, unknown> => !!d && typeof d === 'object')
        .slice(0, MAX_DESIGNS)
        .map(d => {
          const base = defaultState(),
            x: Design = designOf(base, typeof d.name === 'string' ? d.name.slice(0, 40) : '');
          if (CTRL_KINDS.includes(d.ctrl as CtrlKind)) x.ctrl = d.ctrl as CtrlKind;
          readParams(PID_PARAMS, d.pid, x.pid);
          readParams(SHAPE_PARAMS, d.shape, x.shape);
          if (typeof d.align === 'boolean') x.align = d.align;
          readParams(WEIGHT_PARAMS, d.w, x.w);
          if (typeof d.gammaFactor === 'number' && d.gammaFactor >= 0.5 && d.gammaFactor <= 100)
            x.gammaFactor = d.gammaFactor;
          readPre(d.pre, x.pre);
          const ro = (d.red as Record<string, unknown> | undefined)?.order;
          if (typeof ro === 'number' && Number.isInteger(ro) && ro >= 0 && ro <= 100) x.red.order = ro;
          return x;
        });
  }
  if (o.red && typeof o.red === 'object') {
    const r = (o.red as Record<string, unknown>).order;
    if (typeof r === 'number' && Number.isInteger(r) && r >= 0 && r <= 100) st.red.order = r;
  }
  if (o.disc && typeof o.disc === 'object') {
    const d = o.disc as Record<string, unknown>;
    if (typeof d.Ts === 'number' && Number.isFinite(d.Ts) && d.Ts >= 0 && d.Ts <= 1e4) st.disc.Ts = d.Ts;
    if (d.method === 'zoh' || d.method === 'tustin') st.disc.method = d.method;
  }
  if (o.task && typeof o.task === 'object') {
    const t = o.task as Record<string, unknown>;
    if (TASK_KINDS.includes(t.kind as TaskKind)) st.task.kind = t.kind as TaskKind;
    if (typeof t.n === 'number' && Number.isInteger(t.n) && t.n >= 1 && t.n <= 9999) st.task.n = t.n;
  }
  // the panels shown: a list of them, or 'all' (as the links of the textbook give)
  if (o.panels === 'all') st.panels = [...PANEL_IDS];
  else if (Array.isArray(o.panels)) st.panels = PANEL_IDS.filter(id => (o.panels as unknown[]).includes(id));
  if (CARD_KEYS.includes(o.card as CardKey)) st.card = o.card as CardKey;
  const bm = (o.block as Record<string, unknown> | undefined)?.mode;
  if (bm === 'loop' || bm === 'plant') st.block.mode = bm;
  return st;
}
/** Copies a state into S */
export function setState(st: State) {
  Object.assign(S, structuredClone(st));
}
