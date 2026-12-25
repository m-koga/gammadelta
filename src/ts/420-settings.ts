// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings panel =================
   The settings panel made from S: the inputs of the tables of 050 (plants, PID, the compensator, weights), each
   change of which writes into S and calls update(), and the values of the other inputs, whose events are in
   422-settings-events.ts (the inputs of the panels are written by their views: 408-panel-views.ts). */
import { T } from './020-i18n.ts';
import { MODELS, PID_PARAMS, SHAPE_PARAMS, WEIGHT_PARAMS, type Param } from './050-models.ts';
import { CTRL_KINDS, MAX_RANGES } from './059-kinds.ts';
import { S } from './060-state.ts';
import { $, el, hooks } from './400-dom.ts';
import { buildViews } from './408-panel-views.ts';

// T: PID controller
// T: H∞ mixed sensitivity
// T: Decoupler G(0)⁻¹ with PID
// T: Loop shaping (gain, PI, lead, notch, filter)
// T: H∞ loop shaping (Glover–McFarlane)
const CTRL_NAMES: Record<(typeof CTRL_KINDS)[number], string> = {
  pid: 'PID controller',
  mixsyn: 'H∞ mixed sensitivity',
  decouple: 'Decoupler G(0)⁻¹ with PID',
  shape: 'Loop shaping (gain, PI, lead, notch, filter)',
  hinfls: 'H∞ loop shaping (Glover–McFarlane)',
};
/** The name of a kind of controller, in the language of the page */
export const ctrlName = (k: (typeof CTRL_KINDS)[number]): string => T(CTRL_NAMES[k]);

// the rows of a list of parameters, bound to an object
function paramRows(box: HTMLElement, ps: Param[], obj: () => Record<string, number>) {
  box.replaceChildren(
    ...ps.map(p => {
      const row = el('label', 'row'),
        name = el('span', '', T(p.name)),
        inp = el('input');
      name.append(el('span', 'sym', p.sym));
      inp.type = 'number';
      inp.step = 'any';
      inp.dataset.key = p.key;
      inp.value = String(obj()[p.key]);
      inp.addEventListener('change', () => {
        const v = Number(inp.value);
        const ok = inp.value.trim() !== '' && Number.isFinite(v) && v >= p.min && v <= p.max;
        inp.classList.toggle('bad', !ok);
        if (!ok) return;
        obj()[p.key] = v;
        hooks.update();
      });
      row.append(name, inp);
      return row;
    }),
  );
}

/** The options of a select (value, text) and its value (also for the selects of the panels) */
export function options(id: string, items: [string, string][], value: string) {
  const sel = $<HTMLSelectElement>(id);
  sel.replaceChildren(
    ...items.map(([k, text]) => {
      const o = el('option', '', text);
      o.value = k;
      return o;
    }),
  );
  sel.value = value;
}
// the cards Plant and Controller: the example and its parameters, the kind of controller and the inputs it uses
function buildPlantAndController() {
  options(
    'plantSel',
    Object.entries(MODELS).map(([k, m]) => [k, T(m.name)]),
    S.plant,
  );
  paramRows($('plantParams'), MODELS[S.plant].params, () => S.p[S.plant]);
  options(
    'ctrlSel',
    CTRL_KINDS.map(k => [k, T(CTRL_NAMES[k])]),
    S.ctrl,
  );
  paramRows($('pidParams'), PID_PARAMS, () => S.pid);
  paramRows($('shapeParams'), SHAPE_PARAMS, () => S.shape);
  $('shapeBox').hidden = S.ctrl !== 'shape' && S.ctrl !== 'hinfls';
  $('shapeW1Note').hidden = S.ctrl !== 'hinfls';
  $('alignRow').hidden = S.ctrl !== 'hinfls';
  $<HTMLInputElement>('shapeAlign').checked = S.align;
  paramRows($('weightParams'), WEIGHT_PARAMS, () => S.w);
  $('pidParams').hidden = S.ctrl === 'mixsyn' || S.ctrl === 'shape' || S.ctrl === 'hinfls';
  // the weights are shown for both controllers: they design the H∞ controller and evaluate the performance
  $('gammaRow').hidden = S.ctrl !== 'mixsyn' && S.ctrl !== 'hinfls';
  $('gammaLabel').textContent = S.ctrl === 'hinfls' ? 'γ / γ_min' : 'γ / γ_opt';
  $('pidWeightNote').hidden = S.ctrl === 'mixsyn';
  $('mixNote').textContent =
    T('Weights: W_S(s) = ω_B/(M s + A ω_B), W_T(s) = (s + ω_T/M_T)/(A_T s + ω_T), W_u = w_u.') +
    (S.ctrl === 'mixsyn' ? ' ' + T('The controller makes ‖[W_S S; W_u KS; W_T T]‖∞ < γ.') : '');
  $<HTMLInputElement>('gammaFactor').value = String(S.gammaFactor);
  $<HTMLInputElement>('preWf').value = String(S.pre.wf);
  $<HTMLSelectElement>('preOrder').value = String(S.pre.order);
}
// the card Simulation: the end time, the parameter varied by factors, and the gain errors
function buildSimulation() {
  const ps = MODELS[S.plant].params;
  if (!ps.some(p => p.key === S.vary.key)) S.vary.key = ps[0].key;
  options(
    'varyKey',
    ps.map(p => [p.key, `${T(p.name)} ${p.sym}`]),
    S.vary.key,
  );
  $<HTMLInputElement>('varyOn').checked = S.vary.on;
  $<HTMLInputElement>('varyFactors').value = S.vary.factors.join(', ');
  $('varyBox').hidden = !S.vary.on;
  $<HTMLInputElement>('tEnd').value = String(S.tEnd);
  $<HTMLInputElement>('gerrOn').checked = S.gerr.on;
  $('gerrBox').hidden = !S.gerr.on;
  options(
    'gerrWhere',
    (['input', 'output'] as const).map(k => [k, T(GERR_WHERE[k])]),
    S.gerr.where,
  );
  $<HTMLInputElement>('gerrE').value = S.gerr.e.join(', ');
}
// the cards Design specifications and Interval polynomial
function buildSpecs() {
  $<HTMLInputElement>('specOs').value = String(S.spec.os);
  $<HTMLInputElement>('specTs').value = String(S.spec.ts);
  $<HTMLInputElement>('specU').value = String(S.spec.umax);
  for (const [id, k] of SPEC_CHECKS) $<HTMLInputElement>(id).checked = S.spec[k];
  // the labels with an inequality are written here (the page's own texts cannot hold '<')
  $('specNpText').textContent = T('Nominal performance ‖W_S S‖∞ < 1');
  $('specRsText').textContent = T('Robust stability ‖W T‖∞ < 1');
  $('specRpText').textContent = T('Robust performance ‖ |W_S S| + |W T| ‖∞ < 1');
  $<HTMLInputElement>('khLo').value = S.kh.lo.join(', ');
  $<HTMLInputElement>('khHi').value = S.kh.hi.join(', ');
  $<HTMLInputElement>('khWmax').value = String(S.kh.wmax);
}

/** Builds the settings panel from S (again after a change of the language or of the whole state) */
export function buildSettings() {
  buildPlantAndController();
  buildSimulation();
  buildSpecs();
  buildUncertainty();
  buildViews();
}

// the checkboxes of the card Design specifications and their settings
export const SPEC_CHECKS = [
  ['specSet', 'set'],
  ['specNp', 'np'],
  ['specRs', 'rs'],
  ['specRp', 'rp'],
] as const;

// T: At the input G(I + E)
// T: At the output (I + E)G
const GERR_WHERE = { input: 'At the input G(I + E)', output: 'At the output (I + E)G' } as const;

// T: Relative (multiplicative)
// T: Additive
// T: (none)
const UNC_MODES = { mult: 'Relative (multiplicative)', add: 'Additive' } as const;

/** The card Uncertainty from S.unc (the parameters of the plant in the selects of the ranges) */
export function buildUncertainty() {
  const u = S.unc,
    ps = MODELS[S.plant].params;
  $<HTMLInputElement>('uncOn').checked = u.on;
  $('uncBox').hidden = !u.on;
  options(
    'uncMode',
    Object.entries(UNC_MODES).map(([k, v]) => [k, T(v)]),
    u.mode,
  );
  for (let i = 0; i < MAX_RANGES; i++) {
    const sel = $<HTMLSelectElement>(`uncKey${i}`),
      r = u.ranges[i];
    const none = el('option', '', T('(none)'));
    none.value = '';
    sel.replaceChildren(
      none,
      ...ps.map(p => {
        const o = el('option', '', `${T(p.name)} ${p.sym}`);
        o.value = p.key;
        return o;
      }),
    );
    sel.value = r && ps.some(p => p.key === r.key) ? r.key : '';
    $<HTMLInputElement>(`uncLo${i}`).value = r ? String(r.lo) : '1';
    $<HTMLInputElement>(`uncHi${i}`).value = r ? String(r.hi) : '1';
  }
  $<HTMLInputElement>('uncN').value = String(u.n);
  $<HTMLInputElement>('uncDelay').value = String(u.delay);
  $<HTMLInputElement>('uncR0').value = String(+u.wI.r0.toPrecision(4));
  $<HTMLInputElement>('uncRinf').value = String(+u.wI.rinf.toPrecision(4));
  $<HTMLInputElement>('uncTau').value = String(+u.wI.tau.toPrecision(4));
}
