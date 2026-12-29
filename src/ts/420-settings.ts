// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings panel =================
   The settings panel made from S: the inputs of the tables of 050 (plants, PID, the compensator, weights), each
   change of which writes into S and calls update(), and the values of the other inputs, whose events are in
   422-settings-events.ts (the inputs of the panels are written by their views: 408-panel-views.ts). */
import { T } from './020-i18n.ts';
import { MODELS, PID_PARAMS, SHAPE_PARAMS, statesOf, WEIGHT_PARAMS, type Param } from './050-models.ts';
import { ENTERED, enteredPlant, plantParams, plantSys } from './051-entered-plant.ts';
import { DIST_NAMES, DIST_PLACES, REF_NAMES } from './056-signal-kinds.ts';
import { CTRL_KINDS, ctrlDef, MAX_RANGES, type CtrlKind } from './059-kinds.ts';
import { S } from './060-state.ts';
import { hasUModel } from './054-umodels.ts';
import { plantSketch } from './415-plant-sketch.ts';
import { buildCtrlTabs } from './418-ctrl-tabs.ts';
import { texSpan } from './407-tex.ts';
import { $, el, liveNumber } from './400-dom.ts';
import { buildViews } from './408-panel-views.ts';

/** The name of a kind of controller, in the language of the page */
export const ctrlName = (k: CtrlKind): string => T(ctrlDef(k).name);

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
      liveNumber(
        inp,
        v => v >= p.min && v <= p.max,
        v => (obj()[p.key] = v),
      );
      row.append(name, inp);
      // the unit of a parameter of a physical model, after its value
      if (p.unit !== undefined) {
        row.classList.add('with-unit');
        row.append(el('span', 'unit', p.unit));
      }
      return row;
    }),
  );
}

// T: States
// T: Initial state
// T: State
// T: x₁, x₂, … are the states of the matrices A, B, C, D entered.
// T: x₁, x₂, … are the states of the state-space model of the transfer function (the panel State-space model of the plant shows it).
// the initial state of a plant that is not a physical model: one input for each state of its state-space model (the
// matrices entered, or the realization of its transfer function), with a note of what these states are
function realizationStates(box: HTMLElement) {
  let n = 0;
  try {
    n = plantSys(S).n;
  } catch {
    n = 0;
  }
  box.hidden = n === 0;
  if (!n) return box.replaceChildren();
  const sub = (i: number) => String(i + 1).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]),
    rows = el('div', 'params');
  paramRows(
    rows,
    Array.from({ length: n }, (_, i) => ({
      key: `x${i + 1}`,
      sym: `x${sub(i)}(0)`,
      name: T('State'),
      def: 0,
      min: -1e6,
      max: 1e6,
    })),
    () => {
      const x = (S.x0[S.plant] ??= {});
      for (let i = 0; i < n; i++) x[`x${i + 1}`] ??= 0;
      return x;
    },
  );
  const note = el(
    'p',
    'note',
    S.plant === 'ss'
      ? T('x₁, x₂, … are the states of the matrices A, B, C, D entered.')
      : T(
          'x₁, x₂, … are the states of the state-space model of the transfer function (the panel State-space model of the plant shows it).',
        ),
  );
  box.replaceChildren(el('h4', '', T('Initial state')), note, rows);
}
// what the states of a physical model are (symbol, meaning, unit) and its initial state, one input for each state;
// for another plant, the initial state of its state-space model
function buildStates() {
  const box = $('plantStates'),
    states = statesOf(S.plant);
  if (!states.length) return realizationStates(box);
  box.hidden = false;
  const table = el('table', 'states');
  states.forEach((s, i) => {
    const tr = el('tr');
    tr.append(
      el('td', 'sym', `x${'₁₂₃₄₅₆₇₈₉'[i]} = ${s.sym}`),
      el('td', '', T(s.name, s.vars)),
      el('td', 'unit', s.unit),
    );
    table.append(tr);
  });
  const rows = el('div', 'params');
  paramRows(
    rows,
    states.map((s, i) => ({
      key: `x${i + 1}`,
      sym: `x${'₁₂₃₄₅₆₇₈₉'[i]}(0)`,
      name: T(s.name, s.vars),
      def: 0,
      min: -1e6,
      max: 1e6,
    })),
    () => (S.x0[S.plant] ??= Object.fromEntries(states.map((_, i) => [`x${i + 1}`, 0]))),
  );
  box.replaceChildren(el('h4', '', T('States')), table, el('h4', '', T('Initial state')), rows);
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
// the frame H∞ design of the card Controller: after the weights for mixed sensitivity, which they define, else after
// the compensator; its γ and the norm γ bounds, as a displayed formula under its sentence
function buildHinfBox(kind: ReturnType<typeof ctrlDef>) {
  const hinf = $('hinfBox');
  hinf.hidden = !kind.gamma;
  if (kind.weights) $('mixParams').after(hinf);
  else $('mixParams').before(hinf);
  $('gammaLabel').textContent = kind.gamma ?? '';
  $('mixNote').textContent = kind.weights ? T('The controller K makes') : T('The controller K∞ makes');
  $('mixFormula').innerHTML = kind.weights
    ? texSpan(
        '\\left\\|\\begin{bmatrix} W_S S \\\\ W_u K S \\\\ W_T T \\end{bmatrix}\\right\\|_\\infty < \\gamma',
        '‖[W_S S; W_u KS; W_T T]‖∞ < γ',
      )
    : texSpan(
        // the shaped plant G_s = G W₁ on a second line, to fit the card
        '\\begin{gathered}\\left\\|\\begin{bmatrix} I \\\\ K_\\infty \\end{bmatrix}(I + G_s K_\\infty)^{-1}\\begin{bmatrix} I & G_s \\end{bmatrix}\\right\\|_\\infty < \\gamma \\\\ G_s = G W_1\\end{gathered}',
        '‖[I; K∞](I + G_s K∞)⁻¹[I G_s]‖∞ < γ,  G_s = G W₁',
      );
}
// the cards Plant and Controller: the example and its parameters, the kind of controller and the inputs it uses
function buildPlantAndController() {
  options(
    'plantSel',
    [
      ...Object.entries(MODELS).map(([k, m]) => [k, T(m.name)]),
      ...Object.entries(ENTERED).map(([k, n]) => [k, T(n)]),
    ] as [string, string][],
    S.plant,
  );
  // the sketch of an example plant (none for a plant entered by the user)
  const sketch = $('plantSketch');
  sketch.innerHTML = plantSketch(S.plant);
  sketch.hidden = !sketch.innerHTML;
  if (S.plant in MODELS) sketch.setAttribute('aria-label', T(MODELS[S.plant as keyof typeof MODELS].name));
  paramRows($('plantParams'), plantParams(S.plant), () => S.p[S.plant]);
  buildEntered();
  options(
    'ctrlSel',
    CTRL_KINDS.map(k => [k, ctrlName(k)]),
    S.ctrl,
  );
  paramRows($('pidParams'), PID_PARAMS, () => S.pid);
  paramRows($('shapeParams'), SHAPE_PARAMS, () => S.shape);
  // the inputs the kind of controller uses (059-kinds.ts), each transfer function in its own box with its formula
  const kind = ctrlDef(S.ctrl);
  $('pidBox').hidden = !kind.pid;
  const dec = S.ctrl === 'decouple',
    pidText = 'K_P + K_I/s + K_D s/(τ s + 1)';
  $('pidTitle').textContent = dec ? T('PID of each loop C(s)') : T('PID controller K(s)');
  $('pidBox').dataset.label = dec ? 'C(s)' : 'K(s)';
  const pidTex = 'K_P + \\dfrac{K_I}{s} + \\dfrac{K_D s}{\\tau s + 1}';
  $('pidFormula').innerHTML = texSpan(
    dec ? `K(s) = G(0)^{-1} C(s),\\quad C(s) = ${pidTex}` : `K(s) = ${pidTex}`,
    dec ? `K(s) = G(0)⁻¹ C(s),  C(s) = ${pidText}` : `K(s) = ${pidText}`,
  );
  $('shapeBox').hidden = !kind.shape;
  const K = kind.w1 ? 'W₁(s)' : 'K(s)';
  $('shapeBox').dataset.label = K;
  $('shapeTitle').textContent = kind.w1 ? T('Shaping weight W₁(s)') : T('Compensator K(s)');
  $('shapeFormula').innerHTML = texSpan(
    // on three lines, to fit the card: the gain and PI, the lead or lag, the notch and the filter
    `\\begin{aligned}${kind.w1 ? 'W_1(s)' : 'K(s)'} &= k\\,\\dfrac{s + \\omega_I}{s}` +
      '\\cdot\\dfrac{1 + \\sqrt{\\alpha}\\,s/\\omega_m}{1 + s/(\\sqrt{\\alpha}\\,\\omega_m)} \\\\ ' +
      '&\\quad\\cdot\\dfrac{s^2 + 2\\zeta_z\\omega_n s + \\omega_n^2}{s^2 + 2\\zeta_p\\omega_n s + \\omega_n^2}' +
      '\\cdot\\dfrac{1}{s/\\omega_f + 1}\\end{aligned}',
    `${K} = k · (s + ω_I)/s · ` +
      T('lead (1 + √α s/ω_m)/(1 + s/(√α ω_m)) · notch (s² + 2ζ_z ω_n s + ω_n²)/(s² + 2ζ_p ω_n s + ω_n²)') +
      ' · 1/(s/ω_f + 1)',
  );
  $('shapeW1Note').hidden = !kind.w1;
  $('alignRow').hidden = !kind.w1;
  $<HTMLInputElement>('shapeAlign').checked = S.align;
  // the weights are shown for every controller: they design the H∞ controller and evaluate the performance
  const weight = (keys: string[]) => WEIGHT_PARAMS.filter(q => keys.includes(q.key));
  paramRows($('wsParams'), weight(['wb', 'M', 'A']), () => S.w);
  paramRows($('wtParams'), weight(['wt', 'MT', 'AT']), () => S.w);
  paramRows($('wuParams'), weight(['wu']), () => S.w);
  $('pidWeightNote').hidden = !!kind.weights;
  buildHinfBox(kind);
  $<HTMLInputElement>('gammaFactor').value = String(S.gammaFactor);
  $<HTMLInputElement>('preWf').value = String(S.pre.wf);
  $<HTMLSelectElement>('preOrder').value = String(S.pre.order);
  buildCtrlTabs(S.ctrl);
}
/** The texts of the entered plant (the one chosen shown), and the size of the plant */
export function buildEntered(texts = S.entered) {
  $('enteredSs').hidden = S.plant !== 'ss';
  $('enteredTf').hidden = S.plant !== 'tf';
  for (const k of ['A', 'B', 'C', 'D', 'G'] as const) {
    $<HTMLTextAreaElement>(`plant${k}`).value = texts[k];
    $<HTMLTextAreaElement>(`plant${k}`).classList.remove('bad');
    $(`plant${k}Err`).textContent = '';
  }
  const G = S.plant === 'ss' || S.plant === 'tf' ? enteredPlant(S.plant, texts).G : null;
  $('enteredSize').textContent = G ? T('{n} states, {m} inputs and {p} outputs', { n: G.n, m: G.m, p: G.p }) : '';
  buildStates();
}
/** The cards Reference, Disturbance, Measurement noise and Actuator saturation: the kinds, the channels of the plant, the values */
export function buildSignals() {
  options(
    'refKind',
    Object.entries(REF_NAMES).map(([k, v]) => [k, T(v)]),
    S.ref.kind,
  );
  options(
    'distKind',
    Object.entries(DIST_NAMES).map(([k, v]) => [k, T(v)]),
    S.dist.kind,
  );
  options(
    'distWhere',
    Object.entries(DIST_PLACES).map(([k, v]) => [k, T(v)]),
    S.dist.where,
  );
  // the channels: the inputs of the plant, or its outputs
  const G = plantSys(S),
    k = S.dist.where === 'input' ? G.m : G.p;
  if (S.dist.ch >= k) S.dist.ch = 0;
  options(
    'distCh',
    Array.from({ length: k }, (_, i) => [String(i), `${S.dist.where === 'input' ? 'u' : 'y'}${i + 1}`]),
    String(S.dist.ch),
  );
  $('distChRow').hidden = k < 2;
  $('refFreqRow').hidden = S.ref.kind !== 'sine';
  $('refAmpRow').hidden = S.ref.kind === 'none';
  $('distBox').hidden = S.dist.kind === 'none';
  $('distFreqRow').hidden = S.dist.kind !== 'sine';
  for (const [id, v] of [
    ['refAmp', S.ref.amp],
    ['refFreq', S.ref.freq],
    ['distAmp', S.dist.amp],
    ['distT0', S.dist.t0],
    ['distFreq', S.dist.freq],
    ['noiseSd', S.noise],
    ['satMax', S.sat.max],
  ] as const)
    $<HTMLInputElement>(id).value = String(v);
  $<HTMLInputElement>('satOn').checked = S.sat.on;
  $('satMaxRow').hidden = !S.sat.on;
}
// the card Simulation: the end time, the parameter varied by factors (not for an entered plant, which has no
// parameters), and the gain errors
function buildSimulation() {
  const ps = plantParams(S.plant);
  $('varyOn').closest('label')!.hidden = !ps.length;
  if (ps.length && !ps.some(p => p.key === S.vary.key)) S.vary.key = ps[0].key;
  options(
    'varyKey',
    ps.map(p => [p.key, `${T(p.name)} ${p.sym}`]),
    S.vary.key,
  );
  $<HTMLInputElement>('varyOn').checked = S.vary.on;
  $<HTMLInputElement>('varyFactors').value = S.vary.factors.join(', ');
  $('varyBox').hidden = !S.vary.on || !ps.length;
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
  buildUParams();
  buildSignals();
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
// T: The uncertain parameters are for the two-inertia systems, the mass-spring-damper and the first-order lag.
/** The card Uncertain parameters: the range of each parameter of the plant (% of its value) */
function buildUParams() {
  const box = $('uparRows'),
    ps = plantParams(S.plant);
  $<HTMLInputElement>('uparUnmod').checked = S.upar.unmod;
  $('uparUnmod').closest('label')!.hidden = !hasUModel(S.plant);
  if (!hasUModel(S.plant)) {
    box.replaceChildren(
      el(
        'p',
        'note',
        T('The uncertain parameters are for the two-inertia systems, the mass-spring-damper and the first-order lag.'),
      ),
    );
    return;
  }
  const pct = (S.upar.pct[S.plant] ??= {});
  paramRows(
    box,
    ps.map(p => ({ ...p, name: p.name, def: 0, min: 0, max: 99, unit: '%' })),
    () => new Proxy(pct, { get: (o, k: string) => o[k] ?? 0 }),
  );
  for (const sym of box.querySelectorAll('.sym')) sym.textContent = `${sym.textContent} ±`;
}
export function buildUncertainty() {
  const u = S.unc,
    ps = plantParams(S.plant);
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
