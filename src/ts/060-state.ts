// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings S =================
   Everything the results depend on, in one object that the page edits, saves (localStorage), and writes into a link
   (080). readState() checks a saved or linked object and keeps only valid values. */
import { defaults, isModel, MODELS, PID_PARAMS, WEIGHT_PARAMS, type ModelKey, type Param } from './050-models.ts';

/** The most factors of a varied parameter */
export const MAX_FACTORS = 8;
/** The panels of the page, in their order */
export const PANEL_IDS = ['sens', 'loop', 'nyquist', 'step', 'norms', 'results'] as const;
export type PanelId = (typeof PANEL_IDS)[number];
/** The systems whose norms the panel Norms and singular values shows */
export const NORM_SYSTEMS = ['G', 'L', 'S', 'T', 'KS'] as const;
export type NormSys = (typeof NORM_SYSTEMS)[number];
/** The kinds of controller */
export const CTRL_KINDS = ['pid', 'mixsyn'] as const;
export type CtrlKind = (typeof CTRL_KINDS)[number];

export interface State {
  plant: ModelKey;
  /** the parameters of each plant, by plant */
  p: Record<string, Record<string, number>>;
  ctrl: CtrlKind;
  pid: Record<string, number>;
  w: Record<string, number>;
  /** γ of the H∞ controller as a multiple of γ_opt (≥ 1) */
  gammaFactor: number;
  /** the end of the step response (s) */
  tEnd: number;
  /** a parameter of the plant varied by factors, with the controller of the nominal plant: on, the key of the
   *  parameter, the factors */
  vary: { on: boolean; key: string; factors: number[] };
  /** the panel Norms and singular values: the system, the frequency of the SVD (rad/s), the input direction (deg) */
  norm: { sys: NormSys; w0: number; theta: number };
  panels: PanelId[];
}

export function defaultState(): State {
  return {
    plant: 'twoMotor',
    p: Object.fromEntries(Object.entries(MODELS).map(([k, m]) => [k, defaults(m.params)])),
    ctrl: 'mixsyn',
    pid: defaults(PID_PARAMS),
    w: defaults(WEIGHT_PARAMS),
    gammaFactor: 1.1,
    tEnd: 1,
    vary: { on: false, key: 'JL', factors: [0.5, 2] },
    norm: { sys: 'G', w0: 1, theta: 0 },
    panels: [...PANEL_IDS],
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
  readParams(WEIGHT_PARAMS, o.w, st.w);
  if (typeof o.gammaFactor === 'number' && o.gammaFactor >= 1 && o.gammaFactor <= 100) st.gammaFactor = o.gammaFactor;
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
  if (Array.isArray(o.panels)) st.panels = PANEL_IDS.filter(id => (o.panels as unknown[]).includes(id));
  return st;
}
/** Copies a state into S */
export function setState(st: State) {
  Object.assign(S, structuredClone(st));
}
