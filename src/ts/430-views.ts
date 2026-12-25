// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panels: plots and the table of results ================= */
import { T } from './020-i18n.ts';
import type { CVec } from './032-svd.ts';
import type { Result } from './090-analysis.ts';
import { $, el } from './400-dom.ts';
import { S } from './060-state.ts';
import { drawPlot } from './410-plot.ts';
import { addView } from './408-panel-views.ts';

export const dB = (v: number[]) => v.map(x => 20 * Math.log10(x));
/** The colours of the varied plants */
const VARY_COLORS = ['#e08a1e', '#2e9d6a', '#b0368f', '#5b8bd9', '#8c6d1f', '#d9452b', '#5a5a5a', '#7a49c7'];
export const COLORS = {
  S: '#2a6fdb',
  T: '#d9452b',
  G: '#8a829a',
  K: '#6d47a8',
  L: '#1f1a2b',
  y: '#2a6fdb',
  r: '#8a829a',
};
/** The number as the panels write it */
export const num = (x: number, digits = 4): string =>
  !Number.isFinite(x)
    ? '∞'
    : Math.abs(x) >= 1e5 || (x !== 0 && Math.abs(x) < 1e-3)
      ? x.toExponential(digits - 1)
      : String(+x.toPrecision(digits));

// a sensible range of dB: the data, but not below −80 dB under the highest gain
export function dbRange(...vs: number[][]): [number, number] {
  const all = vs.flat().filter(Number.isFinite),
    hi = Math.min(80, Math.ceil(Math.max(...all) / 10) * 10 + 10),
    lo = Math.max(hi - 120, Math.floor(Math.min(...all) / 10) * 10);
  return [lo, hi];
}

// the phase of L at a frequency, read from the unwrapped phase on the grid (linear in log ω)
function phaseAt(r: Result, w: number): number {
  const k = r.w.findIndex(x => x >= w);
  if (k <= 0) return r.phaseL[Math.max(0, k)];
  const t = Math.log(w / r.w[k - 1]) / Math.log(r.w[k] / r.w[k - 1]);
  return r.phaseL[k - 1] + t * (r.phaseL[k] - r.phaseL[k - 1]);
}

/** The Nyquist plot of L: ω > 0 and its mirror image ω < 0, the point −1, the unit circle and the circle of the
 *  vector margin around −1 */
function drawNyquist(r: Result) {
  const cv = $<HTMLCanvasElement>('nyquistPlot');
  if (!r.margins) return clearPlot(cv, T('For a single loop only (one input and one output)'));
  const { re, im } = r.nyquist,
    circle = (cx: number, rad: number) => {
      const t = Array.from({ length: 121 }, (_, i) => (2 * Math.PI * i) / 120);
      return { x: t.map(a => cx + rad * Math.cos(a)), y: t.map(a => rad * Math.sin(a)) };
    },
    unit = circle(0, 1),
    vm = Number.isFinite(r.margins.vm) ? circle(-1, r.margins.vm) : null;
  // the discs of uncertainty |W_I L| around L(jω) (red where a disc contains −1)
  const discs = (r.robust?.discs ?? []).map((d, i) => {
    const c = circle(d.re, d.r);
    return {
      x: c.x,
      y: c.y.map(v => v + d.im),
      color: d.hit ? '#e8a093' : '#9dbbe8',
      label: i ? '' : T('discs |W_I L|'),
      width: 1,
    };
  });
  // the view: around −1, wide enough for the unit circle; the plot outside it is cut (an aspect near 1.6 : 1)
  const span = 2.4;
  drawPlot(cv, {
    xlabel: 'Re L(jω)',
    ylabel: 'Im L(jω)',
    xlim: [-4.6, 3.4],
    ylim: [-span, span],
    series: [
      ...discs,
      { x: re, y: im, color: COLORS.L, label: 'L(jω), ω > 0' },
      { x: re, y: im.map(v => -v), color: COLORS.L, label: 'ω < 0', dash: [4, 3], width: 1.2 },
      { x: unit.x, y: unit.y, color: '#b9b0c9', label: '|L| = 1', width: 1 },
      ...(vm ? [{ x: vm.x, y: vm.y, color: COLORS.S, label: T('vector margin'), dash: [6, 4], width: 1.4 }] : []),
      { x: [-1], y: [0], color: COLORS.T, label: '−1', dots: true },
    ],
  });
}

/** Clears a plot and writes a short note in its middle */
export function clearPlot(cv: HTMLCanvasElement, note: string) {
  const dpr = window.devicePixelRatio || 1,
    W = cv.clientWidth || 600,
    H = cv.clientHeight || 300;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  const g = cv.getContext('2d');
  if (!g) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#6b6478';
  g.font = `14px ${getComputedStyle(document.body).fontFamily}`;
  g.textAlign = 'center';
  g.fillText(note, W / 2, H / 2);
}

// the panel Sensitivity and complementary sensitivity: |S|, |T|, their bounds 1/|W_S|, 1/|W_T|, and |S| of the
// varied plants whose loop is stable (S of an unstable loop has no meaning as a gain)
function drawSens(r: Result, xl: string, yl: string) {
  const g = r.gain,
    s = dB(g.S),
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
      ...r.variants.flatMap((v, i) =>
        v.stable
          ? [
              {
                x: r.w,
                y: dB(v.S),
                color: VARY_COLORS[i % VARY_COLORS.length],
                label: `|S| ×${v.factor}`,
                width: 1.2,
              },
            ]
          : [],
      ),
    ],
  });
}
// the panel Bode diagram of the open loop: |G|, |K|, |L| and the bounds of the loop from the weights (where they
// apply); below, the phase of L with the line −180° and the gain crossover
function drawLoop(r: Result, xl: string, yl: string) {
  const g = r.gain,
    gg = dB(g.G),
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
      // the bounds of the loop from the weights (where they apply)
      { x: r.w, y: dB(r.bounds.low), color: COLORS.S, label: T('bound |W_S| + 1'), dash: [6, 4], width: 1.4 },
      { x: r.w, y: dB(r.bounds.high), color: COLORS.T, label: T('bound 1/(|W_T| + 1)'), dash: [6, 4], width: 1.4 },
    ],
  });
  const m = r.margins;
  if (!m) clearPlot($<HTMLCanvasElement>('phasePlot'), T('For a single loop only (one input and one output)'));
  else
    drawPlot($<HTMLCanvasElement>('phasePlot'), {
      xlog: true,
      xlabel: xl,
      ylabel: T('Phase (deg)'),
      series: [
        { x: r.w, y: r.phaseL, color: COLORS.L, label: '∠L' },
        { x: r.w, y: r.w.map(() => -180), color: '#b9b0c9', label: '−180°', width: 1 },
        ...(Number.isFinite(m.wgc)
          ? [{ x: [m.wgc], y: [phaseAt(r, m.wgc)], color: COLORS.T, label: T('gain crossover'), dots: true }]
          : []),
      ],
    });
}
// the outputs of the step response from r₁ (several for a multivariable plant), in the colours of the step panel
const outputs = (ys: number[][], tt: number[], suffix = '') =>
  ys.map((y, i) => ({
    x: tt,
    y,
    color: i ? VARY_COLORS[(i + 3) % VARY_COLORS.length] : COLORS.y,
    label: `${ys.length > 1 ? `y${i + 1}` : 'y'}${suffix}`,
  }));
// the panel Step response: y (every output), r, the varied plants and the plant with gain errors (dashed); the range
// of the stable responses (an unstable one is cut at three times it)
function drawStep(r: Result) {
  const cv = $<HTMLCanvasElement>('stepPlot'),
    tt = r.step?.t ?? r.stepTimes,
    vs = r.variants.map((v, i) => ({
      x: tt,
      y: v.y,
      color: VARY_COLORS[i % VARY_COLORS.length],
      label: `y ×${v.factor}`,
      width: 1.4,
    }));
  if (r.step || vs.length || r.gerr) {
    const ok = [
        ...(r.step ? r.step.ys : []),
        ...r.variants.filter(v => v.stable).map(v => v.y),
        ...(r.gerr?.stable ? r.gerr.ys : []),
      ].flat(),
      lo = Math.min(0, ...ok),
      hi = Math.max(1, ...ok),
      span = hi - lo;
    drawPlot(cv, {
      xlabel: T('Time t (s)'),
      ylabel: T('Output y'),
      ylim: [
        lo - 0.1 * span,
        hi + 0.1 * span + (r.variants.some(v => !v.stable) || r.gerr?.stable === false ? span : 0),
      ],
      series: [
        ...(r.step ? outputs(r.step.ys, tt) : []),
        { x: tt, y: tt.map(() => 1), color: COLORS.r, label: 'r', dash: [6, 4], width: 1.2 },
        ...vs,
        ...(r.gerr
          ? outputs(r.gerr.ys, tt, ` ${T('(gain errors)')}`).map(o => ({ ...o, dash: [5, 3], width: 1.4 }))
          : []),
      ],
    });
  } else {
    const c = cv.getContext('2d');
    c?.clearRect(0, 0, cv.width, cv.height);
  }
}

/** The most closed-loop poles listed in the results */
const MAX_POLES_SHOWN = 8;
/** A complex number as the panels write it (a ± bj) */
export const complexText = (z: { re: number; im: number }): string =>
  Math.abs(z.im) < 1e-9 * Math.max(1, Math.abs(z.re))
    ? num(z.re)
    : `${num(z.re)} ${z.im < 0 ? '−' : '+'} ${num(Math.abs(z.im))}j`;

/** The table of results */
function showResults(r: Result) {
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
  const m = r.margins,
    at = (w: number) => (Number.isFinite(w) ? ` (ω = ${num(w)})` : '');
  if (m) {
    row(T('Gain margin'), Number.isFinite(m.gmDb) ? `${num(m.gmDb)} dB${at(m.wpc)}` : '∞');
    row(T('Phase margin'), Number.isFinite(m.pm) ? `${num(m.pm)}°${at(m.wgc)}` : '∞');
    row(T('Vector margin 1/‖S‖∞'), `${num(m.vm)}${at(m.wvm)}`);
  } else row(T('Vector margin 1/‖S‖∞'), num(1 / r.norms.S));
  row(T('Order of the controller'), String(r.K.n));
  if (r.step) row(T('Peak of |u| in the step response'), num(r.step.uPeak));
  const worst = r.poles.length ? Math.max(...r.poles.map(z => z.re)) : -Infinity;
  if (r.poles.length) {
    row(T('Largest real part of the closed-loop poles'), num(worst));
    if (r.poles.length <= MAX_POLES_SHOWN) row(T('Closed-loop poles'), r.poles.map(complexText).join(', '), 'poles');
  }
  if (r.gerr) {
    row(
      T('Closed loop with the gain errors'),
      r.gerr.stable ? T('stable') : T('unstable'),
      r.gerr.stable ? 'ok' : 'err',
    );
    row(T('Largest real part of its poles'), num(r.gerr.maxRe));
  }
  items.push(table);
  if (r.variants.length) {
    const vt = el('table', 'variants'),
      head = el('tr');
    // T: Factor
    // T: Closed loop
    // T: Largest real part of the poles
    for (const h of ['Factor', 'Closed loop', 'Largest real part of the poles']) head.append(el('th', '', T(h)));
    vt.append(head);
    for (const v of r.variants) {
      const tr = el('tr');
      tr.append(
        el('td', 'v', `×${v.factor} (${num(v.value)})`),
        el('td', 'v ' + (v.stable ? 'ok' : 'err'), v.stable ? T('stable') : T('unstable')),
        el('td', 'v', num(v.maxRe)),
      );
      vt.append(tr);
    }
    items.push(el('h4', '', T('The plant with the parameter varied')), vt);
  }
  box.replaceChildren(...items);
}

/** The panel Norms and singular values: the singular values of the chosen system over frequency (dB), its H∞ norm
 *  at its frequency and the frequency of the SVD; the table of the norms, the SVD and the gain in a direction */
function drawNorms(r: Result) {
  const n = r.norm,
    dbs = n.sv.map(v => v.map(x => 20 * Math.log10(x))),
    hinfDb = 20 * Math.log10(n.hinf),
    all = dbs.flat().filter(Number.isFinite),
    hi = Math.min(120, Math.ceil(Math.max(...all, Number.isFinite(hinfDb) ? hinfDb : -Infinity) / 10) * 10 + 10),
    lo = Math.max(hi - 140, Math.floor(Math.min(...all) / 10) * 10);
  drawPlot($<HTMLCanvasElement>('normPlot'), {
    xlog: true,
    xlabel: T('Frequency ω (rad/s)'),
    ylabel: T('Singular values (dB)'),
    ylim: [lo, hi],
    series: [
      ...dbs.map((y, i) => ({
        x: r.w,
        y,
        color: i ? VARY_COLORS[i % VARY_COLORS.length] : COLORS.L,
        label: dbs.length > 1 ? `σ${'₁₂₃₄₅₆₇₈₉'[i] ?? i + 1}` : '|·|',
      })),
      ...(Number.isFinite(hinfDb)
        ? [
            { x: r.w, y: r.w.map(() => hinfDb), color: COLORS.T, label: '‖·‖∞', dash: [6, 4], width: 1.2 },
            { x: [n.hinfFreq], y: [hinfDb], color: COLORS.T, label: '', dots: true },
          ]
        : []),
      { x: n.svd.s.map(() => n.w0), y: n.svd.s.map(x => 20 * Math.log10(x)), color: COLORS.S, label: 'ω₀', dots: true },
    ],
  });
  normTable(n);
  $('normThetaRow').hidden = n.m !== 2;
}
// a complex vector as the table writes it: real values, or magnitudes and angles
const vecText = (v: CVec) =>
  '[' +
  v.re
    .map((re, i) => {
      const im = v.im[i],
        mag = Math.hypot(re, im);
      return Math.abs(im) < 1e-9 * Math.max(1e-300, mag)
        ? num(re, 3)
        : `${num(mag, 3)}∠${num((Math.atan2(im, re) * 180) / Math.PI, 3)}°`;
    })
    .join(', ') +
  ']';
// the relative gain array at ω₀: real values when the imaginary parts are negligible, else magnitudes and angles
function rgaText(g: { re: number[][]; im: number[][] }): string {
  const real = g.im.flat().every((x, k) => Math.abs(x) <= 1e-6 * Math.max(1, Math.abs(g.re.flat()[k])));
  return (
    '[' +
    g.re
      .map((r, i) =>
        r
          .map((x, j) =>
            real
              ? num(x, 4)
              : `${num(Math.hypot(x, g.im[i][j]), 3)}∠${num((Math.atan2(g.im[i][j], x) * 180) / Math.PI, 3)}°`,
          )
          .join(', '),
      )
      .join('; ') +
    ']'
  );
}
// the table of the panel Norms and singular values: the norms, the SVD at ω₀, the RGA and the gain in a direction
function normTable(n: Result['norm']) {
  const box = $('normInfo'),
    table = el('table'),
    row = (k: string, v: string) => {
      const tr = el('tr');
      tr.append(el('td', '', k), el('td', 'v', v));
      table.append(tr);
    };
  row(T('Inputs × outputs'), `${n.m} × ${n.p}`);
  row(
    '‖·‖∞',
    Number.isFinite(n.hinf) ? `${num(n.hinf)} (${num(20 * Math.log10(n.hinf))} dB, ω = ${num(n.hinfFreq)})` : '∞',
  );
  // T: Largest σ₁ on the grid of the plot
  row(T('Largest σ₁ on the grid of the plot'), num(Math.max(...n.sv[0].filter(Number.isFinite)), 6));
  row('‖·‖₂', num(n.h2));
  n.svd.s.forEach((sv, i) => {
    const k = '₁₂₃₄₅₆₇₈₉'[i] ?? String(i + 1);
    row(`σ${k}(ω₀)`, num(sv));
    if (n.svd.s.length > 1 || n.m > 1) {
      row(`v${k}`, vecText(n.svd.V[i]));
      row(`u${k}`, vecText(n.svd.U[i]));
    }
  });
  if (n.svd.s.length > 1) row(T('Condition number σ₁/σ₂'), num(n.svd.s[0] / n.svd.s[n.svd.s.length - 1]));
  if (n.rga) row(T('Relative gain array Λ(ω₀)'), rgaText(n.rga));
  if (n.dirGain !== null) row(T('Gain in the direction θ'), num(n.dirGain));
  box.replaceChildren(table);
}

/** The panel Set of plants and weight: the gains of the plants of the set over the nominal one, and their errors
 *  with the largest error and the weight */
function drawUncertainty(r: Result) {
  const u = r.unc,
    gcv = $<HTMLCanvasElement>('uncGainPlot'),
    ecv = $<HTMLCanvasElement>('uncErrPlot'),
    info = $('uncInfo');
  if (!u) {
    const note =
      r.G.m === 1 && r.G.p === 1
        ? T('Tick Make a set of plants in the card Uncertainty')
        : T('For a single loop only (one input and one output)');
    clearPlot(gcv, note);
    clearPlot(ecv, '');
    info.replaceChildren();
    return;
  }
  const dB = (v: number[]) => v.map(x => 20 * Math.log10(x)),
    // at most 60 curves of the set are drawn
    step = Math.max(1, Math.ceil(u.gains.length / 60)),
    pick = <X>(a: X[]) => a.filter((_, i) => i % step === 0),
    thin = { color: '#b9b0c9', label: '', width: 1 };
  const gs = pick(u.gains).map(dB);
  drawPlot(gcv, {
    xlog: true,
    xlabel: T('Frequency ω (rad/s)'),
    ylabel: T('Gain (dB)'),
    ylim: dbRange(...gs, dB(u.nominal)),
    series: [
      ...gs.map(y => ({ x: r.w, y, ...thin })),
      { x: r.w, y: dB(u.nominal), color: COLORS.L, label: T('nominal |G|') },
    ],
  });
  const es = pick(u.errors).map(dB),
    env = dB(u.envelope),
    wt = dB(u.weight),
    add = S.unc.mode === 'add';
  drawPlot(ecv, {
    xlog: true,
    xlabel: T('Frequency ω (rad/s)'),
    ylabel: add ? T('Additive error (dB)') : T('Relative error (dB)'),
    ylim: dbRange(env, wt),
    series: [
      ...es.map(y => ({ x: r.w, y, ...thin })),
      { x: r.w, y: env, color: COLORS.T, label: add ? T('largest |G_k − G|') : T('largest |G_k − G|/|G|') },
      { x: r.w, y: wt, color: COLORS.S, label: add ? '|W_I G|' : '|W_I|', dash: [6, 4] },
    ],
  });
  const table = el('table'),
    row = (k: string, v: string, cls = '') => {
      const tr = el('tr');
      tr.append(el('td', '', k), el('td', 'v ' + cls, v));
      table.append(tr);
    };
  row(T('Plants in the set'), String(u.count));
  row(T('The weight covers the set'), u.covers ? T('yes') : T('no'), u.covers ? 'ok' : 'err');
  row(T('Largest ratio of the error to the weight'), num(u.ratio));
  row('W_I(s)', `(${num(S.unc.wI.tau)} s + ${num(S.unc.wI.r0)}) / (${num(S.unc.wI.tau / S.unc.wI.rinf)} s + 1)`);
  info.replaceChildren(table);
}

addView('sens', r => drawSens(r, T('Frequency ω (rad/s)'), T('Gain (dB)')));
addView('loop', r => drawLoop(r, T('Frequency ω (rad/s)'), T('Gain (dB)')));
addView('nyquist', drawNyquist);
addView('step', drawStep);
addView('norms', drawNorms);
addView('unc', drawUncertainty);
addView('results', showResults);
