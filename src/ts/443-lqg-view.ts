// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel LQG and loop transfer recovery =================
   The second textbook, chapter 10 (103-lqg-ltr.ts): for a single-loop plant, the loop of the LQR K(sI − A)⁻¹B and the
   loops K(s)G(s) of the LQG controllers whose filters are designed with the process noise W + q² (loop transfer
   recovery at the input), as Nyquist plots near −1 with the circle |1 + L| = 1 that the LQR never enters, and as gains;
   a table of their margins (the interval of gains, the phase margin, the least |1 + L|) with the margin k_m of the
   uncertain parameters for each controller and for the controller of the settings (H2 against H∞). The margins k_m
   are computed in a worker after the page is drawn (a button stops them), and kept while the inputs stay the same. */
import { T } from './020-i18n.ts';
import { S, type State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { loopMargins, ltrCurves, ltrLoops, settingsLoops } from './103-lqg-ltr.ts';
import { $, el } from './400-dom.ts';
import { addView } from './408-panel-views.ts';
import { drawPlot } from './410-plot.ts';
import { ctrlName } from './420-settings.ts';
import { work } from './411-worker.ts';
import { clearPlot, dB, num, VARY_COLORS } from './412-view-kit.ts';
import { busyLine, later, stoppedLine } from './413-later.ts';
import { fieldList, fieldNumber } from './419-setting-inputs.ts';

type Loops = NonNullable<ReturnType<typeof ltrLoops>>;
const keyOf = (r: Result, st: State) => JSON.stringify([r.G, st.plant, st.p[st.plant], st.upar, st.lqg, st.ctrl]);
// the margins k_m of the controllers for the inputs of the page (computed after the page is drawn)
const kms = later<(number | null)[]>('lqg', keyOf);

// T: For a single loop only (one input and one output)
/** The panel LQG and loop transfer recovery */
function drawLqg(r: Result, st: State) {
  if (!st.panels.includes('lqg')) return;
  const cn = $<HTMLCanvasElement>('lqgNyq'),
    cb = $<HTMLCanvasElement>('lqgGain');
  const d = settingsLoops(st);
  if (!d) {
    clearPlot(cn, T('For a single loop only (one input and one output)'));
    clearPlot(cb, '');
    $('lqgInfo').replaceChildren();
    return;
  }
  const c = ltrCurves(d),
    loops = [
      // the short names of the legends (the table gives the full ones)
      { name: 'LQR', curve: c.lqr, color: '#1f1a2b', width: 2.2, dash: [6, 3] },
      ...d.lqg.map((l, i) => ({
        name: `q = ${l.q}`,
        curve: c.lqg[i],
        color: VARY_COLORS[i % VARY_COLORS.length],
        width: 1.5,
        dash: undefined,
      })),
    ].flatMap(l => (l.curve ? [{ ...l, curve: l.curve }] : [])),
    circle = Array.from({ length: 121 }, (_, i) => (2 * Math.PI * i) / 120);
  drawPlot(cn, {
    xlabel: 'Re L',
    ylabel: 'Im L',
    xlim: [-3, 1.5],
    ylim: [-2.5, 2.5],
    series: [
      {
        x: circle.map(t => -1 + Math.cos(t)),
        y: circle.map(t => Math.sin(t)),
        color: '#d9452b',
        label: '|1 + L| = 1',
        width: 1,
        dash: [4, 3],
      },
      { x: [-1], y: [0], color: '#d9452b', label: '', dots: true },
      ...loops.map(l => ({
        x: l.curve.re,
        y: l.curve.im,
        color: l.color,
        label: l.name,
        width: l.width,
        dash: l.dash,
      })),
    ],
  });
  drawPlot(cb, {
    xlog: true,
    xlabel: T('Angular frequency ω (rad/s)'),
    // T: Gain of the loop |L(jω)| (dB)
    ylabel: T('Gain of the loop |L(jω)| (dB)'),
    series: loops.map(l => ({
      x: c.w,
      y: dB(l.curve.mag),
      color: l.color,
      label: l.name,
      width: l.width,
      dash: l.dash,
    })),
  });
  showTable(r, st, d);
}

// the table of the margins, with k_m when computed (else computed after the page is drawn)
function showTable(r: Result, st: State, d: Loops) {
  const v = kms.get(r, st),
    stopped = !v && kms.stopped(r, st);
  $('lqgInfo').replaceChildren(
    marginTable(r, d, v ?? null, stopped),
    ...(v ? [] : [stopped ? stoppedLine(() => kms.again()) : busyLine('', () => kms.stop())]),
  );
  if (v || stopped) return;
  kms.run(
    r,
    st,
    () => work('lqg', 'paramMargins', st, [...d.lqg.map(l => l.ctrl), r.K]),
    v1 => {
      if (S.panels.includes('lqg')) $('lqgInfo').replaceChildren(marginTable(r, d, v1));
    },
  );
}

// T: LQR (state feedback)
// T: LQG, q = {q}
// T: Loop
// T: Gains that keep it stable
// T: Phase margin (°)
// T: Least |1 + L|
// T: Margin k_m of the parameters
// T: (computing)
/** The margins of the loops and of the controller of the settings */
function marginTable(r: Result, d: Loops, km: (number | null)[] | null, stopped = false) {
  const t = el('table', 'variants'),
    head = el('tr');
  for (const h of [
    T('Loop'),
    T('Gains that keep it stable'),
    T('Phase margin (°)'),
    T('Least |1 + L|'),
    T('Margin k_m of the parameters'),
  ])
    head.append(el('th', '', h));
  t.append(head);
  const kmText = (i: number) => (km ? (km[i] === null ? '—' : num(km[i]!)) : stopped ? '—' : T('(computing)')),
    own = r.G.m === 1 && r.G.p === 1 && r.K.m === 1 ? loopMargins(r.L) : null,
    rows: [string, ReturnType<typeof loopMargins> | null, string][] = [
      [T('LQR (state feedback)'), d.lqr.m, '—'],
      ...d.lqg.map((l, i): [string, ReturnType<typeof loopMargins> | null, string] => [
        T('LQG, q = {q}', { q: l.q }),
        l.m,
        kmText(i),
      ]),
      [ctrlName(S.ctrl), own, kmText(d.lqg.length)],
    ];
  for (const [name, m, k] of rows) {
    const tr = el('tr');
    tr.append(
      el('td', '', name),
      el('td', 'v', m ? `(${num(m.low, 7)}, ${num(m.high, 7)})` : '—'),
      el('td', 'v', m ? num(m.pm) : '—'),
      el('td', 'v', m ? num(m.vm) : '—'),
      el('td', 'v', k),
    );
    t.append(tr);
  }
  return t;
}

// a list of recovery parameters q ≥ 0 (one to five), or null
addView('lqg', {
  draw: drawLqg,
  build: () => {
    const d = S.lqg;
    $<HTMLInputElement>('lqgW').value = String(d.W);
    $<HTMLInputElement>('lqgV').value = String(d.V);
    $<HTMLInputElement>('lqgRho').value = String(d.rho);
    $<HTMLInputElement>('lqgQ').value = d.q.join(', ');
  },
  init: () => {
    fieldNumber('lqgW', 'lqg.W');
    fieldNumber('lqgV', 'lqg.V');
    fieldNumber('lqgRho', 'lqg.rho');
    fieldList('lqgQ', 'lqg.q');
  },
});
