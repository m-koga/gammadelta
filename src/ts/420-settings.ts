// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings panel =================
   The inputs are made from the tables of 050 (plants, PID, weights); a change writes into S and calls update(). */
import { T } from './020-i18n.ts';
import { isModel, MODELS, PID_PARAMS, SHAPE_PARAMS, WEIGHT_PARAMS, type Param } from './050-models.ts';
import {
  CTRL_KINDS,
  designOf,
  setState,
  TASK_KINDS,
  MAX_COEFFS,
  MAX_DESIGNS,
  MAX_FACTORS,
  MAX_RANGES,
  NORM_SYSTEMS,
  S,
  type NormSys,
} from './060-state.ts';
import { fitWeightI } from './087-uncertainty.ts';
import { referenceDesign, startTask, TASKS, type TaskType } from './092-task.ts';
import { PANEL_IDS } from './057-panels.ts';
import { $, el, hooks } from './400-dom.ts';

// T: PID controller
// T: H∞ mixed sensitivity
// T: Decoupler G(0)⁻¹ with PID
// T: Loop shaping (gain, PI, lead, notch, filter)
// T: H∞ loop shaping (Glover–McFarlane)
// T: Plant G
// T: Loop L = GK
// T: Sensitivity S
// T: Complementary sensitivity T
// T: KS (r to u)
// T: Input sensitivity S_I = (I + KG)⁻¹
// T: Input complementary sensitivity T_I = KG(I + KG)⁻¹
const NORM_NAMES: Record<NormSys, string> = {
  G: 'Plant G',
  L: 'Loop L = GK',
  S: 'Sensitivity S',
  T: 'Complementary sensitivity T',
  KS: 'KS (r to u)',
  SI: 'Input sensitivity S_I = (I + KG)⁻¹',
  TI: 'Input complementary sensitivity T_I = KG(I + KG)⁻¹',
};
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

/** The factors written in a text (numbers separated by commas or spaces, each > 0, at most MAX_FACTORS), or null */
export function parseFactors(text: string): number[] | null {
  const parts = text.split(/[\s,]+/).filter(Boolean),
    f = parts.map(Number);
  return f.length && f.length <= MAX_FACTORS && f.every(x => Number.isFinite(x) && x > 0 && x <= 1e6) ? f : null;
}

/** The coefficients written in a text (numbers separated by commas or spaces, 2 to MAX_COEFFS of them), or null */
export function parseCoeffs(text: string): number[] | null {
  const parts = text.split(/[\s,]+/).filter(Boolean),
    a = parts.map(Number);
  return a.length >= 2 && a.length <= MAX_COEFFS && a.every(x => Number.isFinite(x) && Math.abs(x) <= 1e9) ? a : null;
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
  $<HTMLInputElement>('preWf').value = String(S.pre.wf);
  $<HTMLSelectElement>('preOrder').value = String(S.pre.order);
  $<HTMLInputElement>('compareSat').value = String(S.compare.sat);
  const tk = $<HTMLSelectElement>('taskKind');
  tk.replaceChildren(
    ...TASK_KINDS.map(k => {
      // T: (none)
      const o = el('option', '', T(k === 'none' ? '(none)' : TASKS[k].name));
      o.value = k;
      return o;
    }),
  );
  tk.value = S.task.kind;
  $<HTMLInputElement>('taskNo').value = String(S.task.n);
  $<HTMLInputElement>('redOrder').value = String(S.red.order);
  $<HTMLInputElement>('discTs').value = String(S.disc.Ts);
  $<HTMLSelectElement>('discMethod').value = S.disc.method;
  buildUncertainty();
  const ns = $<HTMLSelectElement>('normSys');
  ns.replaceChildren(
    ...NORM_SYSTEMS.map(k => {
      const o = el('option', '', T(NORM_NAMES[k]));
      o.value = k;
      return o;
    }),
  );
  ns.value = S.norm.sys;
  $<HTMLSelectElement>('blockMode').value = S.block.mode;
  $<HTMLInputElement>('normW0').value = String(S.norm.w0);
  $<HTMLInputElement>('normTheta').value = String(S.norm.theta);
  $<HTMLInputElement>('tEnd').value = String(S.tEnd);
  $<HTMLInputElement>('specOs').value = String(S.spec.os);
  $<HTMLInputElement>('specTs').value = String(S.spec.ts);
  $<HTMLInputElement>('specU').value = String(S.spec.umax);
  for (const [id, k] of SPEC_CHECKS) $<HTMLInputElement>(id).checked = S.spec[k];
  // the labels with an inequality are written here (the page's own texts cannot hold '<')
  $('specNpText').textContent = T('Nominal performance ‖W_S S‖∞ < 1');
  $('specRsText').textContent = T('Robust stability ‖W T‖∞ < 1');
  $('specRpText').textContent = T('Robust performance ‖ |W_S S| + |W T| ‖∞ < 1');
  $<HTMLInputElement>('gerrOn').checked = S.gerr.on;
  $('gerrBox').hidden = !S.gerr.on;
  const gw = $<HTMLSelectElement>('gerrWhere');
  gw.replaceChildren(
    ...(['input', 'output'] as const).map(k => {
      const o = el('option', '', T(GERR_WHERE[k]));
      o.value = k;
      return o;
    }),
  );
  gw.value = S.gerr.where;
  $<HTMLInputElement>('gerrE').value = S.gerr.e.join(', ');
  $<HTMLInputElement>('khLo').value = S.kh.lo.join(', ');
  $<HTMLInputElement>('khHi').value = S.kh.hi.join(', ');
  $<HTMLInputElement>('khWmax').value = String(S.kh.wmax);
}

// the checkboxes of the card Design specifications and their settings
const SPEC_CHECKS = [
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
function buildUncertainty() {
  const u = S.unc,
    ps = MODELS[S.plant].params;
  $<HTMLInputElement>('uncOn').checked = u.on;
  $('uncBox').hidden = !u.on;
  const mode = $<HTMLSelectElement>('uncMode');
  mode.replaceChildren(
    ...Object.entries(UNC_MODES).map(([k, v]) => {
      const o = el('option', '', T(v));
      o.value = k;
      return o;
    }),
  );
  mode.value = u.mode;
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
  num('gammaFactor', 0.5, 100, v => (S.gammaFactor = v));
  num('preWf', 0, 1e6, v => (S.pre.wf = v));
  num('compareSat', 0, 1e6, v => (S.compare.sat = v));
  // the design task: start it (the plant, its set and the specifications of the task, no controller) or show its
  // reference design; the panels the task needs are added to those shown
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
  num('redOrder', 0, 100, v => (S.red.order = Math.round(v)));
  num('discTs', 0, 1e4, v => (S.disc.Ts = v));
  $<HTMLSelectElement>('discMethod').addEventListener('change', e => {
    S.disc.method = (e.target as HTMLSelectElement).value === 'zoh' ? 'zoh' : 'tustin';
    hooks.update();
  });
  $<HTMLInputElement>('shapeAlign').addEventListener('change', e => {
    S.align = (e.target as HTMLInputElement).checked;
    hooks.update();
  });
  // the panel Comparison of designs: keep the design of the settings (the oldest goes when the list is full)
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
  $<HTMLSelectElement>('preOrder').addEventListener('change', e => {
    S.pre.order = Number((e.target as HTMLSelectElement).value) === 2 ? 2 : 1;
    hooks.update();
  });
  num('normW0', 1e-6, 1e7, v => (S.norm.w0 = v));
  $<HTMLInputElement>('uncOn').addEventListener('change', e => {
    S.unc.on = (e.target as HTMLInputElement).checked;
    $('uncBox').hidden = !S.unc.on;
    hooks.update();
  });
  $<HTMLSelectElement>('uncMode').addEventListener('change', e => {
    const v = (e.target as HTMLSelectElement).value;
    if (v === 'mult' || v === 'add') S.unc.mode = v;
    hooks.update();
  });
  for (let i = 0; i < MAX_RANGES; i++)
    for (const id of [`uncKey${i}`, `uncLo${i}`, `uncHi${i}`])
      $(id).addEventListener('change', () => {
        S.unc.ranges = readRanges();
        hooks.update();
      });
  num('uncN', 2, 9, v => (S.unc.n = Math.round(v)));
  num('uncDelay', 0, 1e4, v => (S.unc.delay = v));
  num('uncR0', 1e-9, 1e6, v => (S.unc.wI.r0 = v));
  num('uncRinf', 1e-9, 1e6, v => (S.unc.wI.rinf = v));
  num('uncTau', 1e-9, 1e9, v => (S.unc.wI.tau = v));
  $('uncFit').addEventListener('click', () => {
    const r = hooks.result();
    if (!r?.unc) return;
    // the additive error divided by |G| is the relative one
    const u = r.unc;
    S.unc.wI = fitWeightI(S.unc.mode === 'mult' ? u.envelope : u.envelope.map((e, i) => e / u.nominal[i]), r.w);
    buildUncertainty();
    hooks.update();
  });
  num('normTheta', -360, 360, v => (S.norm.theta = v));
  $<HTMLSelectElement>('blockMode').addEventListener('change', e => {
    S.block.mode = (e.target as HTMLSelectElement).value === 'plant' ? 'plant' : 'loop';
    hooks.update();
  });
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
  $<HTMLInputElement>('gerrOn').addEventListener('change', e => {
    S.gerr.on = (e.target as HTMLInputElement).checked;
    $('gerrBox').hidden = !S.gerr.on;
    hooks.update();
  });
  $<HTMLSelectElement>('gerrWhere').addEventListener('change', e => {
    const v = (e.target as HTMLSelectElement).value;
    if (v === 'input' || v === 'output') S.gerr.where = v;
    hooks.update();
  });
  $<HTMLInputElement>('gerrE').addEventListener('change', e => {
    const inp = e.target as HTMLInputElement,
      parts = inp.value
        .split(/[\s,]+/)
        .filter(Boolean)
        .map(Number),
      ok = parts.length >= 1 && parts.length <= 4 && parts.every(x => Number.isFinite(x) && x > -1 && x <= 100);
    inp.classList.toggle('bad', !ok);
    if (ok) {
      S.gerr.e = parts;
      hooks.update();
    }
  });
  num('khWmax', 1e-9, 1e6, v => (S.kh.wmax = v));
  num('specOs', 0, 1e6, v => (S.spec.os = v));
  num('specTs', 0, 1e6, v => (S.spec.ts = v));
  num('specU', 0, 1e6, v => (S.spec.umax = v));
  for (const [id, k] of SPEC_CHECKS)
    $<HTMLInputElement>(id).addEventListener('change', e => {
      S.spec[k] = (e.target as HTMLInputElement).checked;
      hooks.update();
    });
  // the bounds are used when both are valid and of the same length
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
