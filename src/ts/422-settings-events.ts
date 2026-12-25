// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The events of the settings panel =================
   A change of an input outside the tables of parameters (420-settings.ts makes those) writes into S and calls
   update(): the numbers within their limits (marked when not), the selects and the checkboxes, the lists written as
   text (the factors of a varied parameter, the gain errors, the bounds of an interval polynomial), the ranges of the
   set of plants and the fit of its weight, the design task, and the designs kept for comparison. */
import { isModel } from './050-models.ts';
import { PANEL_IDS } from './057-panels.ts';
import { CTRL_KINDS, MAX_FACTORS, MAX_RANGES, NORM_SYSTEMS, TASK_KINDS, type NormSys } from './059-kinds.ts';
import { designOf, MAX_COEFFS, MAX_DESIGNS, S, setState } from './060-state.ts';
import { fitWeightI } from './087-uncertainty.ts';
import { referenceDesign, startTask, type TaskType } from './092-task.ts';
import { $, hooks } from './400-dom.ts';
import { buildSettings, buildUncertainty, ctrlName, SPEC_CHECKS } from './420-settings.ts';

/** The factors written in a text (numbers separated by commas or spaces, each > 0, at most MAX_FACTORS), or null */
function parseFactors(text: string): number[] | null {
  const parts = text.split(/[\s,]+/).filter(Boolean),
    f = parts.map(Number);
  return f.length && f.length <= MAX_FACTORS && f.every(x => Number.isFinite(x) && x > 0 && x <= 1e6) ? f : null;
}

/** The coefficients written in a text (numbers separated by commas or spaces, 2 to MAX_COEFFS of them), or null */
function parseCoeffs(text: string): number[] | null {
  const parts = text.split(/[\s,]+/).filter(Boolean),
    a = parts.map(Number);
  return a.length >= 2 && a.length <= MAX_COEFFS && a.every(x => Number.isFinite(x) && Math.abs(x) <= 1e9) ? a : null;
}

// the ranges of the card Uncertainty as written (a row with no parameter or with a wrong factor is left out)
function readRanges() {
  const out: { key: string; lo: number; hi: number }[] = [];
  for (let i = 0; i < MAX_RANGES; i++) {
    const key = $<HTMLSelectElement>(`uncKey${i}`).value,
      lo = Number($<HTMLInputElement>(`uncLo${i}`).value),
      hi = Number($<HTMLInputElement>(`uncHi${i}`).value);
    if (key && lo > 0 && hi > 0 && Number.isFinite(lo) && Number.isFinite(hi))
      out.push({ key, lo: Math.min(lo, hi), hi: Math.max(lo, hi) });
  }
  return out;
}

// the numbers of the panel: their inputs, their limits, and where they are written (when within the limits)
const NUMBERS: [id: string, lo: number, hi: number, set: (v: number) => void][] = [
  ['gammaFactor', 0.5, 100, v => (S.gammaFactor = v)],
  ['preWf', 0, 1e6, v => (S.pre.wf = v)],
  ['compareSat', 0, 1e6, v => (S.compare.sat = v)],
  ['redOrder', 0, 100, v => (S.red.order = Math.round(v))],
  ['discTs', 0, 1e4, v => (S.disc.Ts = v)],
  ['normW0', 1e-6, 1e7, v => (S.norm.w0 = v)],
  ['uncN', 2, 9, v => (S.unc.n = Math.round(v))],
  ['uncDelay', 0, 1e4, v => (S.unc.delay = v)],
  ['uncR0', 1e-9, 1e6, v => (S.unc.wI.r0 = v)],
  ['uncRinf', 1e-9, 1e6, v => (S.unc.wI.rinf = v)],
  ['uncTau', 1e-9, 1e9, v => (S.unc.wI.tau = v)],
  ['normTheta', -360, 360, v => (S.norm.theta = v)],
  ['tEnd', 1e-3, 1e4, v => (S.tEnd = v)],
  ['khWmax', 1e-9, 1e6, v => (S.kh.wmax = v)],
  ['specOs', 0, 1e6, v => (S.spec.os = v)],
  ['specTs', 0, 1e6, v => (S.spec.ts = v)],
  ['specU', 0, 1e6, v => (S.spec.umax = v)],
];
// a number input: written by set when within [lo, hi], marked otherwise
function numberInput(id: string, lo: number, hi: number, set: (v: number) => void) {
  $<HTMLInputElement>(id).addEventListener('change', e => {
    const inp = e.target as HTMLInputElement,
      v = Number(inp.value),
      ok = inp.value.trim() !== '' && v >= lo && v <= hi;
    inp.classList.toggle('bad', !ok);
    if (ok) {
      set(v);
      hooks.update();
    }
  });
}
// a select or a checkbox: its element given to set, then the results updated
function onChange<E extends HTMLInputElement | HTMLSelectElement>(id: string, set: (el: E) => void) {
  $<E>(id).addEventListener('change', e => {
    set(e.target as E);
    hooks.update();
  });
}
// a list written as text: its numbers given to set when parse accepts them, the input marked otherwise
function listInput(id: string, parse: (text: string) => number[] | null, set: (v: number[]) => void) {
  $<HTMLInputElement>(id).addEventListener('change', e => {
    const inp = e.target as HTMLInputElement,
      v = parse(inp.value);
    inp.classList.toggle('bad', !v);
    if (v) {
      set(v);
      hooks.update();
    }
  });
}
/** The gain errors written in a text (1 to 4 numbers, each > −1), or null */
function parseErrors(text: string): number[] | null {
  const parts = text
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number);
  return parts.length >= 1 && parts.length <= 4 && parts.every(x => Number.isFinite(x) && x > -1 && x <= 100)
    ? parts
    : null;
}

// the plant and the kind of controller: the panel built again for them
function initKinds() {
  onChange<HTMLSelectElement>('plantSel', s => {
    if (isModel(s.value)) S.plant = s.value;
    buildSettings();
  });
  onChange<HTMLSelectElement>('ctrlSel', s => {
    const v = s.value as (typeof CTRL_KINDS)[number];
    if (CTRL_KINDS.includes(v)) S.ctrl = v;
    buildSettings();
  });
  onChange<HTMLInputElement>('shapeAlign', c => (S.align = c.checked));
  onChange<HTMLSelectElement>('preOrder', s => (S.pre.order = Number(s.value) === 2 ? 2 : 1));
  onChange<HTMLSelectElement>('discMethod', s => (S.disc.method = s.value === 'zoh' ? 'zoh' : 'tustin'));
}
// the design task: start it (the plant, its set and the specifications of the task, no controller) or show its
// reference design; the panels the task needs are added to those shown
function initTask() {
  const openTask = (make: (k: TaskType, n: number) => ReturnType<typeof startTask>) => {
    const kind = $<HTMLSelectElement>('taskKind').value as (typeof TASK_KINDS)[number],
      n = Math.round(Number($<HTMLInputElement>('taskNo').value));
    if (kind === 'none' || !(n >= 1 && n <= 9999)) {
      S.task = { kind: 'none', n: n >= 1 && n <= 9999 ? n : 1 };
      hooks.update();
      return;
    }
    const st = make(kind, n),
      shown = new Set([...S.panels, ...st.panels]);
    st.panels = PANEL_IDS.filter(id => shown.has(id));
    st.card = S.card;
    setState(st);
    buildSettings();
    hooks.update();
  };
  $('taskStart').addEventListener('click', () => openTask(startTask));
  $('taskRef').addEventListener('click', () => openTask(referenceDesign));
}
// the panel Comparison of designs: keep the design of the settings (the oldest goes when the list is full), or none
function initCompare() {
  $('keepDesign').addEventListener('click', () => {
    const items = S.compare.items,
      n = items.length ? Math.max(...items.map(d => parseInt(d.name, 10) || 0)) + 1 : 1;
    items.push(designOf(S, `${n}: ${ctrlName(S.ctrl)}`));
    if (items.length > MAX_DESIGNS) items.shift();
    hooks.update();
  });
  $('clearDesigns').addEventListener('click', () => {
    S.compare.items = [];
    hooks.update();
  });
}
// the set of plants: on, its error, its ranges, and its weight fitted to the set
function initUncertainty() {
  onChange<HTMLInputElement>('uncOn', c => {
    S.unc.on = c.checked;
    $('uncBox').hidden = !S.unc.on;
  });
  onChange<HTMLSelectElement>('uncMode', s => {
    if (s.value === 'mult' || s.value === 'add') S.unc.mode = s.value;
  });
  for (let i = 0; i < MAX_RANGES; i++)
    for (const id of [`uncKey${i}`, `uncLo${i}`, `uncHi${i}`]) onChange(id, () => (S.unc.ranges = readRanges()));
  $('uncFit').addEventListener('click', () => {
    const r = hooks.result();
    if (!r?.unc) return;
    // the additive error divided by |G| is the relative one
    const u = r.unc;
    S.unc.wI = fitWeightI(S.unc.mode === 'mult' ? u.envelope : u.envelope.map((e, i) => e / u.nominal[i]), r.w);
    buildUncertainty();
    hooks.update();
  });
}
// the simulation: the parameter varied by factors, and the gain errors
function initSimulation() {
  onChange<HTMLInputElement>('varyOn', c => {
    S.vary.on = c.checked;
    $('varyBox').hidden = !S.vary.on;
  });
  onChange<HTMLSelectElement>('varyKey', s => (S.vary.key = s.value));
  listInput('varyFactors', parseFactors, f => (S.vary.factors = f));
  onChange<HTMLInputElement>('gerrOn', c => {
    S.gerr.on = c.checked;
    $('gerrBox').hidden = !S.gerr.on;
  });
  onChange<HTMLSelectElement>('gerrWhere', s => {
    if (s.value === 'input' || s.value === 'output') S.gerr.where = s.value;
  });
  listInput('gerrE', parseErrors, e => (S.gerr.e = e));
}
// the views (the mode of the block diagram, the system of the norms), the checks of the specifications, and the
// bounds of the interval polynomial (used when both are valid and of the same length)
function initViewsAndSpecs() {
  onChange<HTMLSelectElement>('blockMode', s => (S.block.mode = s.value === 'plant' ? 'plant' : 'loop'));
  onChange<HTMLSelectElement>('normSys', s => {
    if (NORM_SYSTEMS.includes(s.value as NormSys)) S.norm.sys = s.value as NormSys;
  });
  for (const [id, k] of SPEC_CHECKS) onChange<HTMLInputElement>(id, c => (S.spec[k] = c.checked));
  for (const id of ['khLo', 'khHi'])
    $<HTMLInputElement>(id).addEventListener('change', () => {
      const lo = parseCoeffs($<HTMLInputElement>('khLo').value),
        hi = parseCoeffs($<HTMLInputElement>('khHi').value),
        ok = !!lo && !!hi && lo.length === hi.length;
      $('khLo').classList.toggle('bad', !lo || !ok);
      $('khHi').classList.toggle('bad', !hi || !ok);
      if (ok) {
        S.kh.lo = lo;
        S.kh.hi = hi;
        hooks.update();
      }
    });
}

/** The events of the selects and of the inputs outside the tables */
export function initSettings() {
  for (const [id, lo, hi, set] of NUMBERS) numberInput(id, lo, hi, set);
  initKinds();
  initTask();
  initCompare();
  initUncertainty();
  initSimulation();
  initViewsAndSpecs();
}
