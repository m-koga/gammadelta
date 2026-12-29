// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The events of the settings panel =================
   A change of an input outside the tables of parameters (420-settings.ts makes those) writes into S and calls
   update(): the numbers within their limits (marked when not), the selects and the checkboxes, the lists written as
   text (the factors of a varied parameter, the gain errors, the bounds of an interval polynomial), the ranges of the
   set of plants and the fit of its weight. The inputs of the panels are set up by their views (408-panel-views.ts). */
import { T } from './020-i18n.ts';
import { enteredPlant, type EnteredTexts, isPlant } from './051-entered-plant.ts';
import { DIST_NAMES, DIST_PLACES, REF_NAMES } from './056-signal-kinds.ts';
import { CTRL_KINDS, MAX_FACTORS, MAX_RANGES, type CtrlKind } from './059-kinds.ts';
import { MAX_COEFFS, S } from './060-state.ts';
import { fitWeightI } from './087-uncertainty.ts';
import { $, hooks, liveNumber } from './400-dom.ts';
import { initViews } from './408-panel-views.ts';
import { initCtrlTabs } from './418-ctrl-tabs.ts';
import { buildEntered, buildSettings, buildSignals, buildUncertainty, SPEC_CHECKS } from './420-settings.ts';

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
  ['uncN', 2, 9, v => (S.unc.n = Math.round(v))],
  ['uncDelay', 0, 1e4, v => (S.unc.delay = v)],
  ['uncR0', 1e-9, 1e6, v => (S.unc.wI.r0 = v)],
  ['uncRinf', 1e-9, 1e6, v => (S.unc.wI.rinf = v)],
  ['uncTau', 1e-9, 1e9, v => (S.unc.wI.tau = v)],
  ['khWmax', 1e-9, 1e6, v => (S.kh.wmax = v)],
  ['specOs', 0, 1e6, v => (S.spec.os = v)],
  ['specTs', 0, 1e6, v => (S.spec.ts = v)],
  ['specU', 0, 1e6, v => (S.spec.umax = v)],
];
/** A number input: written by set when within [lo, hi] (as it is typed, or when it changes), marked otherwise (also
 *  for the inputs of the panels) */
export function numberInput(id: string, lo: number, hi: number, set: (v: number) => void) {
  liveNumber($<HTMLInputElement>(id), v => v >= lo && v <= hi, set);
}
/** A select or a checkbox: its element given to set, then the results updated (also for the inputs of the panels) */
export function onChange<E extends HTMLInputElement | HTMLSelectElement>(id: string, set: (el: E) => void) {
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

// the cards Reference, Disturbance, Measurement noise and Actuator saturation: a kind or the place built again (the inputs it shows, its channels)
function initSignals() {
  const kind = <K extends string>(id: string, names: Record<K, string>, set: (k: K) => void) =>
    onChange<HTMLSelectElement>(id, s => {
      if (s.value in names) set(s.value as K);
      buildSignals();
    });
  kind('refKind', REF_NAMES, k => (S.ref.kind = k));
  kind('distKind', DIST_NAMES, k => (S.dist.kind = k));
  kind('distWhere', DIST_PLACES, k => (S.dist.where = k));
  onChange<HTMLSelectElement>('distCh', s => (S.dist.ch = Number(s.value) || 0));
  numberInput('refAmp', -1e6, 1e6, v => (S.ref.amp = v));
  numberInput('refFreq', 1e-6, 1e6, v => (S.ref.freq = v));
  numberInput('distAmp', -1e6, 1e6, v => (S.dist.amp = v));
  numberInput('distT0', 0, 1e4, v => (S.dist.t0 = v));
  numberInput('distFreq', 1e-6, 1e6, v => (S.dist.freq = v));
  numberInput('noiseSd', 0, 1e6, v => (S.noise = v));
  onChange<HTMLInputElement>('satOn', c => {
    S.sat.on = c.checked;
    buildSignals();
  });
  numberInput('satMax', 1e-9, 1e9, v => (S.sat.max = v));
}
// the texts of an entered plant: read together when one changes (the matrices of a state-space model depend on each
// other); kept in the settings when they make a plant, else each text with an error marked and its message shown
function initEntered() {
  const fields = ['A', 'B', 'C', 'D', 'G'] as const;
  for (const f of fields)
    $<HTMLTextAreaElement>(`plant${f}`).addEventListener('change', () => {
      if (S.plant !== 'ss' && S.plant !== 'tf') return;
      const texts = Object.fromEntries(
          fields.map(k => [k, $<HTMLTextAreaElement>(`plant${k}`).value]),
        ) as unknown as EnteredTexts,
        { G, errors } = enteredPlant(S.plant, texts);
      if (G) {
        S.entered = texts;
        buildEntered();
        hooks.update();
        return;
      }
      for (const k of fields) {
        const e = errors[k];
        $<HTMLTextAreaElement>(`plant${k}`).classList.toggle('bad', !!e);
        $(`plant${k}Err`).textContent = e ? T(e.message, e.vars) : '';
      }
    });
}
// the plant and the kind of controller: the panel built again for them
function initKinds() {
  onChange<HTMLSelectElement>('plantSel', s => {
    if (isPlant(s.value)) S.plant = s.value;
    buildSettings();
  });
  initEntered();
  initSignals();
  onChange<HTMLSelectElement>('ctrlSel', s => {
    const v = s.value as CtrlKind;
    if (CTRL_KINDS.includes(v)) S.ctrl = v;
    buildSettings();
  });
  onChange<HTMLInputElement>('shapeAlign', c => (S.align = c.checked));
  onChange<HTMLSelectElement>('preOrder', s => (S.pre.order = Number(s.value) === 2 ? 2 : 1));
}
// the set of plants: on, its error, its ranges, and its weight fitted to the set
function initUncertainty() {
  onChange<HTMLInputElement>('uparUnmod', c => (S.upar.unmod = c.checked));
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
// the checks of the specifications, and the bounds of the interval polynomial (used when both are valid and of the
// same length)
function initSpecs() {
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

/** The events of the selects and of the inputs of the settings panel outside the tables, then those of the panels
 *  (set up by their views: 408-panel-views.ts) */
export function initSettings() {
  for (const [id, lo, hi, set] of NUMBERS) numberInput(id, lo, hi, set);
  initKinds();
  initUncertainty();
  initSimulation();
  initSpecs();
  initViews();
  initCtrlTabs();
}
