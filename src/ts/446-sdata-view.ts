// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel Sampled-data control =================
   The second textbook, chapter 13 (106-sampled.ts): the plant of the settings with a digital controller of period h
   (input held, output sampled), for the problem of mixed sensitivity whose reference comes through a low-pass of
   bandwidth ω_r. Three controllers: the controller of the settings discretized by Tustin, the discrete H∞ design at
   the samples (N = 1) and the sampled-data H∞ design (lifting with N fast samples); the two designs take some seconds
   each and are computed in a worker, once Run the designs is pressed, as the sweep of the period (a button stops
   them). The first plot shows the step responses
   between the samples (the samples as dots) with the continuous loop; the second the sampled-data norms against the
   period; the table the norms at the samples and between them, the spectral radius and the peaks. */
import { T } from './020-i18n.ts';
import { type SS } from './034-ss.ts';
import { S, type State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { sdContinuous, sdController, sdEvaluate, sdPeriods, sdProblem } from './106-sampled.ts';
import { $, el, hooks } from './400-dom.ts';
import { addView } from './408-panel-views.ts';
import { drawPlot } from './410-plot.ts';
import { work } from './411-worker.ts';
import { clearPlot, COLORS, num } from './412-view-kit.ts';
import { busyLine, goOn, haltSteps, isHalted, stepLater, stoppedLine } from './413-later.ts';
import { fieldCheck, fieldNumber } from './419-setting-inputs.ts';

interface Run {
  key: string;
  // the two designs at h (undefined: not yet computed, null: failed)
  B?: SS | null;
  C?: SS | null;
  // the sweep: for each period the sampled-data norms of the three controllers (undefined: not yet computed)
  sweep: { h: number; v: (number | undefined)[] }[];
}
let run: Run | null = null,
  // the designs are computed only after Run the designs is pressed (each takes some seconds of the page), then for
  // every change of the settings
  wanted = false;

const keyOf = (r: Result, st: State) => JSON.stringify([r.G, r.K, st.w, st.sdata.h, st.sdata.N, st.sdata.wr, st.tEnd]);
// the controllers compared, in the order of the table and of the sweep
const KINDS = ['tustin', 'discrete', 'sampled'] as const;

// computes the next design or point of the sweep after the page is drawn, then draws the page again
function next(r: Result, st: State) {
  const c = run;
  if (!c || !wanted) return;
  const P = sdProblem(r.G, st.w, st.sdata.wr),
    { h, N } = st.sdata;
  let job: (() => Promise<unknown>) | null = null;
  if (c.B === undefined) job = async () => (c.B = await work('sdata', 'sdController', P, r.K, h, 'discrete', N));
  else if (c.C === undefined) job = async () => (c.C = await work('sdata', 'sdController', P, r.K, h, 'sampled', N));
  else if (st.sdata.sweep) {
    const pt = c.sweep.find(x => x.v.some(v => v === undefined));
    if (pt) {
      const i = pt.v.findIndex(v => v === undefined);
      job = async () => (pt.v[i] = await work('sdata', 'sweepPoint', P, r.G, r.K, pt.h, KINDS[i], N));
    }
  }
  if (!job) return;
  const run1 = job;
  stepLater(
    c,
    async () => {
      await run1();
      return false;
    },
    () => run,
  );
}

// T: Continuous design, Tustin
// T: Discrete design at the samples
// T: Sampled-data design (N = {N})
// T: Continuous loop
// T: Tustin
// T: discrete
// T: sampled-data, N = {N}
// T: continuous
// T: Sweep of the period (computing): {k} of {n}
// T: Press Run the designs to compute the two designs and the sweep (some seconds each)
// T: Step response y
// T: Time t (s)
// T: Sampling period h (s)
// T: Sampled-data norm
// T: (computing)
// T: For a single loop only (one input and one output)
// T: Tick Sweep the period to compare the norms over periods about h
/** The panel Sampled-data control */
function drawSdata(r: Result, st: State) {
  if (!st.panels.includes('sdata')) return;
  const cs = $<HTMLCanvasElement>('sdStepPlot'),
    cw = $<HTMLCanvasElement>('sdSweepPlot'),
    info = $('sdInfo');
  if (r.G.m !== 1 || r.G.p !== 1 || r.error) {
    clearPlot(cs, T('For a single loop only (one input and one output)'));
    clearPlot(cw, '');
    info.replaceChildren();
    return;
  }
  // nothing is computed before Run the designs is pressed: a page that shows every panel opens quickly
  if (!wanted) {
    clearPlot(cs, T('Press Run the designs to compute the two designs and the sweep (some seconds each)'));
    clearPlot(cw, '');
    info.replaceChildren();
    return;
  }
  const key = keyOf(r, st),
    { h, N, wr } = st.sdata;
  if (!run || run.key !== key)
    run = { key, sweep: sdPeriods(h).map(x => ({ h: x, v: [undefined, undefined, undefined] })) };
  const c = run,
    P = sdProblem(r.G, st.w, wr),
    cont = sdContinuous(P, r.G, r.K, st.tEnd),
    names = [
      T('Continuous design, Tustin'),
      T('Discrete design at the samples'),
      T('Sampled-data design (N = {N})', { N }),
    ],
    // the short names of the legends
    short = [T('Tustin'), T('discrete'), T('sampled-data, N = {N}', { N })],
    Ks: (SS | null | undefined)[] = [sdController(P, r.K, h, 'tustin', N), c.B, c.C],
    ev = Ks.map(K => (K ? sdEvaluate(P, r.G, K, h, st.tEnd) : null)),
    colors = [COLORS.L, COLORS.T, COLORS.S];
  const top = Math.max(1.2, ...ev.map(e => (e && e.stable && e.peak < 5 ? e.peak : 0))) * 1.25;
  drawPlot(cs, {
    xlabel: T('Time t (s)'),
    ylabel: T('Step response y'),
    ylim: [Math.min(0, ...ev.map(e => (e && e.stable ? Math.max(-2, Math.min(...e.step.y)) : 0))), top],
    series: [
      { x: cont.t, y: cont.y, color: '#8a829a', label: T('continuous'), width: 1.2 },
      ...ev.flatMap((e, i) =>
        e && e.stable
          ? [
              { x: e.step.t, y: e.step.y, color: colors[i], label: short[i], width: 1.6 },
              ...(e.step.tk.length <= 200
                ? [{ x: e.step.tk, y: e.step.yk, color: colors[i], label: '', dots: true, width: 0 }]
                : []),
            ]
          : [],
      ),
    ],
  });
  drawSweep(cw, c, h, short, colors, st.sdata.sweep);
  const done = c.sweep.reduce((k, p) => k + p.v.filter(v => v !== undefined).length, 0),
    all = 3 * c.sweep.length;
  const todo = c.B === undefined || c.C === undefined || (st.sdata.sweep && done < all);
  info.replaceChildren(
    resultTable(names, c, ev, cont.norm),
    ...(st.sdata.sweep && done < all && !isHalted(c)
      ? [el('p', 'note', T('Sweep of the period (computing): {k} of {n}', { k: done, n: all }))]
      : []),
    ...(todo && isHalted(c)
      ? [stoppedLine(() => goOn(c), T('Stopped'), T('Continue'))]
      : todo
        ? [busyLine('', () => haltSteps(c, 'sdata'))]
        : []),
  );
  next(r, st);
}

// the sampled-data norms against the period (log₁₀ of the norm)
function drawSweep(cv: HTMLCanvasElement, c: Run, h: number, names: string[], colors: string[], on: boolean) {
  if (!on) return clearPlot(cv, T('Tick Sweep the period to compare the norms over periods about h'));
  const xs = c.sweep.map(p => p.h),
    lg = (v: number | undefined) => (v !== undefined && Number.isFinite(v) && v > 0 ? Math.log10(v) : NaN);
  drawPlot(cv, {
    xlog: true,
    xlabel: T('Sampling period h (s)'),
    ylabel: T('Sampled-data norm') + ' (log₁₀)',
    series: [
      ...names.map((name, i) => ({
        x: xs,
        y: c.sweep.map(p => lg(p.v[i])),
        color: colors[i],
        label: name,
        dots: true,
      })),
      { x: [h, h], y: [-1, 2], color: '#8a829a', label: '', width: 1, dash: [4, 3] },
    ],
  });
}

// T: Controller
// T: Norm at the samples
// T: Spectral radius
// T: Peak of y
// T: Peak at the samples
// T: unstable
/** The table of the controllers */
function resultTable(names: string[], c: Run, ev: (ReturnType<typeof sdEvaluate> | null)[], contNorm: number) {
  const t = el('table', 'variants'),
    head = el('tr');
  for (const x of [
    T('Controller'),
    T('Norm at the samples'),
    T('Sampled-data norm'),
    T('Spectral radius'),
    T('Peak of y'),
    T('Peak at the samples'),
  ])
    head.append(el('th', '', x));
  t.append(head);
  const designs = [null, c.B, c.C];
  ev.forEach((e, i) => {
    const tr = el('tr'),
      cell = (x: string, cls = '') => tr.append(el('td', cls, x)),
      d = designs[i];
    cell(names[i]);
    if (!e) {
      for (let k = 0; k < 5; k++) cell(k === 0 && d === undefined && !isHalted(c) ? T('(computing)') : '—');
    } else {
      cell(e.stable ? num(e.n1, 4) : T('unstable'), e.stable ? '' : 'err');
      cell(e.stable ? num(e.sd, 4) : '—');
      cell(num(e.rho, 4), e.stable ? 'ok' : 'err');
      cell(e.stable ? num(e.peak, 4) : '—');
      cell(e.stable ? num(e.peakSamples, 4) : '—');
    }
    t.append(tr);
  });
  const tr = el('tr');
  [T('Continuous loop'), '—', num(contNorm, 4), '—', '—', '—'].forEach(x => tr.append(el('td', '', x)));
  t.append(tr);
  return t;
}

addView('sdata', {
  draw: drawSdata,
  build: () => {
    $<HTMLInputElement>('sdH').value = String(S.sdata.h);
    $<HTMLInputElement>('sdN').value = String(S.sdata.N);
    $<HTMLInputElement>('sdWr').value = String(S.sdata.wr);
    $<HTMLInputElement>('sdSweep').checked = S.sdata.sweep;
  },
  init: () => {
    fieldNumber('sdH', 'sdata.h');
    fieldNumber('sdN', 'sdata.N');
    fieldNumber('sdWr', 'sdata.wr');
    fieldCheck('sdSweep', 'sdata.sweep');
    $('sdRun').addEventListener('click', () => {
      wanted = true;
      if (run) goOn(run);
      hooks.update();
    });
  },
});
