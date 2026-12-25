// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel Mixed-sensitivity design =================
   The three weighted functions |W_S S|, |W_u KS|, |W_T T| against γ (which term limits the design at each
   frequency), the gains of S, T and KS against the bounds γ/|W| they meet, and the evaluation of the design: the
   peaks of the terms, the bandwidths of S and T, the peaks of |S|, |T| and |u|, the roll-off of K and the order of
   the controller. For a controller other than the H∞ one the bounds are drawn for γ = 1. */
import { T } from './020-i18n.ts';
import type { MixTerm } from './084-mixed.ts';
import type { Result } from './090-analysis.ts';
import { $, el } from './400-dom.ts';
import { drawPlot } from './410-plot.ts';
import { clearPlot, COLORS, dB, dbRange, num } from './430-views.ts';
import { addView } from './408-panel-views.ts';

const KS_COLOR = '#2e9d6a';
const TERM_NAMES: Record<MixTerm, string> = { S: '|W_S S|', u: '|W_u KS|', T: '|W_T T|' };

/** The panel Mixed-sensitivity design */
function drawMix(r: Result) {
  const c1 = $<HTMLCanvasElement>('mixPlot'),
    c2 = $<HTMLCanvasElement>('mixGainPlot'),
    box = $('mixInfo');
  if (!r.stable) {
    const note = T('The closed loop is unstable');
    clearPlot(c1, note);
    clearPlot(c2, note);
    box.replaceChildren();
    return;
  }
  const m = r.mix,
    gamma = r.hinf && !r.error ? r.hinf.gamma : 1,
    gdb = 20 * Math.log10(gamma),
    xl = T('Frequency ω (rad/s)'),
    yl = T('Gain (dB)'),
    a = dB(m.wss),
    b = dB(m.wuks),
    c = dB(m.wtt);
  drawPlot(c1, {
    xlog: true,
    xlabel: xl,
    ylabel: yl,
    ylim: dbRange(a, b, c, [gdb + 10]),
    series: [
      { x: r.w, y: a, color: COLORS.S, label: TERM_NAMES.S },
      { x: r.w, y: b, color: KS_COLOR, label: TERM_NAMES.u },
      { x: r.w, y: c, color: COLORS.T, label: TERM_NAMES.T },
      { x: r.w, y: r.w.map(() => gdb), color: COLORS.L, label: 'γ', dash: [6, 4], width: 1.4 },
    ],
  });
  const s = dB(r.gain.S),
    t = dB(r.gain.T),
    k = dB(m.ks),
    bound = (inv: number[]) => inv.map(x => gdb + 20 * Math.log10(x));
  drawPlot(c2, {
    xlog: true,
    xlabel: xl,
    ylabel: yl,
    ylim: dbRange(s, t, k),
    series: [
      { x: r.w, y: s, color: COLORS.S, label: '|S|' },
      { x: r.w, y: t, color: COLORS.T, label: '|T|' },
      { x: r.w, y: k, color: KS_COLOR, label: '|KS|' },
      { x: r.w, y: bound(r.gain.invWS), color: COLORS.S, label: 'γ/|W_S|', dash: [6, 4], width: 1.4 },
      { x: r.w, y: bound(r.gain.invWT), color: COLORS.T, label: 'γ/|W_T|', dash: [6, 4], width: 1.4 },
      { x: r.w, y: bound(m.invWu), color: KS_COLOR, label: 'γ/|W_u|', dash: [6, 4], width: 1.4 },
    ],
  });
  box.replaceChildren(mixTable(r, gamma));
}
// the table of the evaluation of the design
function mixTable(r: Result, gamma: number): HTMLTableElement {
  const m = r.mix,
    tb = el('table'),
    row = (key: string, v: string, cls = '') => {
      const tr = el('tr');
      tr.append(el('td', '', key), el('td', 'v ' + cls, v));
      tb.append(tr);
    };
  row('γ', r.hinf && !r.error ? num(gamma) : `1 (${T('the bounds of a controller other than the H∞ one')})`);
  row('‖[W_S S; W_u KS; W_T T]‖∞', num(m.stacked));
  for (const key of ['S', 'u', 'T'] as MixTerm[])
    row(
      `‖${TERM_NAMES[key].slice(1, -1)}‖∞`,
      `${num(m.peak[key].value)} (ω = ${num(m.peak[key].w)})`,
      key === m.top ? 'top' : '',
    );
  row(T('Largest term'), TERM_NAMES[m.top]);
  row(T('Bandwidth of S (|S| = 1/√2)'), m.wbS === null ? '—' : `${num(m.wbS)} rad/s`);
  row(T('Bandwidth of T (|T| = 1/√2)'), m.wbT === null ? '—' : `${num(m.wbT)} rad/s`);
  row('‖S‖∞', num(r.norms.S));
  row('‖T‖∞', num(r.norms.T));
  if (r.step) row(T('Largest |u| of the step response'), num(r.step.uPeak));
  row(T('Slope of |K| at high frequencies'), `${num(m.rolloff, 3)} dB/dec`);
  const o = m.orders;
  row(T('Orders of G, W_S, W_T, W_u'), `${o.G} + ${o.WS} + ${o.WT} + ${o.Wu} = ${o.G + o.WS + o.WT + o.Wu}`);
  if (r.hinf && !r.error) row(T('Order of the controller'), String(r.hinf.order));
  // with the set of plants on: robust stability of the design
  const rb = r.robust;
  if (rb) {
    row('‖W_I T‖∞', num(rb.peak));
    row(
      T('Plants of the set with a stable loop'),
      `${rb.setStable} / ${rb.setCount}`,
      rb.setStable === rb.setCount ? 'ok' : 'err',
    );
  }
  return tb;
}

addView('mix', { draw: drawMix });
