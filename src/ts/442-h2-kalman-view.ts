// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel H2 control and the Kalman filter =================
   The second textbook, chapter 9 (102-h2-kalman.ts): the plant of the settings with process noise w (with u) and
   measurement noise v of the intensities W and V. The first plot shows the output: with a known unit step of u, the
   true y, the measured y + v and the estimate Cx̂ of the Kalman filter; for the LQG loop, y with the H2 controller and
   y of the plant without control under the same w. The second plot shows one state chosen and its estimate, with the
   band x̂ ± 2σ of the steady error covariance P. The table gives L, the standard deviations √P_ii against the RMS of
   the errors in the simulation, the poles of the filter, the LQR gain K and its poles, the H2 norm of the LQG loop
   and the two parts of its square, and whether the closed-loop poles are those of the regulator and the filter. */
import { T } from './020-i18n.ts';
import type { Complex } from './030-matrix.ts';
import { statesOf } from './050-models.ts';
import { plantSys } from './051-entered-plant.ts';
import { S, type State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { h2Panel, samePoles } from './102-h2-kalman.ts';
import { $, el } from './400-dom.ts';
import { table, yesNo, type Row } from './402-tables.ts';
import { addView } from './408-panel-views.ts';
import { drawPlot } from './410-plot.ts';
import { clearPlot, complexText, num } from './412-view-kit.ts';
import { numberInput, onChange } from './422-settings-events.ts';

const list = (v: number[]) => `[${v.map(x => num(x)).join(', ')}]`,
  // a matrix as its rows (a column vector as one list)
  matrix = (M: number[][]) => (M[0]?.length === 1 ? list(M.map(r => r[0])) : M.map(list).join(' ')),
  poles = (zs: Complex[]) =>
    zs
      .slice()
      .sort((a, b) => b.re - a.re || b.im - a.im)
      .map(complexText)
      .join(', ');

// the names of the states of the plant, and the labels of their axes (x₁, x₂, … when it has no physical states)
function stateNames(st: State, n: number): { names: string[]; axes: string[] } {
  const info = statesOf(st.plant),
    has = info.length === n,
    bare = (i: number) => `x${'₀₁₂₃₄₅₆₇₈₉'[i + 1] ?? i + 1}`;
  return {
    names: Array.from({ length: n }, (_, i) => (has ? `${info[i].sym}: ${T(info[i].name, info[i].vars)}` : bare(i))),
    axes: Array.from({ length: n }, (_, i) => (has ? `${info[i].sym} (${info[i].unit})` : bare(i))),
  };
}

// T: State shown
// keeps the list of the states of the select in step with the plant
function fillStates(names: string[], k: number) {
  const sel = $<HTMLSelectElement>('h2State');
  if (sel.options.length !== names.length || [...sel.options].some((o, i) => o.textContent !== names[i]))
    sel.replaceChildren(...names.map((nm, i) => Object.assign(el('option', '', nm), { value: String(i) })));
  sel.value = String(k);
}

// T: The Kalman filter cannot be made for this plant (the Riccati equation has no stabilizing solution)
// T: true y
// T: measured y + v
// T: estimate Cx̂
// T: y with the H2 controller
// T: y without control
// T: Output y
// T: true state
// T: estimate x̂
// T: x̂ ± 2σ
/** The panel H2 control and the Kalman filter */
function drawH2(_r: Result, st: State) {
  if (!st.panels.includes('h2kf')) return;
  const co = $<HTMLCanvasElement>('h2Out'),
    cx = $<HTMLCanvasElement>('h2X');
  let G;
  try {
    G = plantSys(st);
  } catch {
    return clearPlot(co, '');
  }
  const d = G.n ? h2Panel(G, st.h2kf) : null;
  if (!d) {
    clearPlot(
      co,
      T('The Kalman filter cannot be made for this plant (the Riccati equation has no stabilizing solution)'),
    );
    clearPlot(cx, '');
    $('h2Info').replaceChildren();
    return;
  }
  const { run } = d,
    lqg = st.h2kf.loop === 'lqg' && d.h2 !== null,
    k = Math.min(st.h2kf.state, G.n - 1),
    { names, axes } = stateNames(st, G.n),
    yh = run.xh[0].map((_, j) => G.C[0].reduce((s, c, i) => s + c * run.xh[i][j], 0) + G.D[0][0] * run.u[0][j]);
  fillStates(names, k);
  drawPlot(co, {
    xlabel: T('Time t (s)'),
    ylabel: T('Output y'),
    series: lqg
      ? [
          { x: run.t, y: run.yOpen![0], color: '#9aa4b5', label: T('y without control'), width: 1 },
          { x: run.t, y: run.y[0], color: '#1f1a2b', label: T('y with the H2 controller'), width: 1.6 },
        ]
      : [
          { x: run.t, y: run.ym[0], color: '#c9cfda', label: T('measured y + v'), width: 0.8 },
          { x: run.t, y: run.y[0], color: '#1f1a2b', label: T('true y'), width: 1.8 },
          { x: run.t, y: yh, color: '#2a6fdb', label: T('estimate Cx̂'), width: 1.4, dash: [6, 3] },
        ],
  });
  const band = 2 * d.sd[k];
  drawPlot(cx, {
    xlabel: T('Time t (s)'),
    ylabel: axes[k],
    series: [
      { x: run.t, y: run.xh[k].map(v => v + band), color: '#9fc0f0', label: T('x̂ ± 2σ'), width: 1, dash: [3, 3] },
      { x: run.t, y: run.xh[k].map(v => v - band), color: '#9fc0f0', label: '', width: 1, dash: [3, 3] },
      { x: run.t, y: run.x[k], color: '#1f1a2b', label: T('true state'), width: 1.8 },
      { x: run.t, y: run.xh[k], color: '#2a6fdb', label: T('estimate x̂'), width: 1.4 },
    ],
  });
  $('h2Info').replaceChildren(table(rows(d)));
}

// T: Kalman gain L
// T: Standard deviations of the estimation errors √P_ii
// T: RMS of the estimation errors in the simulation (second half)
// T: Poles of the filter A − LC
// T: LQR gain K (Q = CᵀC, R = ρI)
// T: Poles of the regulator A − BK
// T: H2 norm of the LQG loop from [w; v] to [y; √ρ u]
// T: Its square = tr(CᵀC P) + tr(X L V Lᵀ)
// T: Closed-loop poles = those of A − BK and A − LC
// T: The H2 controller needs a strictly proper plant (D = 0)
/** The rows of the table */
function rows(d: NonNullable<ReturnType<typeof h2Panel>>): Row[] {
  const L = d.kal.L,
    head: Row[] = [
      [T('Kalman gain L'), matrix(L)],
      [T('Standard deviations of the estimation errors √P_ii'), list(d.sd)],
      [T('RMS of the estimation errors in the simulation (second half)'), list(d.rms)],
      [T('Poles of the filter A − LC'), poles(d.kal.poles)],
    ];
  const h = d.h2;
  if (!h) return [...head, [T('The H2 controller needs a strictly proper plant (D = 0)'), '']];
  return [
    ...head,
    [T('LQR gain K (Q = CᵀC, R = ρI)'), h.reg.K.length === 1 ? list(h.reg.K[0]) : matrix(h.reg.K)],
    [T('Poles of the regulator A − BK'), poles(h.reg.poles)],
    [T('H2 norm of the LQG loop from [w; v] to [y; √ρ u]'), num(h.h2)],
    [T('Its square = tr(CᵀC P) + tr(X L V Lᵀ)'), `${num(h.est)} + ${num(h.con)} = ${num(h.est + h.con)}`],
    [T('Closed-loop poles = those of A − BK and A − LC'), ...yesNo(samePoles(h.poles, h.reg.poles, h.kal.poles))],
  ];
}

addView('h2kf', {
  draw: drawH2,
  build: () => {
    const d = S.h2kf;
    $<HTMLInputElement>('h2W').value = String(d.W);
    $<HTMLInputElement>('h2V').value = String(d.V);
    $<HTMLInputElement>('h2Rho').value = String(d.rho);
    $<HTMLSelectElement>('h2Loop').value = d.loop;
    $<HTMLInputElement>('h2Seed').value = String(d.seed);
  },
  init: () => {
    numberInput('h2W', 1e-12, 1e12, v => (S.h2kf.W = v));
    numberInput('h2V', 1e-12, 1e12, v => (S.h2kf.V = v));
    numberInput('h2Rho', 1e-9, 1e9, v => (S.h2kf.rho = v));
    numberInput('h2Seed', 0, 1e9, v => (S.h2kf.seed = Math.round(v)));
    onChange<HTMLSelectElement>('h2Loop', s => (S.h2kf.loop = s.value as 'est' | 'lqg'));
    onChange<HTMLSelectElement>('h2State', s => (S.h2kf.state = Number(s.value)));
  },
});
