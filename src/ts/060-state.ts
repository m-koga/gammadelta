// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings S =================
   Everything the results depend on, in one object that the page edits, saves (localStorage), and writes into a link
   (080). readState() checks a saved or linked object and keeps only valid values. */
import { defaults, isModel, MODELS, PID_PARAMS, WEIGHT_PARAMS, type ModelKey, type Param } from './050-models.ts';

/** The panels of the page, in their order */
export const PANEL_IDS = ['sens', 'loop', 'step', 'results'] as const;
export type PanelId = (typeof PANEL_IDS)[number];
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
  if (Array.isArray(o.panels)) st.panels = PANEL_IDS.filter(id => (o.panels as unknown[]).includes(id));
  return st;
}
/** Copies a state into S */
export function setState(st: State) {
  Object.assign(S, structuredClone(st));
}
