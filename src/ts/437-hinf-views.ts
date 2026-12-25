// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel H∞ design =================
   The bisection on γ (the levels tested, with whether a controller exists and why not), the test at the γ of the
   controller (X∞, Y∞, ρ(X∞Y∞) against γ²) and the order and poles of the controller. */
import { T } from './020-i18n.ts';
import type { Result } from './090-analysis.ts';
import { $, el } from './400-dom.ts';
import { drawPlot } from './410-plot.ts';
import { clearPlot, complexText, num } from './430-views.ts';
import { addView } from './408-panel-views.ts';

// T: no stabilizing solution X∞
// T: no stabilizing solution Y∞
// T: X∞ is not positive semidefinite
// T: Y∞ is not positive semidefinite
// T: ρ(X∞Y∞) ≥ γ²
const REASONS: Record<string, string> = {
  X: 'no stabilizing solution X∞',
  Y: 'no stabilizing solution Y∞',
  Xpsd: 'X∞ is not positive semidefinite',
  Ypsd: 'Y∞ is not positive semidefinite',
  coupling: 'ρ(X∞Y∞) ≥ γ²',
};
/** The reason of a failed level, as the panel writes it */
const reasonText = (r?: string): string => (r && REASONS[r] ? T(REASONS[r]) : '');

/** The panel H∞ design */
function drawHinf(r: Result) {
  const h = r.hinf,
    cv = $<HTMLCanvasElement>('hinfPlot'),
    box = $('hinfInfo');
  if (!h) {
    clearPlot(cv, T('Choose the H∞ mixed-sensitivity controller'));
    box.replaceChildren();
    return;
  }
  const ok = h.levels.map((l, i) => ({ i: i + 1, ...l })).filter(l => l.ok),
    bad = h.levels.map((l, i) => ({ i: i + 1, ...l })).filter(l => !l.ok);
  drawPlot(cv, {
    xlabel: T('Step of the bisection'),
    ylabel: 'γ',
    series: [
      { x: h.levels.map((_, i) => i + 1), y: h.levels.map(l => l.gamma), color: '#b9b0c9', label: '', width: 1 },
      { x: ok.map(l => l.i), y: ok.map(l => l.gamma), color: '#2e9d6a', label: T('a controller exists'), dots: true },
      { x: bad.map(l => l.i), y: bad.map(l => l.gamma), color: '#d9452b', label: T('no controller'), dots: true },
      { x: [1, h.levels.length], y: [h.gammaOpt, h.gammaOpt], color: '#2a6fdb', label: 'γ_opt', dash: [6, 4] },
    ],
  });
  const t = el('table'),
    row = (k: string, v: string, cls = '') => {
      const tr = el('tr');
      tr.append(el('td', '', k), el('td', 'v ' + cls, v));
      t.append(tr);
    };
  row('γ_opt', num(h.gammaOpt));
  row(T('γ of the controller'), `${num(h.gamma)} (γ/γ_opt = ${num(h.gamma / h.gammaOpt)})`);
  row(
    T('A controller exists at γ'),
    h.at.ok ? T('yes') : `${T('no')}: ${reasonText(h.at.reason)}`,
    h.at.ok ? 'ok' : 'err',
  );
  row(T('Least eigenvalue of X∞'), Number.isFinite(h.at.xmin) ? num(h.at.xmin) : '—');
  row(T('Least eigenvalue of Y∞'), Number.isFinite(h.at.ymin) ? num(h.at.ymin) : '—');
  row('ρ(X∞Y∞)', Number.isFinite(h.at.rho) ? num(h.at.rho) : '—');
  row('γ²', num(h.at.g2));
  if (h.at.ok) {
    row('‖F_l(P, K)‖∞', num(h.achieved));
    row(T('Order of the controller'), String(h.order));
    if (h.kpoles.length <= 10) row(T('Poles of the controller'), h.kpoles.map(complexText).join(', '), 'poles');
  }
  const lt = el('table', 'variants'),
    head = el('tr');
  // T: Step
  // T: Result
  for (const k of ['Step', 'γ', 'Result']) head.append(el('th', '', T(k)));
  lt.append(head);
  h.levels.forEach((l, i) => {
    const tr = el('tr');
    tr.append(
      el('td', 'v', String(i + 1)),
      el('td', 'v', num(l.gamma, 6)),
      el('td', 'v ' + (l.ok ? 'ok' : 'err'), l.ok ? T('a controller exists') : reasonText(l.reason)),
    );
    lt.append(tr);
  });
  const det = el('details'),
    sum = el('summary', '', T('Levels tested by the bisection ({n})', { n: h.levels.length }));
  det.append(sum, lt);
  box.replaceChildren(t, det);
}

addView('hinf', { draw: drawHinf });
