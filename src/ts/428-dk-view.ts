// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel D–K iteration =================
   μ synthesis for robust performance (049-dk.ts) on the generalized plant of the uncertain parameters with the weights
   W_S and W_u of the card Controller (099-structured.ts, rpOfSettings): each iteration is run on a press of a button, one
   at a time or all of them, in a worker after the page is drawn (an iteration takes some seconds; a button stops
   them), and kept while the settings it depends on stay the same. The panel shows the upper bound of μ of each
   iteration, the scalings d_i(ω) of the last D step with their fits, the record of the iterations, and the step
   responses of the best controller at the vertices of the box with the nominal response of the controller of the
   settings. */
import { T } from './020-i18n.ts';
import type { DKStep } from './049-dk.ts';
import { S, type State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { ustructure, vertexSteps } from './099-structured.ts';
import { fitLog10 } from './108-dk-run.ts';
import { $, el, hooks } from './400-dom.ts';
import { addView } from './408-panel-views.ts';
import { addedDots, drawPlot } from './410-plot.ts';
import { isStopped, workSteps } from './411-worker.ts';
import { clearPlot, num, VARY_COLORS } from './412-view-kit.ts';
import { busyLine, haltSteps, isRunning, stepLater } from './413-later.ts';
import { paramLabel, structureOrNote } from './426-ulft-views.ts';
import { fieldNumber, fieldOptions, fieldSelect } from './419-setting-inputs.ts';

// the run of the settings of its key: its steps and the iterations still to come (isRunning: one is being computed)
// (halted: stopped by its button, its worker ended)
let run: {
  key: string;
  gen: { next(): Promise<IteratorResult<DKStep, void>> };
  steps: DKStep[];
  over: boolean;
  halted?: boolean;
} | null = null;

/** The settings D–K iteration depends on */
const keyOf = (r: Result, st: State) =>
  JSON.stringify([st.plant, st.p[st.plant], st.upar.pct[st.plant], st.w, st.upar.dk, r.w[0], r.w[r.w.length - 1]]);

/** Starts a run for the page's settings (null when there is no loop of uncertain parameters) */
function start(r: Result, st: State) {
  const us = structureOrNote(r, st);
  if (typeof us === 'string') return null;
  return {
    key: keyOf(r, st),
    gen: workSteps<'dkRun', DKStep>('dk', 'dkRun', st, us, r.w[0], r.w[r.w.length - 1]),
    steps: [],
    over: false,
  };
}
/** Runs the next iteration (all the rest when all is true), one after the page is drawn */
function step(all: boolean) {
  const r = hooks.result();
  if (!r) return;
  if (!run || run.key !== keyOf(r, S) || run.over) run = start(r, S);
  if (!run || isRunning(run)) return;
  const cur = run;
  stepLater(
    cur,
    async () => {
      try {
        const n = await cur.gen.next();
        if (n.done) cur.over = true;
        else cur.steps.push(n.value);
      } catch (e) {
        if (isStopped(e)) throw e;
        cur.over = true;
      }
      return all && !cur.over;
    },
    () => run,
  );
  hooks.update();
}

// T: Stopped after iteration {n}.
/** Stops a run of D–K (its worker ends, so a press of a button starts a new run) */
function halt(cur: NonNullable<typeof run>) {
  cur.over = cur.halted = true;
  haltSteps(cur, 'dk');
}

/** The step of the least peak of μ of the run of D–K for the page's settings (null before a run): the controller
 *  that the panel Controller reduction reduces */
export function dkBest(r: Result, st: State): DKStep | null {
  if (!run || run.key !== keyOf(r, st) || !run.steps.length) return null;
  return run.steps.reduce((a, b) => (b.muPeak < a.muPeak ? b : a));
}

// T: Press Run D–K iteration (each iteration takes some seconds)
// T: Iteration {n}…
// T: The first controller does not stabilize the loop
/** The panel D–K iteration */
function drawDk(r: Result, st: State) {
  const cv = $<HTMLCanvasElement>('dkPlot'),
    cd = $<HTMLCanvasElement>('dkDPlot'),
    cs = $<HTMLCanvasElement>('dkStepPlot'),
    info = $('dkInfo');
  if (!st.panels.includes('dk')) return;
  const us = structureOrNote(r, st),
    fresh = run && run.key === keyOf(r, st) ? run : null,
    note = (t: string) => {
      clearPlot(cv, t);
      clearPlot(cd, '');
      clearPlot(cs, '');
      info.replaceChildren();
    };
  if (typeof us === 'string') return note(us);
  if (!fresh || !fresh.steps.length) {
    note(
      fresh && isRunning(fresh)
        ? T('Iteration {n}…').replace('{n}', '1')
        : fresh?.halted
          ? T('Stopped')
          : fresh?.over
            ? T('The first controller does not stabilize the loop')
            : T('Press Run D–K iteration (each iteration takes some seconds)'),
    );
    if (fresh && isRunning(fresh)) info.replaceChildren(busyLine('', () => halt(fresh)));
    return;
  }
  drawMuSteps(cv, fresh.steps);
  drawScalings(
    cd,
    st,
    fresh.steps[fresh.steps.length - 1],
    us.blocks.map(b => b.name),
  );
  const best = fresh.steps.reduce((a, b) => (b.muPeak < a.muPeak ? b : a));
  drawBest(cs, r, st, best);
  info.replaceChildren(recordTable(fresh.steps, best), ...status(fresh));
}

// T: iteration {n}
/** The upper bound of μ of each iteration */
function drawMuSteps(cv: HTMLCanvasElement, steps: DKStep[]) {
  drawPlot(cv, {
    xlog: true,
    xlabel: T('Frequency ω (rad/s)'),
    ylabel: 'μ',
    ylim: [0, Math.max(1.2, ...steps.flatMap(s => s.mu.upper)) * 1.08],
    series: [
      ...steps.map((s, i) => ({
        x: s.mu.w,
        y: s.mu.upper,
        color: VARY_COLORS[i % VARY_COLORS.length],
        label: T('iteration {n}').replace('{n}', String(s.iteration)),
        width: i === steps.length - 1 ? 2.2 : 1.4,
      })),
      { x: steps[0].mu.w, y: steps[0].mu.w.map(() => 1), color: '#b9b0c9', label: '1', width: 1 },
      // the frequencies added around the peaks of μ, named once (on the last iteration)
      ...steps.map((s, i) =>
        addedDots(
          s.mu.w,
          s.mu.upper,
          s.mu.added,
          VARY_COLORS[i % VARY_COLORS.length],
          i === steps.length - 1 ? T('frequencies added around the peaks') : '',
        ),
      ),
    ],
  });
}

// T: Scaling d (log₁₀)
/** The scalings d_i(ω) of the D step of the last iteration (dots) and their fits |D_i(jω)| (lines), in log₁₀ */
function drawScalings(cv: HTMLCanvasElement, st: State, s: DKStep, names: string[]) {
  const w = s.dw;
  drawPlot(cv, {
    xlog: true,
    xlabel: T('Frequency ω (rad/s)'),
    ylabel: T('Scaling d (log₁₀)'),
    series: s.d.flatMap((d, k) => {
      const color = VARY_COLORS[k % VARY_COLORS.length];
      return [
        { x: w, y: d.map(v => Math.log10(v)), color, label: paramLabel(st, names[k]), dots: true },
        { x: w, y: fitLog10(s, k), color, label: '', width: 1.6 },
      ];
    }),
  });
}

// T: μ controller: vertices of the box
// T: μ controller: nominal
// T: controller of the settings: nominal
/** The step responses of the best controller at the vertices of the box and on the nominal plant, with the nominal
 *  response of the controller of the settings */
function drawBest(cv: HTMLCanvasElement, r: Result, st: State, best: DKStep) {
  const us = ustructure(st, best.K);
  if ('why' in us) return clearPlot(cv, '');
  const v = vertexSteps(st, us, best.K, null, 600);
  drawPlot(cv, {
    xlabel: T('Time t (s)'),
    ylabel: 'y',
    xlim: [0, st.tEnd],
    series: [
      ...v.steps.map((s, i) => ({
        x: s.t,
        y: s.y,
        color: '#b9b0c9',
        label: i ? '' : T('μ controller: vertices of the box'),
        width: 1,
      })),
      { x: v.nominal.t, y: v.nominal.y, color: '#1f1a2b', label: T('μ controller: nominal'), width: 2 },
      ...(r.step
        ? [
            {
              x: r.step.t,
              y: r.step.y,
              color: '#2a6fdb',
              label: T('controller of the settings: nominal'),
              width: 1.4,
              dash: [6, 4],
            },
          ]
        : []),
    ],
  });
}

// T: Iteration
// T: γ reached
// T: Peak of μ
// T: Peak of μ (all complex)
// T: Order of K
// T: Method
/** The record of the iterations, the best one marked */
function recordTable(steps: DKStep[], best: DKStep) {
  const t = el('table', 'variants'),
    head = el('tr');
  for (const h of [
    T('Iteration'),
    T('γ reached'),
    T('Peak of μ'),
    T('Peak of μ (all complex)'),
    T('Order of K'),
    T('Method'),
  ])
    head.append(el('th', '', h));
  t.append(head);
  for (const s of steps) {
    const tr = el('tr', s === best ? 'best' : '');
    tr.append(
      el('td', 'v', `${s.iteration}${s === best ? ' ★' : ''}`),
      el('td', 'v', num(s.achieved)),
      el('td', 'v ' + (s.muPeak < 1 ? 'ok' : 'err'), num(s.muPeak)),
      el('td', 'v', num(s.muComplexPeak)),
      el('td', 'v', String(s.K.n)),
      el('td', 'v', s.method === 'lmi' ? 'LMI' : T('Riccati')),
    );
    t.append(tr);
  }
  return t;
}
// T: ★ the iteration with the least peak of μ; the first iteration is the H∞ design with D = I.
// T: The iteration stopped: the peak of μ fell by less than 1 %, the most iterations were reached, or a controller did not stabilize the loop.
function status(cur: NonNullable<typeof run>) {
  return [
    el('p', 'note', T('★ the iteration with the least peak of μ; the first iteration is the H∞ design with D = I.')),
    ...(isRunning(cur)
      ? [
          el('p', 'note', T('Iteration {n}…').replace('{n}', String(cur.steps.length + 1))),
          busyLine('', () => halt(cur)),
        ]
      : []),
    ...(cur.halted
      ? [el('p', 'note', T('Stopped after iteration {n}.').replace('{n}', String(cur.steps.length)))]
      : []),
    ...(cur.over && !cur.halted
      ? [
          el(
            'p',
            'note',
            T(
              'The iteration stopped: the peak of μ fell by less than 1 %, the most iterations were reached, or a controller did not stabilize the loop.',
            ),
          ),
        ]
      : []),
  ];
}

addView('dk', {
  draw: drawDk,
  build: () => {
    fieldOptions('dkOrder', 'upar.dk.order');
    $<HTMLInputElement>('dkIter').value = String(S.upar.dk.iter);
  },
  init: () => {
    fieldSelect('dkOrder', 'upar.dk.order');
    fieldNumber('dkIter', 'upar.dk.iter');
    $('dkNext').addEventListener('click', () => step(false));
    $('dkAll').addEventListener('click', () => step(true));
  },
});
