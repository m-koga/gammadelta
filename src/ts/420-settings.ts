// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings panel =================
   The inputs are made from the tables of 050 (plants, PID, weights); a change writes into S and calls update(). */
import { T } from './020-i18n.ts';
import { isModel, MODELS, PID_PARAMS, WEIGHT_PARAMS, type Param } from './050-models.ts';
import { CTRL_KINDS, S } from './060-state.ts';
import { $, el, hooks } from './400-dom.ts';

// T: PID controller
// T: H∞ mixed sensitivity
const CTRL_NAMES: Record<(typeof CTRL_KINDS)[number], string> = {
  pid: 'PID controller',
  mixsyn: 'H∞ mixed sensitivity',
};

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

/** Builds the settings panel from S (again after a change of the language or of the whole state) */
export function buildSettings() {
  const ps = $<HTMLSelectElement>('plantSel');
  ps.replaceChildren(
    ...Object.entries(MODELS).map(([k, m]) => {
      const o = el('option', '', T(m.name));
      o.value = k;
      return o;
    }),
  );
  ps.value = S.plant;
  paramRows($('plantParams'), MODELS[S.plant].params, () => S.p[S.plant]);
  const cs = $<HTMLSelectElement>('ctrlSel');
  cs.replaceChildren(
    ...CTRL_KINDS.map(k => {
      const o = el('option', '', T(CTRL_NAMES[k]));
      o.value = k;
      return o;
    }),
  );
  cs.value = S.ctrl;
  paramRows($('pidParams'), PID_PARAMS, () => S.pid);
  paramRows($('weightParams'), WEIGHT_PARAMS, () => S.w);
  $('pidParams').hidden = S.ctrl !== 'pid';
  $('mixParams').hidden = S.ctrl !== 'mixsyn';
  $('mixNote').textContent = T(
    'Weights: W_S(s) = ω_B/(M s + A ω_B), W_T(s) = (s + ω_T/M_T)/(A_T s + ω_T), W_u = w_u. The controller makes ‖[W_S S; W_u KS; W_T T]‖∞ < γ.',
  );
  $<HTMLInputElement>('gammaFactor').value = String(S.gammaFactor);
  $<HTMLInputElement>('tEnd').value = String(S.tEnd);
}

/** The events of the selects and of the inputs outside the tables */
export function initSettings() {
  $<HTMLSelectElement>('plantSel').addEventListener('change', e => {
    const v = (e.target as HTMLSelectElement).value;
    if (isModel(v)) S.plant = v;
    buildSettings();
    hooks.update();
  });
  $<HTMLSelectElement>('ctrlSel').addEventListener('change', e => {
    const v = (e.target as HTMLSelectElement).value as (typeof CTRL_KINDS)[number];
    if (CTRL_KINDS.includes(v)) S.ctrl = v;
    buildSettings();
    hooks.update();
  });
  const num = (id: string, lo: number, hi: number, set: (v: number) => void) =>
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
  num('gammaFactor', 1, 100, v => (S.gammaFactor = v));
  num('tEnd', 1e-3, 1e4, v => (S.tEnd = v));
}
