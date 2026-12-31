// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The fields of the settings, and reading a saved or linked state =================
   SETTING_FIELDS is the one table of the plain settings: each by its path in State ('tEnd', 'lmides.rho') with its
   kind and the values it takes (a number or a whole number within its limits, on/off, one of a list of values, a
   name or a text). readState() makes the settings from an object saved in the browser, opened from a file or given
   by a link: over the defaults (060-state.ts) it keeps every field of the right kind within its limits and leaves out
   the rest, so that an old, edited or broken file still opens; the settings that are more than a value (the plant
   and its parameters, lists, the designs kept, the panels: SPECIAL_SETTINGS) are read below it. The inputs of the
   page take their limits and values from the same table (fieldNumber, fieldSelect and fieldCheck of
   422-settings-events.ts). A new setting: its field in State, its default (060-state.ts) and its entry here
   (tests/settings-read.test.ts checks that every setting has one). */
import { MODELS, PID_PARAMS, SHAPE_PARAMS, WEIGHT_PARAMS, type Param } from './050-models.ts';
import { enteredPlant, isPlant } from './051-entered-plant.ts';
import { PANEL_IDS, renamedPanels } from './057-panels.ts';
import { CARD_KEYS, CTRL_KINDS, MAX_FACTORS, MAX_RANGES, NORM_SYSTEMS, TASK_KINDS } from './059-kinds.ts';
import { QUIZ_KINDS } from './052-quiz-kinds.ts';
import { DIST_NAMES, REF_NAMES } from './056-signal-kinds.ts';
import { defaultState, type Design, designOf, MAX_COEFFS, MAX_DESIGNS, RED_METHODS, type State } from './060-state.ts';

/** The kind of a field and the values it takes: a number within [lo, hi] (above: greater than lo), a whole number,
 *  on/off, one of a list of values, a name (letters, digits and _; empty when empty is true) or a text */
export type FieldKind =
  | { kind: 'number'; lo: number; hi: number; above?: boolean }
  | { kind: 'whole'; lo: number; hi: number }
  | { kind: 'flag' }
  | { kind: 'choice'; values: readonly string[] }
  | { kind: 'name'; empty?: boolean }
  | { kind: 'text'; max: number };
const flag: FieldKind = { kind: 'flag' },
  num = (lo: number, hi: number): FieldKind => ({ kind: 'number', lo, hi }),
  // a positive number up to hi
  positive = (hi = 1e6): FieldKind => ({ kind: 'number', lo: 0, hi, above: true }),
  whole = (lo: number, hi: number): FieldKind => ({ kind: 'whole', lo, hi }),
  choice = (values: readonly string[]): FieldKind => ({ kind: 'choice', values }),
  name: FieldKind = { kind: 'name' },
  // the intensity of a noise and the weight of u
  intensity = num(1e-12, 1e12),
  weightU = num(1e-9, 1e9),
  // the number of an exercise or a design task
  serial = whole(1, 9999);

/** The plain settings, by their paths in State */
export const SETTING_FIELDS = {
  // the controller and the time
  ctrl: choice(CTRL_KINDS),
  align: flag,
  gammaFactor: num(0.5, 100),
  tEnd: positive(1e4),
  'pre.wf': num(0, 1e6),
  'pre.order': whole(1, 2),
  'red.order': whole(0, 100),
  'disc.Ts': num(0, 1e4),
  'disc.method': choice(['zoh', 'tustin']),
  // a parameter varied by factors
  'vary.on': flag,
  'vary.key': name,
  // the panel Norms and singular values
  'norm.sys': choice(NORM_SYSTEMS),
  'norm.w0': positive(1e7),
  'norm.theta': num(-360, 360),
  // the set of plants and its weight
  'unc.on': flag,
  'unc.mode': choice(['mult', 'add']),
  'unc.n': whole(2, 9),
  'unc.delay': num(0, 1e4),
  'unc.wI.r0': positive(),
  'unc.wI.rinf': positive(),
  'unc.wI.tau': positive(),
  // the uncertain real parameters: the plane, robust performance, the unmodelled dynamics, D–K iteration
  'upar.x': { kind: 'name', empty: true },
  'upar.y': { kind: 'name', empty: true },
  'upar.rp': flag,
  'upar.unmod': flag,
  'upar.dk.order': whole(0, 4),
  'upar.dk.iter': whole(1, 8),
  // the LMI of two variables, the analysis and the design with LMIs
  'lmi.ex': choice(['schur', 'lyap', 'custom']),
  'lmi.A': { kind: 'text', max: 400 },
  'lmian.sys': choice(['T', 'S', 'KS']),
  'lmides.obj': choice(['hinf', 'h2']),
  'lmides.rho': num(1e-6, 1e6),
  'lmides.alpha': num(0, 1e6),
  'lmides.zeta': num(0, 0.99),
  'lmides.robust': flag,
  // H2 control and the Kalman filter, LQG and loop transfer recovery
  'h2kf.W': intensity,
  'h2kf.V': intensity,
  'h2kf.rho': weightU,
  'h2kf.loop': choice(['est', 'lqg']),
  'h2kf.state': whole(0, 20),
  'h2kf.seed': whole(0, 1e9),
  'lqg.W': intensity,
  'lqg.V': intensity,
  'lqg.rho': weightU,
  // gain scheduling and LPV (w: the input of the disturbance, −1 with u)
  'lpv.key': name,
  'lpv.r': num(1, 95),
  'lpv.rho': num(1e-6, 1e6),
  'lpv.w': whole(-1, 20),
  'lpv.period': num(1e-3, 1e4),
  // controller reduction and sampled-data control
  'kred.source': choice(['dk', 'ctrl']),
  'kred.method': choice(RED_METHODS),
  'kred.order': whole(1, 100),
  'sdata.h': num(1e-4, 10),
  'sdata.N': whole(1, 16),
  'sdata.wr': num(1e-3, 1e4),
  'sdata.sweep': flag,
  // the design specifications
  'spec.os': num(0, 1e6),
  'spec.ts': num(0, 1e6),
  'spec.umax': num(0, 1e6),
  'spec.np': flag,
  'spec.rs': flag,
  'spec.rp': flag,
  'spec.set': flag,
  // the gain errors, the interval polynomial, the comparison
  'gerr.on': flag,
  'gerr.where': choice(['input', 'output']),
  'kh.wmax': positive(),
  'compare.sat': num(0, 1e6),
  // the reference, the disturbance, the noise and the saturation
  'ref.kind': choice(Object.keys(REF_NAMES)),
  'ref.amp': num(-1e6, 1e6),
  'ref.freq': num(1e-6, 1e6),
  'dist.kind': choice(Object.keys(DIST_NAMES)),
  'dist.where': choice(['input', 'output']),
  'dist.ch': whole(0, 3),
  'dist.amp': num(-1e6, 1e6),
  'dist.t0': num(0, 1e4),
  'dist.freq': num(1e-6, 1e6),
  noise: num(0, 1e6),
  'sat.on': flag,
  'sat.max': num(1e-9, 1e9),
  // the design task, the exercise, the section of the settings, the mode of the block diagram
  'task.kind': choice(TASK_KINDS),
  'task.n': serial,
  'quiz.kind': choice(QUIZ_KINDS),
  'quiz.n': serial,
  card: choice(CARD_KEYS),
  'block.mode': choice(['loop', 'plant']),
} satisfies Record<string, FieldKind>;
export type SettingPath = keyof typeof SETTING_FIELDS;
/** The settings that are more than a value, read by readState itself (tests/settings-read.test.ts) */
export const SPECIAL_SETTINGS = [
  'plant',
  'entered',
  'p',
  'pid',
  'shape',
  'w',
  'vary.factors',
  'x0',
  'unc.ranges',
  'upar.pct',
  'lmi.F',
  'lmi.c',
  'lmi.range',
  'lqg.q',
  'gerr.e',
  'kh.lo',
  'kh.hi',
  'compare.items',
  'panels',
] as const;

/** Whether a field takes a value */
export function takes(f: FieldKind, v: unknown): boolean {
  switch (f.kind) {
    case 'number':
      return typeof v === 'number' && Number.isFinite(v) && (f.above ? v > f.lo : v >= f.lo) && v <= f.hi;
    case 'whole':
      return Number.isInteger(v) && (v as number) >= f.lo && (v as number) <= f.hi;
    case 'flag':
      return typeof v === 'boolean';
    case 'choice':
      return typeof v === 'string' && f.values.includes(v);
    case 'name':
      return typeof v === 'string' && (f.empty ? /^\w{0,20}$/ : /^\w{1,20}$/).test(v);
    case 'text':
      return typeof v === 'string' && v.length <= f.max;
  }
}
/** The value at a path of an object (undefined when it has none) */
export function valueAt(o: unknown, path: string): unknown {
  let v = o;
  for (const k of path.split('.')) v = v && typeof v === 'object' ? (v as Record<string, unknown>)[k] : undefined;
  return v;
}
/** Puts a value at a path of the settings */
export function putAt(st: object, path: string, v: unknown) {
  const ks = path.split('.'),
    last = ks.pop()!;
  let o = st as Record<string, unknown>;
  for (const k of ks) o = o[k] as Record<string, unknown>;
  o[last] = v;
}
// puts every field of the object that its field takes into st (those whose paths pass the filter)
function readFields(o: Record<string, unknown>, st: object, keep: (path: string) => boolean = () => true) {
  for (const [path, f] of Object.entries(SETTING_FIELDS) as [string, FieldKind][]) {
    const v = valueAt(o, path);
    if (keep(path) && takes(f, v)) putAt(st, path, v);
  }
}

// a number of a parameter, if valid
const valid = (p: Param, x: unknown): x is number =>
  typeof x === 'number' && Number.isFinite(x) && x >= p.min && x <= p.max;
function readParams(ps: Param[], src: unknown, into: Record<string, number>) {
  if (!src || typeof src !== 'object') return;
  const o = src as Record<string, unknown>;
  for (const p of ps) if (valid(p, o[p.key])) into[p.key] = o[p.key] as number;
}

// an object of a saved or linked state, or null
const objectOf = (x: unknown): Record<string, unknown> | null =>
  x && typeof x === 'object' ? (x as Record<string, unknown>) : null;
// a finite number within [lo, hi]
const within = (x: unknown, lo: number, hi: number): x is number =>
  typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi;
// a positive finite number up to max
const positiveNum = (x: unknown, max = 1e6): x is number =>
  typeof x === 'number' && Number.isFinite(x) && x > 0 && x <= max;

// the lists and the tables of the sections: the factors of the varied parameter, the initial states of the physical
// models, the ranges of the set of plants, the percentages of the uncertain parameters, the matrices of the LMI of
// two variables, the recovery parameters q, the gain errors and the interval polynomial
function readLists(o: Record<string, unknown>, st: State) {
  const vary = objectOf(o.vary);
  if (vary && Array.isArray(vary.factors)) {
    const f = vary.factors.filter(x => positiveNum(x)).slice(0, MAX_FACTORS);
    if (f.length) st.vary.factors = f as number[];
  }
  const x0 = objectOf(o.x0);
  if (x0) readX0(x0, st);
  const unc = objectOf(o.unc);
  if (unc && Array.isArray(unc.ranges)) st.unc.ranges = readRanges(unc.ranges);
  const pct = objectOf(objectOf(o.upar)?.pct);
  if (pct) readPct(pct, st);
  const lmi = objectOf(o.lmi);
  if (lmi) readLmi(lmi, st);
  const q = objectOf(o.lqg)?.q;
  if (Array.isArray(q) && q.length >= 1 && q.length <= 5 && q.every(x => within(x, 0, 1e8))) st.lqg.q = q.slice();
  const e = objectOf(o.gerr)?.e;
  if (Array.isArray(e) && e.length >= 1 && e.length <= 4 && e.every(x => within(x, -1, 100) && x > -1))
    st.gerr.e = e.slice();
  const kh = objectOf(o.kh);
  const coeffs = (a: unknown): a is number[] =>
    Array.isArray(a) && a.length >= 2 && a.length <= MAX_COEFFS && a.every(x => within(x, -1e9, 1e9));
  if (kh && coeffs(kh.lo) && coeffs(kh.hi) && kh.lo.length === kh.hi.length) {
    st.kh.lo = kh.lo.slice();
    st.kh.hi = kh.hi.slice();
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
// the ranges of factors of the set of plants (up to MAX_RANGES, each low to high)
const readRanges = (ranges: unknown[]) =>
  ranges
    .filter(
      (r): r is { key: string; lo: number; hi: number } =>
        !!r &&
        typeof r === 'object' &&
        typeof (r as { key: unknown }).key === 'string' &&
        /^\w{1,20}$/.test((r as { key: string }).key) &&
        positiveNum((r as { lo: unknown }).lo) &&
        positiveNum((r as { hi: unknown }).hi),
    )
    .slice(0, MAX_RANGES)
    .map(r => ({ key: r.key, lo: Math.min(r.lo, r.hi), hi: Math.max(r.lo, r.hi) }));
// the percentages of the uncertain parameters of each plant (0 to 99)
function readPct(pct: Record<string, unknown>, st: State) {
  for (const [plant, x] of Object.entries(pct)) {
    const o = objectOf(x);
    if (!/^\w{1,20}$/.test(plant) || !o) continue;
    st.upar.pct[plant] = Object.fromEntries(
      Object.entries(o).filter(([k, y]) => /^\w{1,20}$/.test(k) && within(y, 0, 99)),
    ) as Record<string, number>;
  }
}
// the matrices F₀, F₁, F₂ of the custom LMI, its cost and the range of the plane
function readLmi(o: Record<string, unknown>, st: State) {
  if (Array.isArray(o.F) && o.F.length === 3 && o.F.every(t => typeof t === 'string' && t.length <= 1000))
    st.lmi.F = (o.F as string[]).slice();
  const nums = (a: unknown, n: number): a is number[] =>
    Array.isArray(a) && a.length === n && a.every(x => within(x, -1e6, 1e6));
  if (nums(o.c, 2)) st.lmi.c = o.c.slice();
  if (nums(o.range, 4) && o.range[0] < o.range[1] && o.range[2] < o.range[3]) st.lmi.range = o.range.slice();
}
// the settings of a controller (those of a design kept for comparison), with its parameters
const DESIGN_FIELD = /^(ctrl|align|gammaFactor|pre\.|red\.)/;
function readController(o: Record<string, unknown>, x: Design | State) {
  readFields(o, x, path => DESIGN_FIELD.test(path));
  readParams(PID_PARAMS, o.pid, x.pid);
  readParams(SHAPE_PARAMS, o.shape, x.shape);
  readParams(WEIGHT_PARAMS, o.w, x.w);
}
// the designs kept for comparison
function readDesigns(items: unknown[]): Design[] {
  return items
    .map(objectOf)
    .filter((d): d is Record<string, unknown> => !!d)
    .slice(0, MAX_DESIGNS)
    .map(d => {
      const x = designOf(defaultState(), typeof d.name === 'string' ? d.name.slice(0, 40) : '');
      readController(d, x);
      return x;
    });
}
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
/** A state from a saved or linked object: every valid value of it over the defaults */
export function readState(src: unknown): State {
  const st = defaultState(),
    o = objectOf(src);
  if (!o) return st;
  if (isPlant(o.plant)) st.plant = o.plant;
  readEntered(o.entered, st);
  const ps = objectOf(o.p);
  if (ps) for (const [k, m] of Object.entries(MODELS)) readParams(m.params, ps[k], st.p[k]);
  readFields(o, st);
  readController(o, st);
  readLists(o, st);
  const items = objectOf(o.compare)?.items;
  if (Array.isArray(items)) st.compare.items = readDesigns(items);
  // the panels shown: a list of them (names of earlier versions renamed), or 'all' as the links of the textbook give
  if (o.panels === 'all') st.panels = [...PANEL_IDS];
  else if (Array.isArray(o.panels))
    st.panels = PANEL_IDS.filter(id => renamedPanels(o.panels as unknown[]).includes(id));
  return st;
}
