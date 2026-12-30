// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel Controller reduction =================
   The second textbook, chapter 12 (105-reduction.ts): the controller of the settings, or the best controller of the
   run of D–K iteration, reduced to each order by the method chosen (balanced truncation, optimal Hankel norm
   approximation, the coprime factors, or the weights of the closed loop). The first plot shows the gains of K, of K_r
   of the order shown and of their difference; the second the step responses of the two loops; the third the peak of μ
   of robust performance against the order (computed after the page is drawn, one order at a time), or without
   uncertain parameters ‖T − T_r‖∞. The table gives for each order the value truncated, the bound, the errors and μ. */
import { T } from './020-i18n.ts';
import { freq, type SS } from './034-ss.ts';
import { RED_METHODS, S, type RedMethod, type State } from './060-state.ts';
import { loopStep } from './086-specs.ts';
import type { Result } from './090-analysis.ts';
import { type Reduced, reduceController, reducedMu, reductionError } from './105-reduction.ts';
import { $, el, hooks } from './400-dom.ts';
import { table, type Row } from './402-tables.ts';
import { addView } from './408-panel-views.ts';
import { drawPlot } from './410-plot.ts';
import { clearPlot, COLORS, num } from './412-view-kit.ts';
import { numberInput, onChange } from './422-settings-events.ts';
import { structureOrNote } from './426-ulft-views.ts';
import { dkBest } from './428-dk-view.ts';

/** The frequencies of μ (as the panel D–K iteration: 30 over the range of the results) */
const freqs = (lo: number, hi: number) => {
  const a = Math.log10(lo),
    b = Math.log10(hi);
  return Array.from({ length: 30 }, (_, i) => 10 ** (a + ((b - a) * i) / 29));
};
// T: Balanced truncation
// T: Hankel norm approximation
// T: Coprime factors
// T: Weighted by the closed loop
const METHOD_NAMES: Record<RedMethod, string> = {
  balanced: 'Balanced truncation',
  hankel: 'Hankel norm approximation',
  coprime: 'Coprime factors',
  weighted: 'Weighted by the closed loop',
};

interface OrderRow {
  r: number;
  red: Reduced | null;
  err: ReturnType<typeof reductionError> | null;
  /** the peak of μ of robust performance (undefined: not yet computed, NaN: an unstable loop) */
  mu?: number;
}
// the rows of the controller, method and settings of the key, and μ of the full controller
let cache: {
  key: string;
  K: SS;
  rows: OrderRow[];
  muFull?: number;
  us: Exclude<ReturnType<typeof structureOrNote>, string> | null;
  w: number[];
} | null = null;
let busy = '';

/** The controller the panel reduces, or the note that says why there is none */
function controllerOf(r: Result, st: State): SS | string {
  if (r.G.m !== 1 || r.G.p !== 1) return T('For a single loop only (one input and one output)');
  if (st.kred.source === 'dk') {
    const b = dkBest(r, st);
    return b ? b.K : T('Run D–K iteration in its panel first: its best controller is reduced here');
  }
  return r.error ? T('No controller to reduce') : r.K;
}

// the rows of every order below that of K (from the states of its unstable part kept)
function rowsOf(G: SS, K: SS, method: RedMethod): OrderRow[] {
  const rows: OrderRow[] = [];
  for (let r = 1; r < K.n; r++) {
    try {
      const red = reduceController(G, K, method, r);
      if (red) rows.push({ r, red, err: reductionError(G, K, red, method) });
    } catch {
      rows.push({ r, red: null, err: null });
    }
  }
  return rows;
}

// computes μ of the next order not yet computed after the page is drawn, then draws the page again
function muNext() {
  const c = cache;
  if (!c || busy === c.key || !c.us) return;
  const todo = c.muFull === undefined ? null : c.rows.find(x => x.mu === undefined);
  if (c.muFull !== undefined && !todo) return;
  busy = c.key;
  setTimeout(() => {
    busy = '';
    if (cache !== c) return;
    const mu = (K: SS) => (c.us ? reducedMu(c.us, S.w, K, c.w) : NaN);
    if (!todo) c.muFull = mu(c.K);
    else todo.mu = todo.err?.stable && todo.red ? mu(todo.red.K) : NaN;
    hooks.update();
  }, 20);
}

// T: Gain |K(jω)| (dB)
// T: |K − K_r|
// T: Step response y
// T: Peak of μ (robust performance)
// T: ‖T − T_r‖∞ (log₁₀)
// T: Order r
// T: full
// T: reduced, r = {r}
/** The panel Controller reduction */
function drawKred(r: Result, st: State) {
  if (!st.panels.includes('kred')) return;
  const cg = $<HTMLCanvasElement>('kredGain'),
    cs = $<HTMLCanvasElement>('kredStep'),
    cm = $<HTMLCanvasElement>('kredMu'),
    info = $('kredInfo'),
    note = (msg: string) => {
      clearPlot(cg, msg);
      clearPlot(cs, '');
      clearPlot(cm, '');
      info.replaceChildren();
    },
    K = controllerOf(r, st);
  if (typeof K === 'string') return note(K);
  if (K.n < 2) return note(T('The controller has fewer than two states: nothing to reduce'));
  const us = structureOrNote(r, st),
    w = freqs(r.w[0], r.w[r.w.length - 1]),
    key = JSON.stringify([st.kred.source, st.kred.method, K, r.G, st.upar.pct[st.plant], st.w]);
  if (!cache || cache.key !== key)
    cache = { key, K, rows: rowsOf(r.G, K, st.kred.method), us: typeof us === 'string' ? null : us, w };
  const c = cache,
    shown = c.rows.find(x => x.r === st.kred.order) ?? c.rows[c.rows.length - 1];
  if (!shown?.red) return note(T('The controller could not be reduced by this method'));
  drawGains(cg, r, K, shown.red.K, shown.r);
  drawSteps(cs, r, st, K, shown.red.K, shown.r);
  drawOrders(cm, c);
  info.replaceChildren(orderTable(c, st.kred.method), table(summary(K, c, shown, st.kred.method)));
  muNext();
}

// the gains of K, K_r and K − K_r
function drawGains(cv: HTMLCanvasElement, r: Result, K: SS, Kr: SS, order: number) {
  const db = (x: number) => 20 * Math.log10(Math.max(x, 1e-12)),
    at = (H: SS) => r.w.map(om => freq(H, om)),
    fk = at(K),
    fr = at(Kr),
    abs = (f: ReturnType<typeof freq>) => Math.hypot(f.re[0][0], f.im[0][0]);
  drawPlot(cv, {
    xlog: true,
    xlabel: T('Angular frequency ω (rad/s)'),
    ylabel: T('Gain |K(jω)| (dB)'),
    series: [
      { x: r.w, y: fk.map(f => db(abs(f))), color: COLORS.L, label: T('full'), width: 2 },
      { x: r.w, y: fr.map(f => db(abs(f))), color: COLORS.T, label: T('reduced, r = {r}', { r: order }), dash: [6, 3] },
      {
        x: r.w,
        y: fk.map((f, i) => db(Math.hypot(f.re[0][0] - fr[i].re[0][0], f.im[0][0] - fr[i].im[0][0]))),
        color: '#8a829a',
        label: T('|K − K_r|'),
        width: 1,
      },
    ],
  });
}

// the step responses of the loops of K and of K_r
function drawSteps(cv: HTMLCanvasElement, r: Result, st: State, K: SS, Kr: SS, order: number) {
  const a = loopStep(r.G, K, null, st.tEnd, 400),
    b = loopStep(r.G, Kr, null, st.tEnd, 400);
  drawPlot(cv, {
    xlabel: T('Time t (s)'),
    ylabel: T('Step response y'),
    series: [
      { x: a.t, y: a.y, color: COLORS.L, label: T('full'), width: 2 },
      { x: b.t, y: b.y, color: COLORS.T, label: T('reduced, r = {r}', { r: order }), dash: [6, 3] },
    ],
  });
}

// μ against the order (with μ of the full controller as a line), or ‖T − T_r‖∞ without uncertain parameters
function drawOrders(cv: HTMLCanvasElement, c: NonNullable<typeof cache>) {
  const x = c.rows.map(o => o.r),
    xlim: [number, number] = [0.5, c.K.n + 0.5];
  if (c.us) {
    const full = c.muFull ?? NaN,
      top = Math.max(1.5, 2 * full || 0),
      // a value above the scale at its top (the room above it for the legend)
      y = c.rows.map(o => (o.mu === undefined ? NaN : Math.min(o.mu, top)));
    drawPlot(cv, {
      xlabel: T('Order r'),
      ylabel: T('Peak of μ (robust performance)'),
      xlim,
      ylim: [0, 1.3 * top],
      series: [
        { x: [...x, c.K.n], y: [...y, full], color: COLORS.T, label: T('reduced'), dots: true, width: 0 },
        { x: [0.5, c.K.n + 0.5], y: [full, full], color: COLORS.L, label: T('full'), dash: [6, 3] },
        { x: [0.5, c.K.n + 0.5], y: [1, 1], color: '#8a829a', label: 'μ = 1', width: 1 },
      ],
    });
  } else
    drawPlot(cv, {
      xlabel: T('Order r'),
      ylabel: T('‖T − T_r‖∞ (log₁₀)'),
      xlim,
      series: [
        {
          x,
          y: c.rows.map(o => (o.err && Number.isFinite(o.err.eT) ? Math.log10(Math.max(o.err.eT, 1e-12)) : NaN)),
          color: COLORS.T,
          label: T('reduced'),
          dots: true,
          width: 0,
        },
      ],
    });
}

// T: Value truncated σᵣ₊₁
// T: Bound
// T: ‖K − K_r‖∞
// T: ‖[Ñ − Ñ_r, M̃ − M̃_r]‖∞
// T: ‖S G (K − K_r)‖∞
// T: ‖T − T_r‖∞
// T: Peak of μ
// T: unstable
// T: (computing)
/** The table of the orders */
function orderTable(c: NonNullable<typeof cache>, method: RedMethod) {
  const t = el('table', 'variants'),
    head = el('tr'),
    cop = method === 'coprime',
    cols = [
      T('Order r'),
      T('Value truncated σᵣ₊₁'),
      T('Bound'),
      cop ? T('‖[Ñ − Ñ_r, M̃ − M̃_r]‖∞') : T('‖K − K_r‖∞'),
      ...(cop ? [] : [T('‖S G (K − K_r)‖∞')]),
      T('‖T − T_r‖∞'),
      ...(c.us ? [T('Peak of μ')] : []),
    ];
  for (const h of cols) head.append(el('th', '', h));
  t.append(head);
  for (const o of c.rows) {
    const tr = el('tr'),
      e = o.err,
      red = o.red,
      cell = (text: string, cls = '') => tr.append(el('td', cls, text));
    cell(String(o.r));
    if (!red || !e) {
      cell('—');
      t.append(tr);
      continue;
    }
    const sv = red.sv[o.r - red.kept];
    cell(sv === undefined ? '—' : num(sv));
    cell(Number.isFinite(red.bound) ? num(red.bound) : '—');
    if (cop) cell(num(e.eF), e.eF < e.b ? 'ok' : '');
    else cell(num(e.eK));
    if (!cop) cell(Number.isFinite(e.eSG) ? num(e.eSG) : '—', e.eSG < 1 ? 'ok' : '');
    cell(e.stable ? num(e.eT) : T('unstable'), e.stable ? '' : 'err');
    if (c.us) cell(o.mu === undefined ? T('(computing)') : Number.isFinite(o.mu) ? num(o.mu, 3) : '—');
    t.append(tr);
  }
  return t;
}

// T: Method
// T: Order of the controller
// T: States of its unstable part (kept)
// T: Stability margin b(G, K)
// T: Peak of μ of the full controller
// T: Hankel norm of the error ‖K − K_r‖_H (r = {r})
/** The lines below the table */
function summary(K: SS, c: NonNullable<typeof cache>, shown: OrderRow, method: RedMethod): Row[] {
  const rows: Row[] = [
    [T('Method'), T(METHOD_NAMES[method])],
    [T('Order of the controller'), String(K.n)],
  ];
  if (method !== 'coprime') rows.push([T('States of its unstable part (kept)'), String(shown.red?.kept ?? 0)]);
  if (method === 'coprime' && shown.err) rows.push([T('Stability margin b(G, K)'), num(shown.err.b)]);
  if (c.us)
    rows.push([T('Peak of μ of the full controller'), c.muFull === undefined ? T('(computing)') : num(c.muFull, 3)]);
  if (method !== 'coprime' && shown.err && Number.isFinite(shown.err.hankel))
    rows.push([T('Hankel norm of the error ‖K − K_r‖_H (r = {r})', { r: shown.r }), num(shown.err.hankel)]);
  return rows;
}

addView('kred', {
  draw: drawKred,
  build: () => {
    $<HTMLSelectElement>('kredSource').value = S.kred.source;
    $<HTMLSelectElement>('kredMethod').value = S.kred.method;
    $<HTMLInputElement>('kredOrder').value = String(S.kred.order);
  },
  init: () => {
    const m = $<HTMLSelectElement>('kredMethod');
    if (!m.options.length)
      m.replaceChildren(...RED_METHODS.map(k => Object.assign(el('option', '', T(METHOD_NAMES[k])), { value: k })));
    onChange<HTMLSelectElement>('kredSource', e => (S.kred.source = e.value === 'dk' ? 'dk' : 'ctrl'));
    onChange<HTMLSelectElement>('kredMethod', e => {
      if (RED_METHODS.includes(e.value as RedMethod)) S.kred.method = e.value as RedMethod;
    });
    numberInput('kredOrder', 1, 100, v => (S.kred.order = Math.round(v)));
  },
});
