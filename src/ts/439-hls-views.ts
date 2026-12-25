// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panels H∞ loop shaping and Comparison of designs =================
   H∞ loop shaping: the shaped loop |G W₁| against the achieved loop |G K|, γ_min and ε_max of the shaped plant, γ and
   ε of the controller, its order and poles. Comparison of designs: the step responses of the kept designs (nominal,
   and the plants of the set) and their measures. */
import { T } from './020-i18n.ts';
import { designOf, MAX_DESIGNS, S } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { $, el, hooks } from './400-dom.ts';
import { drawPlot } from './410-plot.ts';
import { clearPlot, COLORS, complexText, dB, dbRange, num } from './430-views.ts';
import { addView } from './408-panel-views.ts';
import { ctrlName } from './420-settings.ts';
import { numberInput } from './422-settings-events.ts';

/** The colours of the kept designs */
const DESIGN_COLORS = ['#2a6fdb', '#d9452b', '#2e9d6a', '#b0368f'];

// a table of rows [key, value, class]
function table(rows: [string, string, string?][]): HTMLTableElement {
  const t = el('table');
  for (const [k, v, cls] of rows) {
    const tr = el('tr');
    tr.append(el('td', '', k), el('td', 'v ' + (cls ?? ''), v));
    t.append(tr);
  }
  return t;
}

/** The panel H∞ loop shaping */
function drawHls(r: Result) {
  const cv = $<HTMLCanvasElement>('hlsPlot'),
    box = $('hlsInfo'),
    h = r.hls;
  if (!h || !r.hlsGain) {
    clearPlot(cv, T('Choose the H∞ loop shaping controller'));
    box.replaceChildren();
    return;
  }
  const ls = dB(r.hlsGain.Ls),
    l = dB(r.hlsGain.L);
  drawPlot(cv, {
    xlog: true,
    xlabel: T('Frequency ω (rad/s)'),
    ylabel: T('Gain (dB)'),
    ylim: dbRange(ls, l),
    series: [
      { x: r.w, y: ls, color: '#8a829a', label: T('shaped loop |G W₁|'), dash: [6, 4] },
      ...(r.error ? [] : [{ x: r.w, y: l, color: COLORS.L, label: T('loop |G K|') }]),
      { x: r.w, y: r.w.map(() => 0), color: '#b9b0c9', label: '', width: 1 },
    ],
  });
  const rows: [string, string, string?][] = [
    ['γ_min', num(h.gammaMin)],
    [T('Largest stability margin ε_max = 1/γ_min'), num(h.epsMax), h.epsMax >= 0.25 ? 'ok' : 'err'],
    [T('γ of the controller'), `${num(h.gamma)} (γ/γ_min = ${num(h.gamma / h.gammaMin)})`],
  ];
  if (!r.error) {
    rows.push([T('Stability margin of the controller ε = 1/γ'), num(h.eps)]);
    rows.push([T('Order of the controller'), String(h.order)]);
    if (h.kpoles.length <= 10) rows.push([T('Poles of the controller'), h.kpoles.map(complexText).join(', '), 'poles']);
    if (r.margins) {
      rows.push([T('Gain margin'), Number.isFinite(r.margins.gmDb) ? `${num(r.margins.gmDb, 3)} dB` : '∞']);
      rows.push([T('Phase margin'), Number.isFinite(r.margins.pm) ? `${num(r.margins.pm, 3)}°` : '∞']);
    }
  } else rows.push([T('Error'), r.error, 'err']);
  box.replaceChildren(
    table(rows),
    el(
      'p',
      'note',
      T('ε_max above about 0.25 means that the shape can be kept robustly; a small ε_max asks for a new shape.'),
    ),
  );
}

// the range of a plot of responses: the data, but within −0.5 … 2
function respRange(vs: number[][]): [number, number] {
  const all = vs.flat().filter(Number.isFinite),
    lo = Math.max(-0.5, Math.min(0, ...all)),
    hi = Math.min(2, Math.max(1.1, ...all) * 1.05);
  return [lo, hi];
}

/** The panel Comparison of designs */
function drawCompare(r: Result) {
  const cy = $<HTMLCanvasElement>('compareYPlot'),
    cu = $<HTMLCanvasElement>('compareUPlot'),
    box = $('compareInfo'),
    c = r.compare;
  if (!c.length) {
    const note = T('Keep designs with the button above to compare them');
    clearPlot(cy, note);
    clearPlot(cu, note);
    box.replaceChildren();
    return;
  }
  const xl = T('Time t (s)'),
    color = (i: number) => DESIGN_COLORS[i % DESIGN_COLORS.length];
  drawPlot(cy, {
    xlabel: xl,
    ylabel: 'y',
    ylim: respRange(c.flatMap(d => [d.y, ...d.ys])),
    series: c.flatMap((d, i) => [
      ...d.ys.map(y => ({ x: d.t, y, color: color(i), label: '', width: 0.8 })),
      { x: d.t, y: d.y, color: color(i), label: d.name, width: 2.2 },
    ]),
  });
  drawPlot(cu, {
    xlabel: xl,
    ylabel: 'u',
    series: c.map((d, i) => ({ x: d.t, y: d.u, color: color(i), label: d.name })),
  });
  box.replaceChildren(...compareTable(r, color));
}
// a row of the table of the designs: its name in its colour, its measures, and its error under it
function designRow(r: Result, d: Result['compare'][number], color: string, cols: number): HTMLTableRowElement[] {
  const tr = el('tr'),
    name = el('td', 'v');
  name.append(el('span', 'swatch', '■'), document.createTextNode(' ' + d.name));
  (name.firstChild as HTMLElement).style.color = color;
  const cell = (v: number, digits = 3, cls = '') => el('td', 'v ' + cls, Number.isFinite(v) ? num(v, digits) : '∞');
  tr.append(
    name,
    cell(d.nominal.overshoot),
    cell(d.nominal.settling),
    cell(d.nominal.umax),
    d.set
      ? el('td', 'v ' + (d.set.stable === d.set.count ? 'ok' : 'err'), `${d.set.stable} / ${d.set.count}`)
      : el('td', 'v', '—'),
    d.set ? cell(d.set.overshoot) : el('td', 'v', '—'),
    d.set ? cell(d.set.settling) : el('td', 'v', '—'),
    d.set ? cell(d.set.umax) : el('td', 'v', '—'),
    cell(d.normS),
    el('td', 'v', d.eps === null ? '—' : num(d.eps, 3)),
  );
  // an interaction below 10⁻⁹ is rounding (a decoupled loop)
  const tiny = (v: number) => (Math.abs(v) < 1e-9 ? 0 : v);
  if (r.G.p > 1) tr.append(cell(tiny(d.cross)), d.crossSet === null ? el('td', 'v', '—') : cell(tiny(d.crossSet)));
  if (!d.error) return [tr];
  const er = el('tr'),
    td = el('td', 'err', d.error);
  td.colSpan = cols;
  er.append(td);
  return [tr, er];
}
// the table of the designs (scrolled within its box) and the notes under it
function compareTable(r: Result, color: (i: number) => string): HTMLElement[] {
  const t = el('table', 'variants'),
    head = el('tr');
  // T: Design
  // T: Overshoot (%)
  // T: Settling time (s)
  // T: Largest |u|
  // T: Stable loops of the set
  // T: Worst overshoot (%)
  // T: Worst settling time (s)
  // T: Worst |u|
  // T: Largest |y₂| (interaction)
  // T: Worst |y₂|
  const cols = [
    'Design',
    'Overshoot (%)',
    'Settling time (s)',
    'Largest |u|',
    'Stable loops of the set',
    'Worst overshoot (%)',
    'Worst settling time (s)',
    'Worst |u|',
    '‖S‖∞',
    'ε',
    ...(r.G.p > 1 ? ['Largest |y₂| (interaction)', 'Worst |y₂|'] : []),
  ];
  for (const k of cols) head.append(el('th', '', k.includes('‖') || k === 'ε' ? k : T(k)));
  t.append(head);
  r.compare.forEach((d, i) => t.append(...designRow(r, d, color(i), cols.length)));
  const notes = [
    r.G.p > 1
      ? T(
          'Thick lines: the nominal plant; thin lines: the plant with the gain errors at every combination of their signs (when the gain errors are on). The responses are those of y₁ to a step of r₁.',
        )
      : T('Thick lines: the nominal plant; thin lines: the plants of the set (when the set is on).'),
  ];
  if (r.compare.length && S.compare.sat > 0)
    notes.push(T('The control input is limited to |u| ≤ {u}.', { u: num(S.compare.sat) }));
  const wrap = el('div', 'scroll-x');
  wrap.append(t);
  return [wrap, ...notes.map(n => el('p', 'note', n))];
}

addView('hls', { draw: drawHls });
// the panel Comparison of designs: keep the design of the settings (the oldest goes when the list is full), or none
function initCompare() {
  $('keepDesign').addEventListener('click', () => {
    const items = S.compare.items,
      n = items.length ? Math.max(...items.map(d => parseInt(d.name, 10) || 0)) + 1 : 1;
    items.push(designOf(S, `${n}: ${ctrlName(S.ctrl)}`));
    if (items.length > MAX_DESIGNS) items.shift();
    hooks.update();
  });
  $('clearDesigns').addEventListener('click', () => {
    S.compare.items = [];
    hooks.update();
  });
}

addView('compare', {
  draw: drawCompare,
  build: () => ($<HTMLInputElement>('compareSat').value = String(S.compare.sat)),
  init: () => {
    numberInput('compareSat', 0, 1e6, v => (S.compare.sat = v));
    initCompare();
  },
});
