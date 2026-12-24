// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panels: plots and the table of results ================= */
import { T } from './020-i18n.ts';
import type { Result } from './090-analysis.ts';
import { $, el } from './400-dom.ts';
import { drawPlot } from './410-plot.ts';

const dB = (v: number[]) => v.map(x => 20 * Math.log10(x));
const COLORS = { S: '#2a6fdb', T: '#d9452b', G: '#8a829a', K: '#6d47a8', L: '#1f1a2b', y: '#2a6fdb', r: '#8a829a' };
/** The number as the panels write it */
export const num = (x: number, digits = 4): string =>
  !Number.isFinite(x)
    ? '∞'
    : Math.abs(x) >= 1e5 || (x !== 0 && Math.abs(x) < 1e-3)
      ? x.toExponential(digits - 1)
      : String(+x.toPrecision(digits));

// a sensible range of dB: the data, but not below −80 dB under the highest gain
function dbRange(...vs: number[][]): [number, number] {
  const all = vs.flat().filter(Number.isFinite),
    hi = Math.min(80, Math.ceil(Math.max(...all) / 10) * 10 + 10),
    lo = Math.max(hi - 120, Math.floor(Math.min(...all) / 10) * 10);
  return [lo, hi];
}

/** Draws the plots of the results */
export function drawPanels(r: Result) {
  const g = r.gain,
    xl = T('Frequency ω (rad/s)'),
    yl = T('Gain (dB)');
  const s = dB(g.S),
    t = dB(g.T),
    ws = dB(g.invWS),
    wt = dB(g.invWT);
  drawPlot($<HTMLCanvasElement>('sensPlot'), {
    xlog: true,
    xlabel: xl,
    ylabel: yl,
    ylim: dbRange(s, t),
    series: [
      { x: r.w, y: s, color: COLORS.S, label: '|S|' },
      { x: r.w, y: t, color: COLORS.T, label: '|T|' },
      { x: r.w, y: ws, color: COLORS.S, label: '1/|W_S|', dash: [6, 4], width: 1.4 },
      { x: r.w, y: wt, color: COLORS.T, label: '1/|W_T|', dash: [6, 4], width: 1.4 },
    ],
  });
  const gg = dB(g.G),
    gk = dB(g.K),
    gl = dB(g.L);
  drawPlot($<HTMLCanvasElement>('loopPlot'), {
    xlog: true,
    xlabel: xl,
    ylabel: yl,
    ylim: dbRange(gg, gk, gl),
    series: [
      { x: r.w, y: gg, color: COLORS.G, label: '|G|' },
      { x: r.w, y: gk, color: COLORS.K, label: '|K|' },
      { x: r.w, y: gl, color: COLORS.L, label: '|L| = |GK|' },
      { x: r.w, y: r.w.map(() => 0), color: '#b9b0c9', label: '0 dB', width: 1 },
    ],
  });
  const cv = $<HTMLCanvasElement>('stepPlot');
  if (r.step)
    drawPlot(cv, {
      xlabel: T('Time t (s)'),
      ylabel: T('Output y'),
      series: [
        { x: r.step.t, y: r.step.y, color: COLORS.y, label: 'y' },
        { x: r.step.t, y: r.step.t.map(() => 1), color: COLORS.r, label: 'r', dash: [6, 4], width: 1.2 },
      ],
    });
  else {
    const c = cv.getContext('2d');
    c?.clearRect(0, 0, cv.width, cv.height);
  }
}

/** The table of results */
export function showResults(r: Result) {
  const box = $('results'),
    table = el('table'),
    row = (k: string, v: string, cls = '') => {
      const tr = el('tr');
      tr.append(el('td', '', k), el('td', 'v ' + cls, v));
      table.append(tr);
    };
  const items: HTMLElement[] = [];
  if (r.error) items.push(el('p', 'err', T('The H∞ design failed: {msg}', { msg: r.error })));
  row(T('Closed loop'), r.stable ? T('stable') : T('unstable'), r.stable ? 'ok' : 'err');
  if (r.hinf) {
    row('γ_opt', num(r.hinf.gammaOpt));
    row(T('γ of the controller'), num(r.hinf.gamma));
    row('‖[W_S S; W_u KS; W_T T]‖∞', num(r.hinf.achieved));
  }
  row('‖S‖∞', num(r.norms.S));
  row('‖T‖∞', num(r.norms.T));
  row('‖W_S S‖∞', num(r.norms.WSS));
  row('‖W_T T‖∞', num(r.norms.WTT));
  row('‖W_u KS‖∞', num(r.norms.WuKS));
  row(T('Order of the controller'), String(r.K.n));
  if (r.step) row(T('Peak of |u| in the step response'), num(Math.max(...r.step.u.map(Math.abs))));
  const worst = r.poles.length ? Math.max(...r.poles.map(z => z.re)) : -Infinity;
  if (r.poles.length) row(T('Largest real part of the closed-loop poles'), num(worst));
  items.push(table);
  box.replaceChildren(...items);
}
