// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The toolkit of the views: colours, numbers, ranges of dB, empty plots, work after drawing =================
   What every file of the views (423–449) shares: the colours of the curves, how the panels write a number and a
   complex number, gains in dB and their range, a plot cleared with a short note (a panel with nothing to draw), and
   the notes under a panel, and the heavy computations of a panel, run after the page is drawn so that the page answers at once: a result kept
   for the settings it was computed for (later), and a long computation run one step at a time (stepLater). */
import { fmtNum } from './042-tex.ts';
import { S, type State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { el, hooks } from './400-dom.ts';
import { fitCanvas } from './410-plot.ts';

export const dB = (v: number[]) => v.map(x => 20 * Math.log10(x));
/** The colours of the plants of a set, of the varied plants and of the singular values */
export const VARY_COLORS = ['#e08a1e', '#2e9d6a', '#b0368f', '#5b8bd9', '#8c6d1f', '#d9452b', '#5a5a5a', '#7a49c7'];
export const COLORS = {
  S: '#2a6fdb',
  T: '#d9452b',
  G: '#8a829a',
  K: '#6d47a8',
  L: '#1f1a2b',
  y: '#2a6fdb',
  u: '#d9452b',
  r: '#8a829a',
};
/** The number as the panels write it (042-tex.ts) */
export const num = fmtNum;
/** A name written with _ for its subscripts (x_G) in HTML, as x with the subscript G */
export const subscripts = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/_([A-Za-zΔ0-9]+)/g, '<sub>$1</sub>');
/** A note of a panel: a paragraph of the HTML given */
export function noteLine(html: string): HTMLElement {
  const p = el('p', 'note');
  p.innerHTML = html;
  return p;
}

// a range of dB for the data in steps of 10 dB: at most top dB, and at most span dB from the bottom to the top
export function dbRangeTo(top: number, span: number, ...vs: number[][]): [number, number] {
  const all = vs.flat().filter(Number.isFinite),
    hi = Math.min(top, Math.ceil(Math.max(...all) / 10) * 10 + 10),
    lo = Math.max(hi - span, Math.floor(Math.min(...all) / 10) * 10);
  return [lo, hi];
}
// a sensible range of dB: the data, at most 80 dB and not below −120 dB under the top
export const dbRange = (...vs: number[][]) => dbRangeTo(80, 120, ...vs);

/** A complex number as the panels write it (a ± bj) */
export const complexText = (z: { re: number; im: number }): string =>
  Math.abs(z.im) < 1e-9 * Math.max(1, Math.abs(z.re))
    ? num(z.re)
    : `${num(z.re)} ${z.im < 0 ? '−' : '+'} ${num(Math.abs(z.im))}j`;

/** Clears a plot and writes a short note in its middle */
export function clearPlot(cv: HTMLCanvasElement, note: string) {
  const fit = fitCanvas(cv);
  if (!fit) return;
  const { g, W, H } = fit;
  g.fillStyle = '#6b6478';
  g.font = `14px ${getComputedStyle(document.body).fontFamily}`;
  g.textAlign = 'center';
  g.fillText(note, W / 2, H / 2);
}

/** How long a computation waits after the page is asked to draw (ms): long enough for the page to be drawn first */
const AFTER_DRAW = 20;
/** The settings a panel's result depends on, as a key */
type KeyOf = (r: Result, st: State) => string;

/** A result of a panel computed after the page is drawn and kept for the settings it was computed for (its key by
 *  keyOf): get gives it for the settings of a drawing, or undefined; run computes it once, after the page is drawn,
 *  unless the settings of the page have changed meanwhile (their drawing then asks for their own), and gives it to
 *  then. A second run for the same settings before the first is done does nothing. */
export function later<V>(keyOf: KeyOf) {
  let done: { key: string; v: V } | null = null,
    pending = '';
  return {
    get: (r: Result, st: State): V | undefined => (done?.key === keyOf(r, st) ? done.v : undefined),
    run(r: Result, st: State, compute: () => V, then: (v: V) => void) {
      const key = keyOf(r, st);
      if (pending === key) return;
      pending = key;
      setTimeout(() => {
        const now = hooks.result();
        if (pending !== key || !now || keyOf(now, S) !== key) return;
        pending = '';
        done = { key, v: compute() };
        then(done.v);
      }, AFTER_DRAW);
    },
  };
}

// the runs with a step being computed
const running = new WeakSet<object>();
/** Whether a step of a run of a panel is being computed (its drawing says so) */
export const isRunning = (run: object) => running.has(run);
/** One step of a long computation of a panel (its run, an object) after the page is drawn, at most one step of a run
 *  at a time: job computes the step and says whether another follows at once. The page is then drawn again (with the
 *  next step, if any, already running). A run that is no longer the panel's (current) computes nothing more. */
export function stepLater(run: object, job: () => boolean, current: () => object | null) {
  if (running.has(run)) return;
  running.add(run);
  setTimeout(() => {
    running.delete(run);
    if (current() !== run) return;
    if (job() && current() === run) stepLater(run, job, current);
    hooks.update();
  }, AFTER_DRAW);
}
