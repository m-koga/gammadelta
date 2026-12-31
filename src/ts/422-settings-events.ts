// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The events of the settings panel =================
   A change of an input outside the tables of parameters (420-settings.ts makes those) writes into S and calls
   update(): the numbers within their limits (marked when not), the selects and the checkboxes, the lists written as
   text (the factors of a varied parameter, the gain errors, the bounds of an interval polynomial), the ranges of the
   set of plants and the fit of its weight. The inputs of the panels are set up by their views (408-panel-views.ts). */
import { T } from './020-i18n.ts';
import { enteredPlant, type EnteredTexts, isPlant } from './051-entered-plant.ts';
import { MAX_RANGES } from './059-kinds.ts';
import { S } from './060-state.ts';
import { type SettingPath } from './061-read-state.ts';
import { fitWeightI } from './087-uncertainty.ts';
import { $, hooks } from './400-dom.ts';
import { initViews } from './408-panel-views.ts';
import { initCtrlTabs } from './418-ctrl-tabs.ts';
import { buildEntered, buildSettings, buildSignals, buildUncertainty, SPEC_CHECKS } from './420-settings.ts';
import { fieldCheck, fieldList, fieldNumber, fieldSelect, listOf, onChange } from './419-setting-inputs.ts';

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
  fieldList('varyFactors', 'vary.factors');
  fieldCheck('gerrOn', 'gerr.on', () => ($('gerrBox').hidden = !S.gerr.on));
  fieldSelect('gerrWhere', 'gerr.where');
  fieldList('gerrE', 'gerr.e');
}
// the checks of the specifications, and the bounds of the interval polynomial (used when both are valid and of the
// same length)
function initSpecs() {
  for (const [id, k] of SPEC_CHECKS) fieldCheck(id, `spec.${k}`);
  for (const id of ['khLo', 'khHi'])
    $<HTMLInputElement>(id).addEventListener('change', () => {
      const lo = listOf('khLo', 'kh.lo'),
        hi = listOf('khHi', 'kh.hi'),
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
