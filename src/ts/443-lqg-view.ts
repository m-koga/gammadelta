// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel LQG and loop transfer recovery =================
   The second textbook, chapter 10 (103-lqg-ltr.ts): for a single-loop plant, the loop of the LQR K(sI − A)⁻¹B and the
   loops K(s)G(s) of the LQG controllers whose filters are designed with the process noise W + q² (loop transfer
   recovery at the input), as Nyquist plots near −1 with the circle |1 + L| = 1 that the LQR never enters, and as gains;
   a table of their margins (the interval of gains, the phase margin, the least |1 + L|) with the margin k_m of the
   uncertain parameters for each controller and for the controller of the settings (H2 against H∞). The margins k_m
   are computed after the page is drawn, and kept while the inputs stay the same. */
import { T } from './020-i18n.ts';
import { freq } from './034-ss.ts';
import { logspace } from './082-controller.ts';
import { plantSys } from './051-entered-plant.ts';
import { S, type State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { muAnalysis, ustructure } from './099-structured.ts';
import { loopMargins, ltrLoops } from './103-lqg-ltr.ts';
import { $, el, hooks } from './400-dom.ts';
import { addView } from './408-panel-views.ts';
import { drawPlot } from './410-plot.ts';
import { ctrlName } from './420-settings.ts';
import { clearPlot, dB, num, VARY_COLORS } from './412-view-kit.ts';
import { numberInput } from './422-settings-events.ts';

type Loops = NonNullable<ReturnType<typeof ltrLoops>>;
// the margins k_m of the controllers, by the inputs that make them (computed after the page is drawn)
let kms: { key: string; v: (number | null)[] } | null = null,
  pending = '';
const keyOf = (r: Result, st: State) => JSON.stringify([r.G, st.plant, st.p[st.plant], st.upar, st.lqg, st.ctrl]);
const W = logspace(-1, 4, 600);

// T: For a single loop only (one input and one output)
/** The panel LQG and loop transfer recovery */
function drawLqg(r: Result, st: State) {
  if (!st.panels.includes('lqg')) return;
  const cn = $<HTMLCanvasElement>('lqgNyq'),
    cb = $<HTMLCanvasElement>('lqgGain');
  let d: Loops | null = null;
  try {
    d = ltrLoops(plantSys(st), st.lqg);
  } catch {
    d = null;
  }
  if (!d) {
    clearPlot(cn, T('For a single loop only (one input and one output)'));
    clearPlot(cb, '');
    $('lqgInfo').replaceChildren();
    return;
  }
  const loops = [
      // the short names of the legends (the table gives the full ones)
      { name: 'LQR', L: d.lqr.L, color: '#1f1a2b', width: 2.2, dash: [6, 3] },
      ...d.lqg.map((l, i) => ({
        name: `q = ${l.q}`,
        L: l.L,
        color: VARY_COLORS[i % VARY_COLORS.length],
        width: 1.5,
        dash: undefined,
      })),
    ].filter(l => l.L !== null),
    pts = loops.map(l => W.map(w => freq(l.L!, w))),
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
      ...loops.map((l, i) => ({
        x: pts[i].map(F => F.re[0][0]),
        y: pts[i].map(F => F.im[0][0]),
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
    series: loops.map((l, i) => ({
      x: W,
      y: dB(pts[i].map(F => Math.hypot(F.re[0][0], F.im[0][0]))),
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
  const key = keyOf(r, st);
  $('lqgInfo').replaceChildren(marginTable(r, d, kms?.key === key ? kms.v : null));
  if (kms?.key === key || pending === key) return;
  pending = key;
  setTimeout(() => {
    const r1 = hooks.result();
    if (pending !== key || !r1 || keyOf(r1, S) !== key) return;
    pending = '';
    const km = (K: Parameters<typeof ustructure>[1] | null) => {
      if (!K) return null;
      const us = ustructure(S, K);
      return 'M' in us && us.stable ? muAnalysis(us, logspace(-1, 4, 30)).margin.margin : null;
    };
    kms = { key, v: [...d.lqg.map(l => km(l.ctrl)), km(r1.K)] };
    if (S.panels.includes('lqg')) $('lqgInfo').replaceChildren(marginTable(r1, d, kms.v));
  }, 20);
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
function marginTable(r: Result, d: Loops, km: (number | null)[] | null) {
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
  const kmText = (i: number) => (km ? (km[i] === null ? '—' : num(km[i]!)) : T('(computing)')),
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
      el('td', 'v', m ? `[${num(m.low)}, ${m.high === Infinity ? '∞)' : num(m.high) + ']'}` : '—'),
      el('td', 'v', m ? num(m.pm) : '—'),
      el('td', 'v', m ? num(m.vm) : '—'),
      el('td', 'v', k),
    );
    t.append(tr);
  }
  return t;
}

// a list of recovery parameters q ≥ 0 (one to five), or null
const parseQ = (text: string): number[] | null => {
  const v = text
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number);
  return v.length >= 1 && v.length <= 5 && v.every(x => Number.isFinite(x) && x >= 0 && x <= 1e8) ? v : null;
};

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
    numberInput('lqgW', 1e-12, 1e12, v => (S.lqg.W = v));
    numberInput('lqgV', 1e-12, 1e12, v => (S.lqg.V = v));
    numberInput('lqgRho', 1e-9, 1e9, v => (S.lqg.rho = v));
    $<HTMLInputElement>('lqgQ').addEventListener('change', e => {
      const inp = e.target as HTMLInputElement,
        v = parseQ(inp.value);
      inp.classList.toggle('bad', !v);
      if (v) {
        S.lqg.q = v;
        hooks.update();
      }
    });
  },
});
