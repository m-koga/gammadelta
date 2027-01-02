// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel Structured singular value μ =================
   μ of the loop M–Δ of the uncertain parameters over the frequencies (upper and lower bounds) with σ̄(M), the bound of
   one full block; the verdicts of robust stability by μ and by the small-gain theorem, the margin k_m of the real
   parameters and their worst combination; and the step responses of the plants at the vertices of the box, the one in
   the worst direction in bold. μ takes a second or more: it is computed in a worker after the page is drawn (a note
   and a button that stops it meanwhile), only when the panel is shown, and kept while its inputs stay the same. */
import { T } from './020-i18n.ts';
import { S, type State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { muPanel } from './099-structured.ts';
import { $ } from './400-dom.ts';
import { table, yesNo, type Row } from './402-tables.ts';
import { addView } from './408-panel-views.ts';
import { addedDots, drawPlot } from './410-plot.ts';
import { work } from './411-worker.ts';
import { clearPlot, num } from './412-view-kit.ts';
import { busyLine, later, stoppedLine } from './413-later.ts';
import { paramLabel, structureOrNote } from './426-ulft-views.ts';
import { fieldCheck } from './419-setting-inputs.ts';

type Done = ReturnType<typeof muPanel>;
/** The inputs μ depends on */
const keyOf = (r: Result, st: State) =>
  JSON.stringify([
    st.plant,
    st.p[st.plant],
    st.upar.pct[st.plant],
    r.K,
    r.w[0],
    r.w[r.w.length - 1],
    st.tEnd,
    st.upar.rp && st.w,
  ]);
// μ for the inputs of the page, computed after the page is drawn (it takes a few seconds)
const result = later<Done>('mu', keyOf);

// T: Computing μ…
// T: The nominal closed loop is unstable: μ needs a stable loop
/** The panel Structured singular value μ */

function drawMu(r: Result, st: State) {
  const cv = $<HTMLCanvasElement>('muPlot'),
    cs = $<HTMLCanvasElement>('muStepPlot'),
    info = $('muInfo');
  if (!st.panels.includes('mu')) return;
  const us = structureOrNote(r, st);
  if (typeof us === 'string' || !us.stable) {
    clearPlot(cv, typeof us === 'string' ? us : T('The nominal closed loop is unstable: μ needs a stable loop'));
    clearPlot(cs, '');
    info.replaceChildren();
    return;
  }
  const d = result.get(r, st);
  if (d) return show(st, d);
  const stopped = result.stopped(r, st);
  clearPlot(cv, stopped ? T('Stopped') : T('Computing μ…'));
  clearPlot(cs, '');
  if (stopped) return info.replaceChildren(stoppedLine(() => result.again()));
  info.replaceChildren(busyLine('', () => result.stop()));
  result.run(
    r,
    st,
    () => work('mu', 'mu', st, us, r.K, r.w[0], r.w[r.w.length - 1]),
    v => show(st, v),
  );
}

// T: upper bound of μ
// T: lower bound of μ
// T: Peak of μ (upper bound)
// T: Peak of the lower bound of μ
// T: Robustly stable (μ < 1)
// T: Stability margin k_m of the real parameters
// T: Worst combination of the parameters
// T: Frequency of the pole on the imaginary axis
// T: Robustly stable by the small-gain theorem (‖M‖∞ < 1)
// T: Vertices of the box with an unstable loop
// T: nominal
// T: vertices of the box
// T: worst vertex
const at = (v: number, w: number) => `${num(v)} (ω = ${Number.isFinite(w) ? num(w) : '∞'})`;
/** Draws a result of μ */
function show(st: State, d: Done) {
  const m = d.mu,
    cv = $<HTMLCanvasElement>('muPlot'),
    top = Math.max(1.2, ...m.upper, ...m.sigma.filter(Number.isFinite)) * 1.08;
  drawPlot(cv, {
    xlog: true,
    xlabel: T('Frequency ω (rad/s)'),
    ylabel: 'μ',
    ylim: [0, Math.min(top, 1.2 * Math.max(1.2, ...m.upper) + 1)],
    series: [
      { x: m.w, y: m.sigma, color: '#b0368f', label: 'σ̄(M)', dash: [2, 3] },
      { x: m.w, y: m.upper, color: '#1f1a2b', label: T('upper bound of μ'), width: 2.2 },
      { x: m.w, y: m.lower, color: '#2a6fdb', label: T('lower bound of μ'), dash: [6, 4] },
      ...(d.rp ? [{ x: d.rp.w, y: d.rp.upper, color: '#e08a1e', label: T('μ of robust performance'), width: 2 }] : []),
      { x: m.w, y: m.w.map(() => 1), color: '#b9b0c9', label: '1', width: 1 },
      // the frequencies added around the peaks of μ, as dots on the upper bounds
      addedDots(m.w, m.upper, m.added, '#1f1a2b', T('frequencies added around the peaks')),
      ...(d.rp ? [addedDots(d.rp.w, d.rp.upper, d.rp.added, '#e08a1e', '')] : []),
    ],
  });
  drawSteps(st, d);
  const km = m.margin.margin,
    worst = d.worst,
    rows: Row[] = [
      [T('Peak of μ (upper bound)'), at(m.peakUpper.value, m.peakUpper.freq)],
      [T('Peak of the lower bound of μ'), num(Math.max(m.peakLower, m.margin.muLower))],
      [T('Robustly stable (μ < 1)'), ...yesNo(m.peakUpper.value < 1)],
      [T('Stability margin k_m of the real parameters'), Number.isFinite(km) ? num(km) : '∞'],
      ...(Number.isFinite(km)
        ? d.us.blocks
            .filter(b => b.kind === 'real')
            .map((b): Row => [
              `${T('Worst combination of the parameters')}: ${paramLabel(st, b.name)}`,
              num(worst[b.name]),
            ])
        : []),
      ...(Number.isFinite(km)
        ? [
            [
              T('Frequency of the pole on the imaginary axis'),
              Number.isFinite(m.margin.freq) ? num(m.margin.freq) : '∞',
            ] as Row,
          ]
        : []),
      ['‖M‖∞', at(m.sigmaPeak, m.sigmaFreq)],
      [T('Robustly stable by the small-gain theorem (‖M‖∞ < 1)'), ...yesNo(m.sigmaPeak < 1)],
      [
        T('Vertices of the box with an unstable loop'),
        `${d.steps.unstable} / ${d.steps.steps.length}`,
        d.steps.unstable ? 'err' : 'ok',
      ],
      ...insideRows(d),
      ...(d.rp
        ? [
            [T('Nominal performance ‖[W_S S; W_u KS]‖∞'), num(d.rp.nominal), d.rp.nominal < 1 ? 'ok' : 'err'] as Row,
            [T('Peak of μ of robust performance'), at(d.rp.peak.value, d.rp.peak.freq)] as Row,
            [T('Robust performance (μ < 1)'), ...yesNo(d.rp.peak.value < 1)] as Row,
          ]
        : []),
    ];
  $('muInfo').replaceChildren(table(rows));
}

// T: at a vertex
// T: inside the box
// T: unstable loop
/** The rows of the worst overshoot and the longest settling time over the box (searched inside it too): the value,
 *  and whether it is at a vertex or inside the box */
function insideRows(d: Done): Row[] {
  const x = d.steps.inside;
  if (!x) return [];
  const row = (label: string, w: typeof x.overshoot, unit: string): Row =>
    Number.isFinite(w.value)
      ? [label, `${num(w.value)} ${unit} (${T(w.vertex ? 'at a vertex' : 'inside the box')})`]
      : [label, T('unstable loop'), 'err'];
  return [
    row(T('Largest overshoot in the box'), x.overshoot, '%'),
    row(T('Longest settling time in the box'), x.settling, 's'),
  ];
}

/** The step responses of the vertices of the box, the worst vertex, the largest overshoot in the box and the nominal
 *  plant */
function drawSteps(st: State, d: Done) {
  const cs = $<HTMLCanvasElement>('muStepPlot'),
    s = d.steps,
    w = s.steps[s.worst],
    o = s.inside?.overshoot;
  drawPlot(cs, {
    xlabel: T('Time t (s)'),
    ylabel: 'y',
    xlim: [0, st.tEnd],
    series: [
      ...s.steps.map((v, i) => ({
        x: v.t,
        y: v.y,
        color: '#b9b0c9',
        label: i ? '' : T('vertices of the box'),
        width: 1,
      })),
      ...(w?.t.length ? [{ x: w.t, y: w.y, color: '#d9452b', label: T('worst vertex'), width: 2.2 }] : []),
      ...(o && Number.isFinite(o.value)
        ? [{ x: o.t, y: o.y, color: '#7a3fb0', label: T('largest overshoot in the box'), width: 1.8, dash: [6, 3] }]
        : []),
      { x: s.nominal.t, y: s.nominal.y, color: '#2a6fdb', label: T('nominal'), width: 1.6 },
    ],
  });
}

// T: μ of robust performance
// T: Nominal performance ‖[W_S S; W_u KS]‖∞
// T: Peak of μ of robust performance
// T: Robust performance (μ < 1)
addView('mu', {
  draw: drawMu,
  build: () => ($<HTMLInputElement>('muRp').checked = S.upar.rp),
  init: () => fieldCheck('muRp', 'upar.rp'),
});
