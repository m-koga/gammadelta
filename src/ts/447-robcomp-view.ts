// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel Comparison of the robust designs =================
   The second textbook, chapter 14 (107-robcomp.ts): after Run the designs is pressed, the designs of the two books are
   made one at a time in a worker for the loop of the uncertain parameters of the settings (μ synthesis by D–K
   iteration takes some tens of seconds; a button stops them) and measured the same way. The first plot shows their nominal step responses, the second the
   upper bounds of μ of robust performance against frequency; the table gives for each the order, μ, k_m, the
   responses (nominal and the worst over the box), the largest period of a Tustin implementation and the time of the design. */
import { T } from './020-i18n.ts';
import { type SS } from './034-ss.ts';
import { type State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { type DesignMetrics, ROB_DESIGNS, type RobDesign, robFreqs, ROB_REDUCED_ORDER } from './107-robcomp.ts';
import { $, el, hooks } from './400-dom.ts';
import { addView } from './408-panel-views.ts';
import { addedDots, drawPlot } from './410-plot.ts';
import { work } from './411-worker.ts';
import { clearPlot, num, VARY_COLORS } from './412-view-kit.ts';
import { busyLine, goOn, haltSteps, isHalted, stepLater, stoppedLine } from './413-later.ts';
import { structureOrNote } from './426-ulft-views.ts';

// T: H∞ mixed sensitivity
// T: H∞ loop shaping
// T: LQG
// T: μ synthesis (D–K)
// T: μ reduced to order {n}
const NAMES: Record<RobDesign, string> = {
  mixsyn: 'H∞ mixed sensitivity',
  hinfls: 'H∞ loop shaping',
  lqg: 'LQG',
  mu: 'μ synthesis (D–K)',
  mured: 'μ reduced to order {n}',
};
const nameOf = (d: RobDesign) => T(NAMES[d], { n: ROB_REDUCED_ORDER });

interface Row {
  K: SS | null;
  ms: number;
  m: DesignMetrics | null;
}
let run: { key: string; rows: Partial<Record<RobDesign, Row>> } | null = null,
  wanted = false;

const keyOf = (r: Result, st: State) =>
  JSON.stringify([r.G, st.w, st.upar.pct[st.plant], st.shape, st.h2kf, st.gammaFactor, st.tEnd, st.align]);

// makes and measures the next design after the page is drawn, then draws the page again
function next(r: Result, st: State, w: number[]) {
  const c = run;
  if (!c || !wanted) return;
  const d = ROB_DESIGNS.find(x => !c.rows[x]);
  if (!d) return;
  const job = async () => {
    const us = structureOrNote(r, st);
    c.rows[d] = await work(
      'robcomp',
      'robustRow',
      d,
      st,
      r.G,
      w,
      c.rows.mu?.K ?? null,
      typeof us === 'string' ? null : us,
    );
    return false;
  };
  stepLater(c, job, () => run);
}

// T: Press Run the designs to make the designs one at a time (μ synthesis takes some tens of seconds)
// T: Making the designs: {k} of {n}
// T: Upper bound of μ (robust performance)
/** The panel Comparison of the robust designs */
function drawRobcomp(r: Result, st: State) {
  if (!st.panels.includes('robcomp')) return;
  const cs = $<HTMLCanvasElement>('rcStepPlot'),
    cm = $<HTMLCanvasElement>('rcMuPlot'),
    info = $('rcInfo');
  if (r.G.m !== 1 || r.G.p !== 1 || r.error || !wanted) {
    clearPlot(
      cs,
      r.G.m !== 1 || r.G.p !== 1
        ? T('For a single loop only (one input and one output)')
        : T('Press Run the designs to make the designs one at a time (μ synthesis takes some tens of seconds)'),
    );
    clearPlot(cm, '');
    info.replaceChildren();
    return;
  }
  const key = keyOf(r, st),
    w = robFreqs(r.w[0], r.w[r.w.length - 1]);
  if (!run || run.key !== key) run = { key, rows: {} };
  const c = run,
    done = ROB_DESIGNS.filter(d => c.rows[d]),
    colors = (d: RobDesign) => VARY_COLORS[ROB_DESIGNS.indexOf(d) % VARY_COLORS.length];
  drawPlot(cs, {
    xlabel: T('Time t (s)'),
    ylabel: T('Step response y'),
    series: done.flatMap(d => {
      const m = c.rows[d]?.m;
      return m && m.stable ? [{ x: m.step.t, y: m.step.y, color: colors(d), label: nameOf(d), width: 1.6 }] : [];
    }),
  });
  const withMu = done.filter(d => (c.rows[d]?.m?.muCurve.length ?? 0) > 0);
  if (withMu.length)
    drawPlot(cm, {
      xlog: true,
      xlabel: T('Angular frequency ω (rad/s)'),
      ylabel: T('Upper bound of μ (robust performance)') + ' (log₁₀)',
      series: [
        ...withMu.map(d => ({
          x: c.rows[d]!.m!.muFreqs,
          y: c.rows[d]!.m!.muCurve.map(v => Math.log10(Math.max(v, 1e-6))),
          color: colors(d),
          label: nameOf(d),
          width: 1.6,
        })),
        { x: w, y: w.map(() => 0), color: '#b9b0c9', label: '', width: 1 },
        ...withMu.map(d =>
          addedDots(
            c.rows[d]!.m!.muFreqs,
            c.rows[d]!.m!.muCurve.map(v => Math.log10(Math.max(v, 1e-6))),
            c.rows[d]!.m!.muAdded,
            colors(d),
            d === withMu[withMu.length - 1] ? T('frequencies added around the peaks') : '',
          ),
        ),
      ],
    });
  else clearPlot(cm, typeof structureOrNote(r, st) === 'string' ? String(structureOrNote(r, st)) : '');
  const todo = done.length < ROB_DESIGNS.length;
  info.replaceChildren(
    resultTable(c),
    ...(todo && !isHalted(c)
      ? [el('p', 'note', T('Making the designs: {k} of {n}', { k: done.length, n: ROB_DESIGNS.length }))]
      : []),
    ...(todo && isHalted(c)
      ? [stoppedLine(() => goOn(c), T('Stopped'), T('Continue'))]
      : todo
        ? [busyLine('', () => haltSteps(c, 'robcomp'))]
        : []),
  );
  next(r, st, w);
}

// T: Design
// T: Order
// T: Margin k_m
// T: Overshoot (%)
// T: Settling time (s)
// T: Worst overshoot (%)
// T: Worst settling time (s)
// T: Largest period, Tustin (s)
// T: Time of the design (ms)
// T: (computing)
// T: unstable
/** The table of the designs */
function resultTable(c: NonNullable<typeof run>) {
  const t = el('table', 'variants'),
    head = el('tr');
  for (const h of [
    T('Design'),
    T('Order'),
    T('Peak of μ'),
    T('Margin k_m'),
    T('Overshoot (%)'),
    T('Settling time (s)'),
    T('Worst overshoot (%)'),
    T('Worst settling time (s)'),
    T('Largest period, Tustin (s)'),
    T('Time of the design (ms)'),
  ])
    head.append(el('th', '', h));
  t.append(head);
  const f = (x: number, d = 3) => (Number.isFinite(x) ? num(x, d) : x === Infinity ? '∞' : '—');
  for (const d of ROB_DESIGNS) {
    const tr = el('tr'),
      row = c.rows[d],
      cell = (x: string, cls = '') => tr.append(el('td', cls, x));
    cell(nameOf(d));
    if (!row) cell(isHalted(c) ? '—' : T('(computing)'));
    else if (!row.m) cell('—');
    else if (!row.m.stable) cell(T('unstable'), 'err');
    else {
      const m = row.m;
      cell(String(m.order));
      cell(f(m.muRP), m.muRP < 1 ? 'ok' : m.muRP >= 1 ? 'err' : '');
      cell(f(m.km), m.km > 1 ? 'ok' : m.km <= 1 ? 'err' : '');
      cell(f(m.overshoot));
      cell(f(m.settling));
      cell(f(m.worstOvershoot));
      cell(f(m.worstSettling));
      cell(m.hmax > 0 ? num(m.hmax, 2) : '—');
      cell(num(row.ms, 3));
    }
    t.append(tr);
  }
  return t;
}

addView('robcomp', {
  draw: drawRobcomp,
  init: () =>
    $('rcRun').addEventListener('click', () => {
      wanted = true;
      if (run) goOn(run);
      hooks.update();
    }),
});
