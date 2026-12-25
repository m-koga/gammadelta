// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel Norms and singular values =================
   The singular values of a chosen system over frequency, its H∞ and H2 norms, the singular value decomposition at a
   chosen frequency, the relative gain array and the gain in a direction; its inputs (the system, the frequency ω₀ and
   the direction θ). */
import { T } from './020-i18n.ts';
import type { CVec } from './032-svd.ts';
import { NORM_SYSTEMS, type NormSys } from './059-kinds.ts';
import { S } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { $, el } from './400-dom.ts';
import { addView } from './408-panel-views.ts';
import { drawPlot } from './410-plot.ts';
import { options } from './420-settings.ts';
import { numberInput, onChange } from './422-settings-events.ts';
import { COLORS, num, VARY_COLORS } from './430-views.ts';

// T: Plant G
// T: Loop L = GK
// T: Sensitivity S
// T: Complementary sensitivity T
// T: KS (r to u)
// T: Input sensitivity S_I = (I + KG)⁻¹
// T: Input complementary sensitivity T_I = KG(I + KG)⁻¹
const NORM_NAMES: Record<NormSys, string> = {
  G: 'Plant G',
  L: 'Loop L = GK',
  S: 'Sensitivity S',
  T: 'Complementary sensitivity T',
  KS: 'KS (r to u)',
  SI: 'Input sensitivity S_I = (I + KG)⁻¹',
  TI: 'Input complementary sensitivity T_I = KG(I + KG)⁻¹',
};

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

addView('norms', {
  draw: drawNorms,
  build: () => {
    options(
      'normSys',
      NORM_SYSTEMS.map(k => [k, T(NORM_NAMES[k])]),
      S.norm.sys,
    );
    $<HTMLInputElement>('normW0').value = String(S.norm.w0);
    $<HTMLInputElement>('normTheta').value = String(S.norm.theta);
  },
  init: () => {
    onChange<HTMLSelectElement>('normSys', s => {
      if (NORM_SYSTEMS.includes(s.value as NormSys)) S.norm.sys = s.value as NormSys;
    });
    numberInput('normW0', 1e-6, 1e7, v => (S.norm.w0 = v));
    numberInput('normTheta', -360, 360, v => (S.norm.theta = v));
  },
});
