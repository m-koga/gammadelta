// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panels Robust stability and Interval polynomial ================= */
import { T } from './020-i18n.ts';
import type { Result } from './090-analysis.ts';
import { $, el } from './400-dom.ts';
import { S } from './060-state.ts';
import { drawPlot } from './410-plot.ts';
import { clearPlot, complexText, num } from './430-views.ts';

const dB = (v: number[]) => v.map(x => 20 * Math.log10(x));
// a table of rows (name, value, class of the value)
function table(rows: [string, string, string?][]): HTMLTableElement {
  const t = el('table');
  for (const [k, v, cls] of rows) {
    const tr = el('tr');
    tr.append(el('td', '', k), el('td', 'v ' + (cls ?? ''), v));
    t.append(tr);
  }
  return t;
}
const yesNo = (ok: boolean): [string, string] => [ok ? T('yes') : T('no'), ok ? 'ok' : 'err'];

/** The panel Robust stability: |T|, 1/|W_I| and |W_I T| over frequency, and the verdicts */
export function drawRobust(r: Result) {
  const rb = r.robust,
    cv = $<HTMLCanvasElement>('robustPlot'),
    info = $('robustInfo');
  if (!rb) {
    clearPlot(
      cv,
      r.G.m === 1 && r.G.p === 1
        ? T('Tick Make a set of plants in the card Uncertainty')
        : T('For a single loop only (one input and one output)'),
    );
    info.replaceChildren();
    return;
  }
  const add = S.unc.mode === 'add',
    name = add ? '|W_A KS|' : '|W_I T|',
    t = dB(rb.T),
    iw = dB(rb.invW),
    m = dB(rb.mag),
    all = [...t, ...iw, ...m].filter(Number.isFinite),
    hi = Math.min(60, Math.ceil(Math.max(...all) / 10) * 10 + 10),
    lo = Math.max(hi - 100, Math.floor(Math.min(...all) / 10) * 10);
  drawPlot(cv, {
    xlog: true,
    xlabel: T('Frequency ω (rad/s)'),
    ylabel: T('Gain (dB)'),
    ylim: [lo, hi],
    series: [
      { x: r.w, y: t, color: '#d9452b', label: '|T|' },
      { x: r.w, y: iw, color: '#2a6fdb', label: '1/|W_I|', dash: [6, 4] },
      { x: r.w, y: m, color: '#1f1a2b', label: name, width: 2.2 },
      { x: r.w, y: r.w.map(() => 0), color: '#b9b0c9', label: '0 dB', width: 1 },
      ...(Number.isFinite(rb.peak)
        ? [{ x: [rb.peakFreq], y: [20 * Math.log10(rb.peak)], color: '#1f1a2b', label: '', dots: true }]
        : []),
    ],
  });
  info.replaceChildren(
    table([
      [T('Closed loop of the nominal plant'), r.stable ? T('stable') : T('unstable'), r.stable ? 'ok' : 'err'],
      [`‖${name.slice(1, -1)}‖∞`, Number.isFinite(rb.peak) ? `${num(rb.peak)} (ω = ${num(rb.peakFreq)})` : '∞'],
      [T('Robustly stable (small-gain theorem)'), ...yesNo(rb.robust)],
      [T('Stability margin 1/‖W_I T‖∞'), num(rb.margin)],
      [
        T('Plants of the set with a stable loop'),
        `${rb.setStable} / ${rb.setCount}`,
        rb.setStable === rb.setCount ? 'ok' : 'err',
      ],
    ]),
    ...(S.unc.delay > 0 ? [el('p', 'note', T('A dead time is checked by its Padé approximation of order 2.'))] : []),
  );
}

// a polynomial (coefficients from a₀ upwards) as text: a₀ + a₁s + a₂s² …
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function polyText(a: number[]): string {
  return a
    .map((c, i) => ({ c, i }))
    .filter(t => t.c !== 0)
    .map(({ c, i }, k) => {
      const mag = Math.abs(c),
        coef = i && mag === 1 ? '' : num(mag),
        pw = i === 0 ? '' : i === 1 ? 's' : 's' + String(i).replace(/\d/g, d => SUP[+d]);
      return (k ? (c < 0 ? ' − ' : ' + ') : c < 0 ? '−' : '') + coef + pw;
    })
    .join('');
}

/** The panel Interval polynomial: the value sets over frequency and Kharitonov's four polynomials */
export function drawInterval(r: Result) {
  const cv = $<HTMLCanvasElement>('valueSetPlot'),
    info = $('khInfo'),
    iv = r.interval;
  if ('error' in iv) {
    clearPlot(cv, T('The bounds of the coefficients are wrong'));
    info.replaceChildren(el('p', 'err', iv.error));
    return;
  }
  const rects = iv.sets.map((v, i) => ({
      x: [v.re[0], v.re[1], v.re[1], v.re[0], v.re[0]],
      y: [v.im[0], v.im[0], v.im[1], v.im[1], v.im[0]],
      color: i % 5 === 0 ? '#2a6fdb' : '#9dbbe8',
      label: i ? '' : T('value sets p(jω)'),
      width: i % 5 === 0 ? 1.6 : 1,
    })),
    // the view: every value set and the origin
    xs = [0, ...iv.sets.flatMap(v => v.re)],
    ys = [0, ...iv.sets.flatMap(v => v.im)],
    pad = (a: number, b: number): [number, number] => {
      const d = (b - a || 1) * 0.06;
      return [a - d, b + d];
    };
  drawPlot(cv, {
    xlabel: 'Re p(jω)',
    ylabel: 'Im p(jω)',
    xlim: pad(Math.min(...xs), Math.max(...xs)),
    ylim: pad(Math.min(...ys), Math.max(...ys)),
    series: [...rects, { x: [0], y: [0], color: '#d9452b', label: T('origin'), dots: true }],
  });
  const t = table([
    ...iv.polys.map((p, i): [string, string, string] => [
      `K${'₁₂₃₄'[i]}(s)`,
      `${polyText(p)} — ${iv.stable[i] ? T('stable') : T('unstable')}`,
      iv.stable[i] ? 'ok' : 'err',
    ]),
    [T('Every polynomial of the interval is stable'), ...yesNo(iv.robust)],
    [T('A value set contains the origin (0 ≤ ω ≤ ω_max)'), iv.zeroIn ? T('yes') : T('no'), iv.zeroIn ? 'err' : 'ok'],
  ]);
  const rt = el('details'),
    sum = el('summary', '', T('Roots of the four polynomials'));
  rt.append(sum, table(iv.roots.map((z, i): [string, string] => [`K${'₁₂₃₄'[i]}`, z.map(complexText).join(', ')])));
  info.replaceChildren(t, rt);
}
