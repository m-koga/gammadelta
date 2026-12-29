// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel Structured singular value μ =================
   μ of the loop M–Δ of the uncertain parameters over the frequencies (upper and lower bounds) with σ̄(M), the bound of
   one full block; the verdicts of robust stability by μ and by the small-gain theorem, the margin k_m of the real
   parameters and their worst combination; and the step responses of the plants at the vertices of the box, the one in
   the worst direction in bold. μ takes a few seconds: it is computed after the page is drawn (a note says so
   meanwhile), only when the panel is shown, and kept while its inputs stay the same. */
import { T } from './020-i18n.ts';
import { logspace } from './082-controller.ts';
import { weightS } from './050-models.ts';
import { S, type State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { muAnalysis, type MuAnalysis, paramsAt, rpAnalysis, type UStructure, vertexSteps } from './099-structured.ts';
import { $ } from './400-dom.ts';
import { table, yesNo, type Row } from './402-tables.ts';
import { addView } from './408-panel-views.ts';
import { drawPlot } from './410-plot.ts';
import { clearPlot, num } from './412-view-kit.ts';
import { paramLabel, structureOrNote } from './426-ulft-views.ts';
import { onChange } from './422-settings-events.ts';

/** The number of frequencies of μ */
const MU_POINTS = 40;
interface Done {
  key: string;
  us: UStructure;
  mu: MuAnalysis;
  steps: ReturnType<typeof vertexSteps>;
  /** μ of robust performance (when asked for) */
  rp: ReturnType<typeof rpAnalysis> | null;
}
// the last result of μ, and the key of the one being computed
let done: Done | null = null,
  pending = '';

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
  const key = keyOf(r, st);
  if (done?.key === key) return show(r, st, done);
  clearPlot(cv, T('Computing μ…'));
  clearPlot(cs, '');
  info.replaceChildren();
  if (pending === key) return;
  pending = key;
  // after the page is drawn; a later change of the inputs computes its own
  setTimeout(() => {
    if (pending !== key) return;
    const w = logspace(Math.log10(r.w[0]), Math.log10(r.w[r.w.length - 1]), MU_POINTS),
      mu = muAnalysis(us, w),
      worst = Number.isFinite(mu.margin.margin) ? mu.margin.values : null;
    done = {
      key,
      us,
      mu,
      steps: vertexSteps(st, us, r.K, worst, 600),
      rp: st.upar.rp ? rpAnalysis(us, weightS(st.w), st.w.wu, r.K, mu.w) : null,
    };
    pending = '';
    show(r, st, done);
  }, 20);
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
/** Draws a result of μ (if its inputs are still those of the page) */
function show(r: Result, st: State, d: Done) {
  if (keyOf(r, st) !== d.key) return;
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
      ...(d.rp ? [{ x: m.w, y: d.rp.upper, color: '#e08a1e', label: T('μ of robust performance'), width: 2 }] : []),
      { x: m.w, y: m.w.map(() => 1), color: '#b9b0c9', label: '1', width: 1 },
    ],
  });
  drawSteps(st, d);
  const km = m.margin.margin,
    worst = paramsAt(st, d.us.blocks, m.margin.values),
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

/** The step responses of the vertices of the box, the worst vertex and the nominal plant */
function drawSteps(st: State, d: Done) {
  const cs = $<HTMLCanvasElement>('muStepPlot'),
    s = d.steps,
    w = s.steps[s.worst];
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
  init: () => onChange<HTMLInputElement>('muRp', c => (S.upar.rp = c.checked)),
});
