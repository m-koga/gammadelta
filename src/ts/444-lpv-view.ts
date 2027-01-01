// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel Gain scheduling and LPV =================
   The second textbook, chapter 11 (104-lpv.ts): one parameter of the example system varies over ±r %; the fixed
   robust H∞ state feedback (one Lyapunov matrix, any rate of variation) against the LPV gain K(θ) of a
   parameter-dependent Lyapunov matrix for the rate of a sinusoidal variation of period T. The first plot shows their
   norms with θ frozen over the range with the bounds of the LMIs; the second their responses to a unit step of the
   disturbance while θ varies, shown in the third; the table gives the rate, the bounds, the gains at the ends and the
   peaks of the responses. */
import { T } from './020-i18n.ts';
import type { Mat } from './030-matrix.ts';
import { MODELS, isModel, type Param, statesOf } from './050-models.ts';
import { S, type State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { lpvDesign, lpvRun } from './104-lpv.ts';
import { $, el } from './400-dom.ts';
import { table, type Row } from './402-tables.ts';
import { addView } from './408-panel-views.ts';
import { drawPlot } from './410-plot.ts';
import { clearPlot, later, num } from './412-view-kit.ts';
import { fieldNumber, fieldSelect } from './419-setting-inputs.ts';

const list = (K: Mat) => `[${K[0].map(v => num(v)).join(', ')}]`;
type Design = ReturnType<typeof lpvDesign>;
// the design for the inputs of the page, computed after the page is drawn (the LMIs take a few tenths of a second)
// and kept while the plant and the settings of the panel stay the same
const design = later<Design>((_r: Result, st: State) => JSON.stringify([st.plant, st.p[st.plant], st.lpv]));
// the simulation of each design (made for the same settings, so it is kept with it)
const runs = new WeakMap<object, ReturnType<typeof lpvRun>>();

// keeps the options of a select in step with a list of [value, label]
function fill(id: string, opts: [string, string][], value: string) {
  const sel = $<HTMLSelectElement>(id);
  if (
    sel.options.length !== opts.length ||
    opts.some(([v, l], i) => sel.options[i].value !== v || sel.options[i].textContent !== l)
  )
    sel.replaceChildren(...opts.map(([v, l]) => Object.assign(el('option', '', l), { value: v })));
  sel.value = value;
}

// T: with u
// the selects of the parameter and of the input of the disturbance, for the plant of the settings
function fillSelects(st: State) {
  if (!isModel(st.plant)) return;
  const params = MODELS[st.plant].params;
  if (!params.some(p => p.key === st.lpv.key)) st.lpv.key = params[0].key;
  fill(
    'lpvKey',
    params.map(p => [p.key, `${p.sym}: ${T(p.name)}`]),
    st.lpv.key,
  );
  const info = statesOf(st.plant),
    n = MODELS[st.plant].sys(st.p[st.plant]).n;
  if (st.lpv.w >= n) st.lpv.w = -1;
  fill(
    'lpvW',
    [
      ['-1', T('with u')],
      ...Array.from({ length: n }, (_, i): [string, string] => [String(i), `d(${info[i]?.sym ?? `x${i + 1}`})/dt`]),
    ],
    String(st.lpv.w),
  );
}

// T: For an example system whose parameters can vary
// T: B or C changes with this parameter: choose another (the LMIs need them fixed)
// T: The LMIs could not be solved
// T: Fixed robust gain
// T: LPV gain K(θ)
// T: fixed
// T: γ (fixed)
// T: γ (LPV)
// T: γ (frozen)
// T: Norm ‖T_zw‖∞ with θ frozen
// T: Response y to a unit step of w
// T: Parameter θ(t)
// T: Computing the LMIs…
/** The panel Gain scheduling and LPV */
function drawLpv(r: Result, st: State) {
  if (!st.panels.includes('lpv')) return;
  fillSelects(st);
  const d = design.get(r, st);
  if (d !== undefined) return show(st, d);
  clearPlot($<HTMLCanvasElement>('lpvFrozen'), T('Computing the LMIs…'));
  clearPlot($<HTMLCanvasElement>('lpvTime'), '');
  clearPlot($<HTMLCanvasElement>('lpvTheta'), '');
  $('lpvInfo').replaceChildren();
  design.run(
    r,
    st,
    () => lpvDesign(st, st.lpv),
    v => {
      if (S.panels.includes('lpv')) show(S, v);
    },
  );
}

/** The plots and the table of a design */
function show(st: State, d: Design) {
  const cf = $<HTMLCanvasElement>('lpvFrozen'),
    ct = $<HTMLCanvasElement>('lpvTime'),
    cth = $<HTMLCanvasElement>('lpvTheta'),
    fail = (msg: string) => {
      clearPlot(cf, msg);
      clearPlot(ct, '');
      clearPlot(cth, '');
      $('lpvInfo').replaceChildren();
    };
  if (!d) return fail(T('For an example system whose parameters can vary'));
  if (!d.poly.same) return fail(T('B or C changes with this parameter: choose another (the LMIs need them fixed)'));
  if (!d.fixed || !d.lpv || !d.frozen) return fail(T('The LMIs could not be solved'));
  const par: Param = d.poly.params.find(p => p.key === st.lpv.key)!,
    axis = par.unit ? `${par.sym} (${par.unit})` : par.sym,
    vs = d.grid.map(g => g.v),
    flat = (y: number) => vs.map(() => y);
  // the short names of the legend (the table gives the full ones), and room above the curves for it
  const top = Math.max(d.fixed.bound, ...d.grid.map(g => Math.max(g.fixed, g.lpv)).filter(Number.isFinite));
  drawPlot(cf, {
    xlabel: axis,
    ylabel: T('Norm ‖T_zw‖∞ with θ frozen'),
    ylim: [0, 1.4 * top],
    series: [
      { x: vs, y: d.grid.map(g => g.fixed), color: '#1f1a2b', label: T('fixed'), width: 1.8 },
      { x: vs, y: d.grid.map(g => g.lpv), color: '#2a6fdb', label: 'LPV', width: 1.8 },
      { x: vs, y: flat(d.fixed.bound), color: '#1f1a2b', label: T('γ (fixed)'), width: 1, dash: [6, 3] },
      { x: vs, y: flat(d.lpv.bound), color: '#2a6fdb', label: T('γ (LPV)'), width: 1, dash: [6, 3] },
      { x: vs, y: flat(d.frozen.bound), color: '#22a06b', label: T('γ (frozen)'), width: 1, dash: [2, 3] },
    ],
  });
  let run = runs.get(d);
  if (!run) runs.set(d, (run = lpvRun(d.poly, st.lpv, [() => d.fixed!.K, d.lpv.gainAt], 2 * st.lpv.period)));
  drawPlot(ct, {
    xlabel: T('Time t (s)'),
    ylabel: T('Response y to a unit step of w'),
    series: [
      { x: run.t, y: run.ys[0], color: '#1f1a2b', label: T('Fixed robust gain'), width: 1.6 },
      { x: run.t, y: run.ys[1], color: '#2a6fdb', label: T('LPV gain K(θ)'), width: 1.6 },
    ],
  });
  drawPlot(cth, {
    xlabel: T('Time t (s)'),
    ylabel: axis,
    series: [{ x: run.t, y: run.theta, color: '#f08c00', label: T('Parameter θ(t)'), width: 1.4 }],
  });
  const peak = (y: number[]) => Math.max(...y.map(Math.abs));
  $('lpvInfo').replaceChildren(table(rows(d, peak(run.ys[0]), peak(run.ys[1]))));
}

// T: Largest rate |dl/dt| of the variation (l from −1 to 1 over the range)
// T: Bound γ of the fixed gain (any rate)
// T: Bound γ of the LPV gain (this rate)
// T: Bound γ with θ frozen (rate 0)
// T: Largest norm with θ frozen: fixed, LPV
// T: Fixed gain K
// T: LPV gain at the ends K(θ_min), K(θ_max)
// T: Peak |y| in the simulation: fixed, LPV
// T: Distance of the plants from the polytope (relative)
/** The rows of the table */
function rows(d: NonNullable<ReturnType<typeof lpvDesign>>, pf: number, pl: number): Row[] {
  const worst = (k: 'fixed' | 'lpv') => Math.max(...d.grid.map(g => g[k]));
  return [
    [T('Largest rate |dl/dt| of the variation (l from −1 to 1 over the range)'), num(d.nu)],
    [T('Bound γ of the fixed gain (any rate)'), num(d.fixed!.bound)],
    [T('Bound γ of the LPV gain (this rate)'), num(d.lpv!.bound)],
    [T('Bound γ with θ frozen (rate 0)'), num(d.frozen!.bound)],
    [T('Largest norm with θ frozen: fixed, LPV'), `${num(worst('fixed'))}, ${num(worst('lpv'))}`],
    [T('Fixed gain K'), list(d.fixed!.K)],
    [
      T('LPV gain at the ends K(θ_min), K(θ_max)'),
      `${list(d.lpv!.gainAt(d.poly.lOf(d.poly.lo)))} ${list(d.lpv!.gainAt(d.poly.lOf(d.poly.hi)))}`,
    ],
    [T('Peak |y| in the simulation: fixed, LPV'), `${num(pf)}, ${num(pl)}`],
    [T('Distance of the plants from the polytope (relative)'), num(d.residual)],
  ];
}

addView('lpv', {
  draw: drawLpv,
  build: () => {
    const d = S.lpv;
    fillSelects(S);
    $<HTMLInputElement>('lpvR').value = String(d.r);
    $<HTMLInputElement>('lpvRho').value = String(d.rho);
    $<HTMLInputElement>('lpvT').value = String(d.period);
  },
  init: () => {
    fieldSelect('lpvKey', 'lpv.key');
    fieldSelect('lpvW', 'lpv.w');
    fieldNumber('lpvR', 'lpv.r');
    fieldNumber('lpvRho', 'lpv.rho');
    fieldNumber('lpvT', 'lpv.period');
  },
});
