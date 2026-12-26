// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The toolkit of the views: colours, numbers, ranges of dB and empty plots =================
   What every file of the views (430–439) shares: the colours of the curves, how the panels write a number and a
   complex number, gains in dB and their range, and a plot cleared with a short note (a panel with nothing to draw). */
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
/** The number as the panels write it */
export const num = (x: number, digits = 4): string =>
  !Number.isFinite(x)
    ? '∞'
    : Math.abs(x) >= 1e5 || (x !== 0 && Math.abs(x) < 1e-3)
      ? x.toExponential(digits - 1)
      : String(+x.toPrecision(digits));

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
