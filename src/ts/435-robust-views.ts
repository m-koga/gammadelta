// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panels Robust stability, Robust performance and Interval polynomial ================= */
import { T } from './020-i18n.ts';
import type { Result } from './090-analysis.ts';
import { $, el } from './400-dom.ts';
import { S } from './060-state.ts';
import { drawPlot } from './410-plot.ts';
import { clearPlot, complexText, num } from './430-views.ts';
import { addView } from './408-panel-views.ts';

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
function drawRobust(r: Result) {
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
function drawInterval(r: Result) {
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

/** The panel Robust performance and the limits: |W_S S|, |W T| and their sum, ln|S| over a linear axis, the three
 *  verdicts, the sensitivity integral and the bounds from unstable zeros and poles */
function drawPerformance(r: Result) {
  const p = r.perf,
    cv = $<HTMLCanvasElement>('perfPlot'),
    lv = $<HTMLCanvasElement>('lnSPlot'),
    info = $('perfInfo');
  if (!p) {
    clearPlot(cv, T('For a single loop only (one input and one output)'));
    clearPlot(lv, '');
    info.replaceChildren();
    return;
  }
  const W = S.unc.on ? 'W_I' : 'W_T',
    a = dB(p.WS),
    b = dB(p.WT),
    c = dB(p.sum),
    all = [...a, ...b, ...c].filter(Number.isFinite),
    hi = Math.min(60, Math.ceil(Math.max(...all) / 10) * 10 + 10),
    lo = Math.max(hi - 100, Math.floor(Math.min(...all) / 10) * 10);
  drawPlot(cv, {
    xlog: true,
    xlabel: T('Frequency ω (rad/s)'),
    ylabel: T('Gain (dB)'),
    ylim: [lo, hi],
    series: [
      { x: r.w, y: a, color: '#2a6fdb', label: '|W_S S|' },
      { x: r.w, y: b, color: '#d9452b', label: `|${W} T|` },
      { x: r.w, y: c, color: '#1f1a2b', label: `|W_S S| + |${W} T|`, width: 2.2 },
      { x: r.w, y: r.w.map(() => 0), color: '#b9b0c9', label: '0 dB', width: 1 },
    ],
  });
  const it = p.integral,
    // the positive part (the peak of |S|) visible, the negative part near ω = 0 cut at four times it
    top = Math.max(0.2, ...it.lnS.filter(Number.isFinite));
  drawPlot(lv, {
    xlabel: T('Frequency ω (rad/s), linear'),
    ylabel: 'ln|S|',
    ylim: [-4 * top, 1.5 * top],
    series: [
      { x: it.w, y: it.lnS, color: '#2a6fdb', label: 'ln|S(jω)|' },
      { x: it.w, y: it.w.map(() => 0), color: '#b9b0c9', label: '', width: 1 },
    ],
  });
  const at = (x: number, f: number) => (Number.isFinite(x) ? `${num(x)} (ω = ${num(f)})` : '∞'),
    verdict = (x: number): [string, string] => [x < 1 ? T('yes') : T('no'), x < 1 ? 'ok' : 'err'],
    zs = (z: { re: number; im: number }[]) => (z.length ? z.map(complexText).join(', ') : T('none'));
  const rows: [string, string, string?][] = [
    ['‖W_S S‖∞', at(p.np, p.npFreq)],
    [T('Nominal performance ‖W_S S‖∞ < 1'), ...verdict(p.np)],
    [`‖${W} T‖∞`, at(p.rs, p.rsFreq)],
    [T('Robust stability'), ...verdict(p.rs)],
    [`‖ |W_S S| + |${W} T| ‖∞`, at(p.rp, p.rpFreq)],
    [T('Robust performance'), ...verdict(p.rp)],
    [T('Sensitivity integral ∫ ln|S| dω'), num(it.value)],
    [T('π Σ Re(unstable poles of L) − (π/2) lim sL(s)'), it.formula === null ? '—' : num(it.formula)],
    [T('Unstable zeros of G'), zs(p.rhpZeros)],
  ];
  if (p.boundS !== null) rows.push([T('Lower bound of ‖W_S S‖∞: max |W_S(z)|'), num(p.boundS)]);
  rows.push([T('Unstable poles of G'), zs(p.rhpPoles)]);
  if (p.boundT !== null) rows.push([T('Lower bound of ‖{w} T‖∞: max |{w}(p)|', { w: W }), num(p.boundT)]);
  info.replaceChildren(table(rows));
}

// T: Overshoot (%)
// T: Settling time (s)
// T: Largest |u|
// T: Stable loops of the set
// T: Nominal performance ‖W_S S‖∞
// T: Robust stability ‖W T‖∞
// T: Robust performance ‖ |W_S S| + |W T| ‖∞
const SPEC_NAMES = {
  os: 'Overshoot (%)',
  ts: 'Settling time (s)',
  umax: 'Largest |u|',
  setStable: 'Stable loops of the set',
  np: 'Nominal performance ‖W_S S‖∞',
  rs: 'Robust stability ‖W T‖∞',
  rp: 'Robust performance ‖ |W_S S| + |W T| ‖∞',
} as const;

/** The panel Verdicts of the design specifications: each specification asked for with its limit, the value of the nominal loop, the
 *  worst value over the set, and whether it is met; the measures of the nominal step response */
function drawSpecs(r: Result) {
  const sp = r.specs,
    box = $('specInfo'),
    t = el('table', 'variants'),
    head = el('tr');
  // T: Specification
  // T: Limit
  // T: Nominal
  // T: Worst in the set
  // T: Met
  for (const h of ['Specification', 'Limit', 'Nominal', 'Worst in the set', 'Met']) head.append(el('th', '', T(h)));
  t.append(head);
  for (const row of sp.rows) {
    const tr = el('tr'),
      lim = row.key === 'setStable' ? '' : `${['np', 'rs', 'rp'].includes(row.key) ? '<' : '≤'} ${num(row.limit)}`,
      nom = row.key === 'setStable' ? '' : num(row.nominal),
      set = row.set === null ? '—' : row.key === 'setStable' ? `${row.set} / ${row.limit}` : num(row.set);
    tr.append(
      el('td', '', T(SPEC_NAMES[row.key])),
      el('td', 'v', lim),
      el('td', 'v', nom),
      el('td', 'v', set),
      el('td', 'v ' + (row.ok ? 'ok' : 'err'), row.ok ? '✓' : '✗'),
    );
    t.append(tr);
  }
  const m = sp.nominal,
    items: HTMLElement[] = [
      table([
        [T('Overshoot (%)'), num(m.overshoot)],
        [T('Settling time (s)'), num(m.settling)],
        [T('Largest |u|'), num(m.umax)],
      ]),
    ];
  if (sp.rows.length)
    items.unshift(
      el('p', sp.all ? 'ok' : 'err', sp.all ? T('Every specification is met.') : T('Some specifications are not met.')),
      t,
      el('h4', '', T('The nominal step response')),
    );
  else items.unshift(el('p', 'note', T('Write the specifications in the card Design specifications.')));
  box.replaceChildren(...items);
}

addView('robust', { draw: drawRobust });
addView('perf', { draw: drawPerformance });
addView('interval', { draw: drawInterval });
addView('specs', { draw: drawSpecs });
