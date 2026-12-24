// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings panel =================
   The inputs are made from the tables of 050 (plants, PID, weights); a change writes into S and calls update(). */
import { T } from './020-i18n.ts';
import { isModel, MODELS, PID_PARAMS, WEIGHT_PARAMS, type Param } from './050-models.ts';
import { CTRL_KINDS, MAX_FACTORS, NORM_SYSTEMS, S, type NormSys } from './060-state.ts';
import { $, el, hooks } from './400-dom.ts';

// T: PID controller
// T: H∞ mixed sensitivity
// T: Plant G
// T: Loop L = GK
// T: Sensitivity S
// T: Complementary sensitivity T
// T: KS (r to u)
const NORM_NAMES: Record<NormSys, string> = {
  G: 'Plant G',
  L: 'Loop L = GK',
  S: 'Sensitivity S',
  T: 'Complementary sensitivity T',
  KS: 'KS (r to u)',
};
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

/** The factors written in a text (numbers separated by commas or spaces, each > 0, at most MAX_FACTORS), or null */
export function parseFactors(text: string): number[] | null {
  const parts = text.split(/[\s,]+/).filter(Boolean),
    f = parts.map(Number);
  return f.length && f.length <= MAX_FACTORS && f.every(x => Number.isFinite(x) && x > 0 && x <= 1e6) ? f : null;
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
  const vk = $<HTMLSelectElement>('varyKey'),
    ps2 = MODELS[S.plant].params;
  vk.replaceChildren(
    ...ps2.map(p => {
      const o = el('option', '', `${T(p.name)} ${p.sym}`);
      o.value = p.key;
      return o;
    }),
  );
  if (!ps2.some(p => p.key === S.vary.key)) S.vary.key = ps2[0].key;
  vk.value = S.vary.key;
  $<HTMLInputElement>('varyOn').checked = S.vary.on;
  $<HTMLInputElement>('varyFactors').value = S.vary.factors.join(', ');
  $('varyBox').hidden = !S.vary.on;
  $<HTMLInputElement>('gammaFactor').value = String(S.gammaFactor);
  const ns = $<HTMLSelectElement>('normSys');
  ns.replaceChildren(
    ...NORM_SYSTEMS.map(k => {
      const o = el('option', '', T(NORM_NAMES[k]));
      o.value = k;
      return o;
    }),
  );
  ns.value = S.norm.sys;
  $<HTMLInputElement>('normW0').value = String(S.norm.w0);
  $<HTMLInputElement>('normTheta').value = String(S.norm.theta);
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
  num('normW0', 1e-6, 1e7, v => (S.norm.w0 = v));
  num('normTheta', -360, 360, v => (S.norm.theta = v));
  $<HTMLSelectElement>('normSys').addEventListener('change', e => {
    const v = (e.target as HTMLSelectElement).value as NormSys;
    if (NORM_SYSTEMS.includes(v)) S.norm.sys = v;
    hooks.update();
  });
  $<HTMLInputElement>('varyOn').addEventListener('change', e => {
    S.vary.on = (e.target as HTMLInputElement).checked;
    $('varyBox').hidden = !S.vary.on;
    hooks.update();
  });
  $<HTMLSelectElement>('varyKey').addEventListener('change', e => {
    S.vary.key = (e.target as HTMLSelectElement).value;
    hooks.update();
  });
  $<HTMLInputElement>('varyFactors').addEventListener('change', e => {
    const inp = e.target as HTMLInputElement,
      f = parseFactors(inp.value);
    inp.classList.toggle('bad', !f);
    if (f) {
      S.vary.factors = f;
      hooks.update();
    }
  });
  num('tEnd', 1e-3, 1e4, v => (S.tEnd = v));
}
