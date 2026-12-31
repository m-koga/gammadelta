// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The fields of the settings, and reading a saved or linked state =================
   SETTING_FIELDS is the one table of the plain settings: each by its path in State ('tEnd', 'lmides.rho') with its
   kind and the values it takes (a number or a whole number within its limits, on/off, one of a table of values with
   their names, a name, a text, or a list of these). readState() makes the settings from an object saved in the browser, opened from a file or given
   by a link: over the defaults (060-state.ts) it keeps every field of the right kind within its limits and leaves out
   the rest, so that an old, edited or broken file still opens; the settings that are more than a value (the plant
   and its parameters, the tables of each plant, the designs kept, the panels: SPECIAL_SETTINGS) are read below it.
   The inputs of the page take their limits, values and the names of their choices from the same table (fieldNumber,
   fieldSelect, fieldCheck and fieldList of 422-settings-events.ts, fieldOptions of 420-settings.ts). A new setting: its field in State, its default (060-state.ts) and its entry here
   (tests/settings-read.test.ts checks that every setting has one). */
import { MODELS, PID_PARAMS, SHAPE_PARAMS, WEIGHT_PARAMS, type Param } from './050-models.ts';
import { enteredPlant, isPlant } from './051-entered-plant.ts';
import { PANEL_IDS, renamedPanels } from './057-panels.ts';
import { CARD_NAMES, CONTROLLERS, MAX_FACTORS, MAX_RANGES, NORM_NAMES, TASK_KINDS } from './059-kinds.ts';
import { QUIZ_KINDS } from './052-quiz-kinds.ts';
import { LMI_EXAMPLES } from './055-lmi-plane.ts';
import { DIST_NAMES, DIST_PLACES, REF_NAMES } from './056-signal-kinds.ts';
import { defaultState, type Design, designOf, MAX_COEFFS, MAX_DESIGNS, RED_NAMES, type State } from './060-state.ts';

/** The kind of a field and the values it takes: a number within [lo, hi] (above: greater than lo), a whole number,
 *  on/off, one of a table of values (with their English names, translated where they are shown), a name (letters,
 *  digits and _; empty when empty is true), a text, or a list of min to max items of a kind (ok: what the whole list
 *  must meet too; lenient: a saved list keeps its valid items, up to max) */
export type FieldKind =
  | { kind: 'number'; lo: number; hi: number; above?: boolean }
  | { kind: 'whole'; lo: number; hi: number }
  | { kind: 'flag' }
  | { kind: 'choice'; names: Readonly<Record<string, string>> }
  | { kind: 'name'; empty?: boolean }
  | { kind: 'text'; max: number }
  | { kind: 'list'; item: FieldKind; min: number; max: number; ok?: (a: number[]) => boolean; lenient?: boolean };
const flag: FieldKind = { kind: 'flag' },
  num = (lo: number, hi: number): FieldKind => ({ kind: 'number', lo, hi }),
  // a positive number up to hi
  positive = (hi = 1e6): FieldKind => ({ kind: 'number', lo: 0, hi, above: true }),
  whole = (lo: number, hi: number): FieldKind => ({ kind: 'whole', lo, hi }),
  choice = (names: Readonly<Record<string, string>>): FieldKind => ({ kind: 'choice', names }),
  // a choice of kinds whose names are given where they are shown (the design tasks and the exercises)
  listed = (kinds: readonly string[]) => choice(Object.fromEntries(kinds.map(k => [k, k]))),
  list = (item: FieldKind, min: number, max: number, more: { ok?: (a: number[]) => boolean; lenient?: boolean } = {}) =>
    ({ kind: 'list', item, min, max, ...more }) as FieldKind,
  name: FieldKind = { kind: 'name' },
  // the intensity of a noise and the weight of u
  intensity = num(1e-12, 1e12),
  weightU = num(1e-9, 1e9),
  // the number of an exercise or a design task
  serial = whole(1, 9999),
  // a coefficient of the interval polynomial
  coeffs = list(num(-1e9, 1e9), 2, MAX_COEFFS);

// T: At the input G(I + E)
// T: At the output (I + E)G
// T: Relative (multiplicative)
// T: Additive
// T: complementary sensitivity T
// T: sensitivity S
// T: KS (from r to u)
// T: Estimation (u a unit step)
// T: LQG (H2) control
// T: Of the settings
// T: Best of D–K iteration
// T: Tustin
// T: Zero-order hold
// T: Control system
// T: Generalized plant
/** The plain settings, by their paths in State */
export const SETTING_FIELDS = {
  // the controller and the time
  ctrl: choice(Object.fromEntries(Object.entries(CONTROLLERS).map(([k, c]) => [k, c.name]))),
  align: flag,
  gammaFactor: num(0.5, 100),
  tEnd: positive(1e4),
  'pre.wf': num(0, 1e6),
  'pre.order': whole(1, 2),
  'red.order': whole(0, 100),
  'disc.Ts': num(0, 1e4),
  'disc.method': choice({ tustin: 'Tustin', zoh: 'Zero-order hold' }),
  // a parameter varied by factors
  'vary.on': flag,
  'vary.key': name,
  'vary.factors': list(positive(), 1, MAX_FACTORS, { lenient: true }),
  // the panel Norms and singular values
  'norm.sys': choice(NORM_NAMES),
  'norm.w0': positive(1e7),
  'norm.theta': num(-360, 360),
  // the set of plants and its weight
  'unc.on': flag,
  'unc.mode': choice({ mult: 'Relative (multiplicative)', add: 'Additive' }),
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
  'lmi.ex': choice(LMI_EXAMPLES),
  'lmi.A': { kind: 'text', max: 400 },
  'lmi.F': list({ kind: 'text', max: 1000 }, 3, 3),
  'lmi.c': list(num(-1e6, 1e6), 2, 2),
  // [x₁ low, x₁ high, x₂ low, x₂ high]
  'lmi.range': list(num(-1e6, 1e6), 4, 4, { ok: r => r[0] < r[1] && r[2] < r[3] }),
  'lmian.sys': choice({ T: 'complementary sensitivity T', S: 'sensitivity S', KS: 'KS (from r to u)' }),
  'lmides.obj': choice({ h2: 'H2', hinf: 'H∞' }),
  'lmides.rho': num(1e-6, 1e6),
  'lmides.alpha': num(0, 1e6),
  'lmides.zeta': num(0, 0.99),
  'lmides.robust': flag,
  // H2 control and the Kalman filter, LQG and loop transfer recovery
  'h2kf.W': intensity,
  'h2kf.V': intensity,
  'h2kf.rho': weightU,
  'h2kf.loop': choice({ est: 'Estimation (u a unit step)', lqg: 'LQG (H2) control' }),
  'h2kf.state': whole(0, 20),
  'h2kf.seed': whole(0, 1e9),
  'lqg.W': intensity,
  'lqg.V': intensity,
  'lqg.rho': weightU,
  'lqg.q': list(num(0, 1e8), 1, 5),
  // gain scheduling and LPV (w: the input of the disturbance, −1 with u)
  'lpv.key': name,
  'lpv.r': num(1, 95),
  'lpv.rho': num(1e-6, 1e6),
  'lpv.w': whole(-1, 20),
  'lpv.period': num(1e-3, 1e4),
  // controller reduction and sampled-data control
  'kred.source': choice({ ctrl: 'Of the settings', dk: 'Best of D–K iteration' }),
  'kred.method': choice(RED_NAMES),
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
  'gerr.where': choice({ input: 'At the input G(I + E)', output: 'At the output (I + E)G' }),
  // the relative errors of the channels, each > −1
  'gerr.e': list({ kind: 'number', lo: -1, hi: 100, above: true }, 1, 4),
  // the bounds of the coefficients (read together: of the same length)
  'kh.lo': coeffs,
  'kh.hi': coeffs,
  'kh.wmax': positive(),
  'compare.sat': num(0, 1e6),
  // the reference, the disturbance, the noise and the saturation
  'ref.kind': choice(REF_NAMES),
  'ref.amp': num(-1e6, 1e6),
  'ref.freq': num(1e-6, 1e6),
  'dist.kind': choice(DIST_NAMES),
  'dist.where': choice(DIST_PLACES),
  'dist.ch': whole(0, 3),
  'dist.amp': num(-1e6, 1e6),
  'dist.t0': num(0, 1e4),
  'dist.freq': num(1e-6, 1e6),
  noise: num(0, 1e6),
  'sat.on': flag,
  'sat.max': num(1e-9, 1e9),
  // the design task, the exercise, the section of the settings, the mode of the block diagram
  'task.kind': listed(TASK_KINDS),
  'task.n': serial,
  'quiz.kind': listed(QUIZ_KINDS),
  'quiz.n': serial,
  card: choice(CARD_NAMES),
  'block.mode': choice({ loop: 'Control system', plant: 'Generalized plant' }),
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
  'x0',
  'unc.ranges',
  'upar.pct',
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
      return typeof v === 'string' && Object.hasOwn(f.names, v);
    case 'name':
      return typeof v === 'string' && (f.empty ? /^\w{0,20}$/ : /^\w{1,20}$/).test(v);
    case 'text':
      return typeof v === 'string' && v.length <= f.max;
    case 'list':
      return (
        Array.isArray(v) &&
        v.length >= f.min &&
        v.length <= f.max &&
        v.every(x => takes(f.item, x)) &&
        (!f.ok || f.ok(v as number[]))
      );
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
// the fields read together: the bounds of the interval polynomial, kept only when both are taken and of one length
const TOGETHER: [SettingPath, SettingPath][] = [['kh.lo', 'kh.hi']];
// the value of a field in an object, as it is read: a lenient list keeps its valid items (up to its most)
function readValue(f: FieldKind, v: unknown): unknown {
  if (f.kind !== 'list' || !f.lenient || !Array.isArray(v)) return v;
  return v.filter(x => takes(f.item, x)).slice(0, f.max);
}
// puts every field of the object that its field takes into st (those whose paths pass the filter)
function readFields(o: Record<string, unknown>, st: object, keep: (path: string) => boolean = () => true) {
  const apart = new Set<string>(TOGETHER.flat());
  for (const [path, f] of Object.entries(SETTING_FIELDS) as [string, FieldKind][]) {
    const v = readValue(f, valueAt(o, path));
    if (keep(path) && !apart.has(path) && takes(f, v)) putAt(st, path, Array.isArray(v) ? v.slice() : v);
  }
  for (const [a, b] of TOGETHER) {
    const va = valueAt(o, a),
      vb = valueAt(o, b);
    if (
      keep(a) &&
      takes(SETTING_FIELDS[a], va) &&
      takes(SETTING_FIELDS[b], vb) &&
      (va as unknown[]).length === (vb as unknown[]).length
    ) {
      putAt(st, a, (va as unknown[]).slice());
      putAt(st, b, (vb as unknown[]).slice());
    }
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

// the tables of the sections: the initial states of the physical models, the ranges of the set of plants and the
// percentages of the uncertain parameters
function readTables(o: Record<string, unknown>, st: State) {
  const x0 = objectOf(o.x0);
  if (x0) readX0(x0, st);
  const unc = objectOf(o.unc);
  if (unc && Array.isArray(unc.ranges)) st.unc.ranges = readRanges(unc.ranges);
  const pct = objectOf(objectOf(o.upar)?.pct);
  if (pct) readPct(pct, st);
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
  readTables(o, st);
  const items = objectOf(o.compare)?.items;
  if (Array.isArray(items)) st.compare.items = readDesigns(items);
  // the panels shown: a list of them (names of earlier versions renamed), or 'all' as the links of the textbook give
  if (o.panels === 'all') st.panels = [...PANEL_IDS];
  else if (Array.isArray(o.panels))
    st.panels = PANEL_IDS.filter(id => renamedPanels(o.panels as unknown[]).includes(id));
  return st;
}
