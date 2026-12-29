// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel Analysis with LMIs =================
   The second textbook, chapter 7 (100-lmi-analysis.ts): the H∞ norm of S, T or KS by the bounded real lemma and its
   H2 norm by its LMI, against the Hamiltonian bisection and the Gramian; and the robust stability of the box of the
   uncertain parameters by LMIs at its vertices: quadratic stability at the box and the largest scaling k_Q of the box
   with it, against the exact margin k_m, computed after the page is drawn; on a press of a button, the same with a
   parameter-dependent Lyapunov matrix (stability at the box and the largest scaling k_P), one LMI at a time (each
   takes up to some seconds). A chart compares the scalings with the box of the settings (scaling 1). */
import { T } from './020-i18n.ts';
import type { SS } from './034-ss.ts';
import { S, type State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { boxLmi, brlNorm, h2Lmi, lmiLoop, pdStab, provenAt } from './100-lmi-analysis.ts';
import { $, hooks } from './400-dom.ts';
import { table, yesNo, type Row } from './402-tables.ts';
import { addView } from './408-panel-views.ts';
import { drawPlot } from './410-plot.ts';
import { clearPlot, num } from './412-view-kit.ts';
import { options } from './420-settings.ts';
import { onChange } from './422-settings-events.ts';

type Box = NonNullable<ReturnType<typeof boxLmi>>;
interface Done {
  key: string;
  loop: ReturnType<typeof lmiLoop>;
  norms: { brl: ReturnType<typeof brlNorm>; h2: ReturnType<typeof h2Lmi> } | null;
  box: Box | null;
  /** the parameter-dependent test: its verdict at the box, the bracket of its scaling, and whether it is over */
  pd: { at1: boolean; lo: number; hi: number; over: boolean } | null;
}
let done: Done | null = null,
  pending = '',
  busy = false;

/** The settings the panel depends on */
const keyOf = (r: Result, st: State) =>
  JSON.stringify([st.plant, st.p[st.plant], st.upar.pct[st.plant], r.G, r.K, st.lmian.sys]);
const sysOf = (loop: ReturnType<typeof lmiLoop>['loop'], k: string): SS => loop[k as 'T'];

// T: Computing the LMIs…
// T: The nominal closed loop is unstable: the LMIs need a stable loop
/** The panel Analysis with LMIs */
function drawLmian(r: Result, st: State) {
  if (!st.panels.includes('lmian')) return;
  const cv = $<HTMLCanvasElement>('lmianPlot'),
    info = $('lmianInfo'),
    key = keyOf(r, st);
  if (done?.key === key) return show(done);
  if (!r.stable) {
    clearPlot(cv, T('The nominal closed loop is unstable: the LMIs need a stable loop'));
    info.replaceChildren();
    return;
  }
  clearPlot(cv, T('Computing the LMIs…'));
  info.replaceChildren();
  if (pending === key) return;
  pending = key;
  setTimeout(() => {
    // the result and settings of the page now (they may have changed since)
    const r1 = hooks.result();
    if (pending !== key || !r1 || keyOf(r1, S) !== key) return;
    const loop = lmiLoop(S, r1),
      G = sysOf(loop.loop, S.lmian.sys);
    done = {
      key,
      loop,
      norms: G.n ? { brl: brlNorm(G), h2: h2Lmi(G) } : null,
      box: loop.us ? boxLmi(loop.us) : null,
      pd: null,
    };
    pending = '';
    show(done);
  }, 20);
}

/** The test with a parameter-dependent X: its verdict at the box, then one step of the bisection of its scaling at
 *  a time (from k_Q, proven by quadratic stability, which it includes, to the exact margin) */
function stepPd() {
  const d = done;
  if (!d?.box || !d.loop.us || busy || d.pd?.over) return;
  busy = true;
  hooks.update();
  setTimeout(() => {
    const us = d.loop.us!,
      box = d.box!,
      proven = (f: number) => provenAt(us, pdStab, f);
    if (!d.pd) d.pd = { at1: proven(1) === 1, lo: box.kQ, hi: box.hi, over: false };
    else {
      const mid = (d.pd.lo + d.pd.hi) / 2;
      const g = proven(mid);
      if (g) d.pd.lo = g;
      else d.pd.hi = mid;
    }
    d.pd.over = d.pd.hi - d.pd.lo <= 0.01 * d.pd.hi;
    busy = false;
    if (done !== d) return;
    if (!d.pd.over) stepPd();
    else hooks.update();
  }, 20);
}

// T: quadratic stability (one X)
// T: parameter-dependent X
// T: exact margin k_m
// T: box of the settings
// T: Scaling of the box
/** Draws a result of the LMIs */
function show(d: Done) {
  const cv = $<HTMLCanvasElement>('lmianPlot'),
    info = $('lmianInfo'),
    b = d.box;
  if (b) {
    const bars: [number, number, string, string][] = [
      [3, b.kQ, '#2a6fdb', T('quadratic stability (one X)')],
      ...(d.pd ? [[2, d.pd.lo, '#b0368f', T('parameter-dependent X')] as [number, number, string, string]] : []),
      [1, Math.min(b.exact, b.hi * 1.2), '#1f1a2b', T('exact margin k_m')],
    ];
    const top = Math.max(1.2, ...bars.map(x => x[1])) * 1.1;
    drawPlot(cv, {
      xlabel: T('Scaling of the box'),
      ylabel: '',
      xlim: [0, top],
      ylim: [0, 4],
      series: [
        ...bars.map(([y, k, color, label]) => ({ x: [0, k], y: [y, y], color, label, width: 10 })),
        { x: [1, 1], y: [0, 4], color: '#d9452b', label: T('box of the settings'), dash: [6, 4], width: 1.4 },
      ],
    });
  } else clearPlot(cv, T('Set some parameters uncertain in the card Uncertain parameters'));
  info.replaceChildren(table(rowsOf(d)));
}

// T: Controller of the LMIs
// T: {n} fast modes (faster than {w} rad/s) replaced by their static gains
// T: as set
// T: System
// T: H∞ norm (Hamiltonian bisection)
// T: H∞ norm by the bounded real lemma
// T: H2 norm (Gramian)
// T: H2 norm by the LMI
// T: infinite (D ≠ 0)
// T: {v} (not converged: the best iterate)
// T: Vertices of the box (stable vertex loops)
// T: Quadratically stable over the box
// T: Largest scaling with quadratic stability k_Q
// T: Stable over the box with a parameter-dependent X
// T: Largest scaling with a parameter-dependent X k_P
// T: Press the button (each LMI takes up to some seconds)
// T: computing…
// T: Exact stability margin k_m of the real parameters
/** The rows of the table of the panel */
function rowsOf(d: Done): Row[] {
  const L = d.loop,
    lmiVal = (v: number, ok: boolean) =>
      ok ? num(v) : T('{v} (not converged: the best iterate)').replace('{v}', num(v)),
    rows: Row[] = [
      [
        T('Controller of the LMIs'),
        L.removed
          ? T('{n} fast modes (faster than {w} rad/s) replaced by their static gains')
              .replace('{n}', String(L.removed))
              .replace('{w}', num(L.wmax))
          : T('as set'),
      ],
    ];
  if (d.norms) {
    const { brl, h2 } = d.norms;
    rows.push(
      [T('System'), S.lmian.sys],
      [T('H∞ norm (Hamiltonian bisection)'), num(brl.exact)],
      [T('H∞ norm by the bounded real lemma'), lmiVal(brl.lmi, brl.ok)],
      [T('H2 norm (Gramian)'), h2 ? num(h2.exact) : T('infinite (D ≠ 0)')],
      [T('H2 norm by the LMI'), h2 ? lmiVal(h2.lmi, h2.ok) : T('infinite (D ≠ 0)')],
    );
  }
  const b = d.box;
  if (b) {
    const big = (k: number) => (k >= b.hi ? `≥ ${num(b.hi)}` : num(k));
    rows.push(
      [T('Vertices of the box (stable vertex loops)'), `${b.vertices} (${b.stableVertices})`],
      [T('Quadratically stable over the box'), ...yesNo(b.quad.t < -1e-9)],
      [T('Largest scaling with quadratic stability k_Q'), big(b.kQ)],
      d.pd
        ? [T('Stable over the box with a parameter-dependent X'), ...yesNo(d.pd.at1)]
        : [
            T('Stable over the box with a parameter-dependent X'),
            busy ? T('computing…') : T('Press the button (each LMI takes up to some seconds)'),
          ],
      [
        T('Largest scaling with a parameter-dependent X k_P'),
        d.pd ? (d.pd.over ? big(d.pd.lo) : `${T('computing…')} ${num(d.pd.lo)}–${num(d.pd.hi)}`) : '—',
      ],
      [T('Exact stability margin k_m of the real parameters'), Number.isFinite(b.exact) ? num(b.exact) : '∞'],
    );
  }
  return rows;
}

// T: complementary sensitivity T
// T: sensitivity S
// T: KS (from r to u)
const SYSTEMS: [string, string][] = [
  ['T', 'complementary sensitivity T'],
  ['S', 'sensitivity S'],
  ['KS', 'KS (from r to u)'],
];
addView('lmian', {
  draw: drawLmian,
  build: () =>
    options(
      'lmianSys',
      SYSTEMS.map(([k, n]): [string, string] => [k, T(n)]),
      S.lmian.sys,
    ),
  init: () => {
    onChange<HTMLSelectElement>('lmianSys', s => (S.lmian.sys = s.value as State['lmian']['sys']));
    $('lmianPd').addEventListener('click', stepPd);
  },
});
