// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The events of the settings panel =================
   A change of an input outside the tables of parameters (420-settings.ts makes those) writes into S and calls
   update(): the numbers within their limits (marked when not), the selects and the checkboxes, the lists written as
   text (the factors of a varied parameter, the gain errors, the bounds of an interval polynomial), the ranges of the
   set of plants and the fit of its weight. The inputs of the panels are set up by their views (408-panel-views.ts). */
import { T } from './020-i18n.ts';
import { enteredPlant, type EnteredTexts, isPlant } from './051-entered-plant.ts';
import { MAX_FACTORS, MAX_RANGES } from './059-kinds.ts';
import { MAX_COEFFS, S } from './060-state.ts';
import { type FieldKind, putAt, SETTING_FIELDS, type SettingPath, takes } from './061-read-state.ts';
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
const NUMBERS: [id: string, path: SettingPath][] = [
  ['gammaFactor', 'gammaFactor'],
  ['preWf', 'pre.wf'],
  ['uncN', 'unc.n'],
  ['uncDelay', 'unc.delay'],
  ['uncR0', 'unc.wI.r0'],
  ['uncRinf', 'unc.wI.rinf'],
  ['uncTau', 'unc.wI.tau'],
  ['khWmax', 'kh.wmax'],
  ['specOs', 'spec.os'],
  ['specTs', 'spec.ts'],
  ['specU', 'spec.umax'],
];
/** A number input: written by set when within [lo, hi] (as it is typed, or when it changes), marked otherwise (for
 *  the inputs that are not a setting of their own, as the entries of a list) */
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
/** A number input of a setting (SETTING_FIELDS of 061-read-state.ts): written at its path when its field takes it (a
 *  whole number rounded), marked otherwise; then after (if given) with the value */
export function fieldNumber(id: string, path: SettingPath, after?: (v: number) => void) {
  const f: FieldKind = SETTING_FIELDS[path],
    value = (v: number) => (f.kind === 'whole' ? Math.round(v) : v);
  liveNumber(
    $<HTMLInputElement>(id),
    v => takes(f, value(v)),
    v => {
      putAt(S, path, value(v));
      after?.(value(v));
    },
  );
}
/** A select of a setting: its value (a number for a field of numbers) written at its path when its field takes it,
 *  then after (if given) */
export function fieldSelect(id: string, path: SettingPath, after?: () => void) {
  const f: FieldKind = SETTING_FIELDS[path];
  onChange<HTMLSelectElement>(id, s => {
    const v = f.kind === 'whole' || f.kind === 'number' ? Number(s.value) : s.value;
    if (takes(f, v)) putAt(S, path, v);
    after?.();
  });
}
/** A checkbox of a setting (on/off), then after (if given) */
export function fieldCheck(id: string, path: SettingPath, after?: () => void) {
  onChange<HTMLInputElement>(id, c => {
    putAt(S, path, c.checked);
    after?.();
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
  fieldSelect('refKind', 'ref.kind', buildSignals);
  fieldSelect('distKind', 'dist.kind', buildSignals);
  fieldSelect('distWhere', 'dist.where', buildSignals);
  fieldSelect('distCh', 'dist.ch');
  fieldNumber('refAmp', 'ref.amp');
  fieldNumber('refFreq', 'ref.freq');
  fieldNumber('distAmp', 'dist.amp');
  fieldNumber('distT0', 'dist.t0');
  fieldNumber('distFreq', 'dist.freq');
  fieldNumber('noiseSd', 'noise');
  fieldCheck('satOn', 'sat.on', buildSignals);
  fieldNumber('satMax', 'sat.max');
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
  fieldSelect('ctrlSel', 'ctrl', buildSettings);
  fieldCheck('shapeAlign', 'align');
  fieldSelect('preOrder', 'pre.order');
}
// the set of plants: on, its error, its ranges, and its weight fitted to the set
function initUncertainty() {
  fieldCheck('uparUnmod', 'upar.unmod');
  fieldCheck('uncOn', 'unc.on', () => ($('uncBox').hidden = !S.unc.on));
  fieldSelect('uncMode', 'unc.mode');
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
  fieldCheck('varyOn', 'vary.on', () => ($('varyBox').hidden = !S.vary.on));
  fieldSelect('varyKey', 'vary.key');
  listInput('varyFactors', parseFactors, f => (S.vary.factors = f));
  fieldCheck('gerrOn', 'gerr.on', () => ($('gerrBox').hidden = !S.gerr.on));
  fieldSelect('gerrWhere', 'gerr.where');
  listInput('gerrE', parseErrors, e => (S.gerr.e = e));
}
// the checks of the specifications, and the bounds of the interval polynomial (used when both are valid and of the
// same length)
function initSpecs() {
  for (const [id, k] of SPEC_CHECKS) fieldCheck(id, `spec.${k}`);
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
  for (const [id, path] of NUMBERS) fieldNumber(id, path);
  initKinds();
  initUncertainty();
  initSimulation();
  initSpecs();
  initViews();
  initCtrlTabs();
}
