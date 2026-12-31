// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel Linear matrix inequalities =================
   An LMI F(x) ⪰ 0 of two variables (055-lmi-plane.ts): its feasible set on the plane, the semidefinite program
   minimize cᵀx over it with the path of the iterates of the interior-point method and the line cᵀx = the optimal cost,
   the gap and the residual of each iterate, and a table of the solution, the primal and dual costs, the gap and the
   smallest eigenvalue of each block (for the Lyapunov inequality also the eigenvalues of A). */
import { T } from './020-i18n.ts';
import { asError } from './040-parser.ts';
import { LMI_RANGES, type LmiExample, lmiPlane, lmiSolve } from './055-lmi-plane.ts';
import { S, type State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { $ } from './400-dom.ts';
import { table, yesNo, type Row } from './402-tables.ts';
import { addView } from './408-panel-views.ts';
import { drawPlot } from './410-plot.ts';
import { clearPlot, complexText, num } from './412-view-kit.ts';
import { options } from './420-settings.ts';
import { fieldSelect, numberInput, onChange } from './422-settings-events.ts';

// T: Schur complement [[x₁, 1], [1, x₂]] ⪰ 0
// T: Lyapunov inequality of A (X₂₂ = 1)
// T: F₀ + x₁F₁ + x₂F₂ ⪰ 0 (entered)
const EXAMPLES: [LmiExample, string][] = [
  ['schur', 'Schur complement [[x₁, 1], [1, x₂]] ⪰ 0'],
  ['lyap', 'Lyapunov inequality of A (X₂₂ = 1)'],
  ['custom', 'F₀ + x₁F₁ + x₂F₂ ⪰ 0 (entered)'],
];
// the solution and the plane of the settings of the last drawing
let kept: { key: string; sol: ReturnType<typeof lmiSolve>; plane: ReturnType<typeof lmiPlane> } | null = null;

// T: The range of x₁ and that of x₂ must each go from low to high
// T: feasible set F(x) ≻ 0
// T: iterates of the interior-point method
// T: solution
// T: cᵀx = optimal cost
/** The panel Linear matrix inequalities */
function drawLmi(_r: Result, st: State) {
  const cv = $<HTMLCanvasElement>('lmiPlot'),
    cg = $<HTMLCanvasElement>('lmiGapPlot'),
    info = $('lmiInfo');
  if (!st.panels.includes('lmi')) return;
  showRows(st.lmi.ex);
  const [a, b, c, d] = st.lmi.range,
    note = (t: string) => {
      clearPlot(cv, t);
      clearPlot(cg, '');
      info.replaceChildren();
    };
  if (!(a < b && c < d)) return note(T('The range of x₁ and that of x₂ must each go from low to high'));
  const key = JSON.stringify(st.lmi);
  if (kept?.key !== key) {
    try {
      kept = { key, sol: lmiSolve(st.lmi), plane: lmiPlane(st.lmi) };
    } catch (e) {
      kept = null;
      const er = asError(e);
      return note(T(er.message, er.vars));
    }
  }
  const { sol, plane } = kept,
    fx: number[] = [],
    fy: number[] = [];
  plane.xs.forEach((x, i) =>
    plane.ys.forEach((y, j) => {
      if (plane.feasible[i][j]) {
        fx.push(x);
        fy.push(y);
      }
    }),
  );
  const path = sol.path ?? [],
    solved = sol.status === 'optimal';
  drawPlot(cv, {
    xlabel: 'x₁',
    ylabel: 'x₂',
    xlim: [a, b],
    ylim: [c, d],
    series: [
      { x: fx, y: fy, color: '#b9dcc6', label: T('feasible set F(x) ≻ 0'), dots: true },
      ...(solved ? [levelLine(st.lmi.c, sol.cost, a, b, c, d)] : []),
      {
        x: path.map(p => p.x[0]),
        y: path.map(p => p.x[1]),
        color: '#d9452b',
        label: T('iterates of the interior-point method'),
        width: 1.4,
      },
      { x: path.map(p => p.x[0]), y: path.map(p => p.x[1]), color: '#d9452b', label: '', dots: true },
      ...(solved ? [{ x: [sol.x[0]], y: [sol.x[1]], color: '#1f1a2b', label: T('solution'), dots: true }] : []),
    ],
  });
  drawGap(cg, path);
  info.replaceChildren(table(rowsOf(st, sol, fx.length, plane.xs.length * plane.ys.length)));
}

/** The line cᵀx = cost across the range (vertical when c₂ = 0) */
function levelLine(cc: number[], cost: number, a: number, b: number, c: number, d: number) {
  const line =
    Math.abs(cc[1]) > 1e-12
      ? { x: [a, b], y: [(cost - cc[0] * a) / cc[1], (cost - cc[0] * b) / cc[1]] }
      : { x: [cost / cc[0], cost / cc[0]], y: [c, d] };
  return { ...line, color: '#2a6fdb', label: T('cᵀx = optimal cost'), dash: [6, 4], width: 1.4 };
}

// T: Iteration
// T: log₁₀ of the gap and the residual
// T: gap tr(F(x)Z)
// T: largest residual
/** The gap and the largest residual of each iterate, in log₁₀ */
function drawGap(cv: HTMLCanvasElement, path: { gap: number; residual: number }[]) {
  const k = path.map((_, i) => i),
    lg = (v: number) => (v > 0 ? Math.log10(v) : NaN);
  drawPlot(cv, {
    xlabel: T('Iteration'),
    ylabel: T('log₁₀ of the gap and the residual'),
    series: [
      { x: k, y: path.map(p => lg(p.gap)), color: '#b0368f', label: T('gap tr(F(x)Z)'), width: 1.8 },
      {
        x: k,
        y: path.map(p => lg(p.residual)),
        color: '#5b8bd9',
        label: T('largest residual'),
        width: 1.4,
        dash: [5, 3],
      },
    ],
  });
}

// T: Status
// T: solved
// T: not converged within the most steps
// T: stopped (no interior point, or unbounded)
// T: Solution x
// T: Primal cost cᵀx
// T: Dual cost −Σ tr(F₀Z)
// T: Duality gap
// T: Iterations
// T: Smallest eigenvalue of {name} at the solution
// T: Points of the grid in the feasible set
// T: Eigenvalues of A
// T: A is stable
/** The rows of the table of the panel */
function rowsOf(st: State, sol: ReturnType<typeof lmiSolve>, inside: number, total: number): Row[] {
  const status: Row =
    sol.status === 'optimal'
      ? [T('Status'), T('solved'), 'ok']
      : [
          T('Status'),
          sol.status === 'maxiter'
            ? T('not converged within the most steps')
            : T('stopped (no interior point, or unbounded)'),
          'err',
        ];
  const rows: Row[] = [
    status,
    [T('Solution x'), `(${num(sol.x[0])}, ${num(sol.x[1])})`],
    [T('Primal cost cᵀx'), num(sol.cost)],
    [T('Dual cost −Σ tr(F₀Z)'), num(sol.dual)],
    [T('Duality gap'), sol.gap.toExponential(2)],
    [T('Iterations'), String(sol.iterations)],
    ...sol.names.map((n, k): Row => [
      T('Smallest eigenvalue of {name} at the solution').replace('{name}', n),
      sol.minEigs[k].toExponential(2),
    ]),
    [T('Points of the grid in the feasible set'), `${inside} / ${total}`],
  ];
  if (st.lmi.ex === 'lyap' && sol.eigA)
    rows.push(
      [T('Eigenvalues of A'), sol.eigA.map(complexText).join(', ')],
      [T('A is stable'), ...yesNo(sol.eigA.every(z => z.re < 0))],
    );
  return rows;
}

/** Shows the inputs of the example: A for the Lyapunov inequality, F₀, F₁, F₂ for the entered LMI */
function showRows(ex: LmiExample) {
  $('lmiARow').hidden = ex !== 'lyap';
  $('lmiFRow').hidden = ex !== 'custom';
}
const INPUTS: [string, (v: number) => void, () => number][] = [
  ['lmiC1', v => (S.lmi.c[0] = v), () => S.lmi.c[0]],
  ['lmiC2', v => (S.lmi.c[1] = v), () => S.lmi.c[1]],
  ['lmiX0', v => (S.lmi.range[0] = v), () => S.lmi.range[0]],
  ['lmiX1', v => (S.lmi.range[1] = v), () => S.lmi.range[1]],
  ['lmiY0', v => (S.lmi.range[2] = v), () => S.lmi.range[2]],
  ['lmiY1', v => (S.lmi.range[3] = v), () => S.lmi.range[3]],
];
/** The inputs of the panel from the settings */
function buildLmi() {
  options(
    'lmiEx',
    EXAMPLES.map(([k, n]): [string, string] => [k, T(n)]),
    S.lmi.ex,
  );
  $<HTMLInputElement>('lmiA').value = S.lmi.A;
  S.lmi.F.forEach((t, i) => ($<HTMLInputElement>(`lmiF${i}`).value = t));
  for (const [id, , get] of INPUTS) $<HTMLInputElement>(id).value = String(get());
  showRows(S.lmi.ex);
}
function initLmi() {
  // a new example: its range of the plane and its cost
  fieldSelect('lmiEx', 'lmi.ex', () => {
    S.lmi.range = LMI_RANGES[S.lmi.ex].slice();
    S.lmi.c = S.lmi.ex === 'lyap' ? [1, 0] : [1, 1];
    buildLmi();
  });
  onChange<HTMLInputElement>('lmiA', i => (S.lmi.A = i.value));
  [0, 1, 2].forEach(k => onChange<HTMLInputElement>(`lmiF${k}`, i => (S.lmi.F[k] = i.value)));
  for (const [id, set] of INPUTS) numberInput(id, -1e6, 1e6, set);
}

addView('lmi', { draw: drawLmi, build: buildLmi, init: initLmi });
