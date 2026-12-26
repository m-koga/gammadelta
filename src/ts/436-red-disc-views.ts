// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panels Model reduction and Digital control =================
   Model reduction: the Hankel singular values of the controller (or of K∞ for H∞ loop shaping), the order kept, the
   bound 2 Σ_{i>r} σᵢ and the actual error ‖K − K_r‖∞ against the error that keeps the loop stable for sure.
   Digital control: the sampled loop of the controller (the reduced one when an order is set), its step response at
   the samples against the continuous one, its spectral radius and margins, the plants of the set with a stable
   sampled loop, and the update equations of the discrete controller. */
import { T } from './020-i18n.ts';
import { S } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { $, el } from './400-dom.ts';
import { drawPlot } from './410-plot.ts';
import { clearPlot, COLORS, num } from './430-views.ts';
import { addView } from './408-panel-views.ts';
import { numberInput, onChange } from './422-settings-events.ts';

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
// a matrix as text, one row per line
const matText = (name: string, M: number[][]) =>
  `${name} = [` + M.map(r => r.map(x => (+x.toPrecision(6)).toString()).join(', ')).join(';\n      ') + ']';

/** The panel Model reduction */
function drawRed(r: Result) {
  const ch = $<HTMLCanvasElement>('redHsvPlot'),
    red = r.red,
    rows: [string, string, string?][] = [];
  if (red && red.hsv.length) {
    const i = red.hsv.map((_, k) => k + 1),
      kept = red.hsv.map((s, k) => (k < red.order ? s : NaN)),
      cut = red.hsv.map((s, k) => (k >= red.order ? s : NaN));
    drawPlot(ch, {
      xlabel: T('Index i'),
      ylabel: T('Hankel singular value σᵢ (log₁₀)'),
      xlim: [0.5, red.hsv.length + 0.5],
      series: [
        { x: i, y: kept.map(Math.log10), color: COLORS.S, label: T('kept'), dots: true },
        { x: i, y: cut.map(Math.log10), color: COLORS.T, label: T('removed'), dots: true },
      ],
    });
    rows.push(
      [T('Part reduced'), red.part === 'Kinf' ? 'K∞' : 'K'],
      [T('Order: full → kept'), `${red.full} → ${red.order}`],
      [T('Bound of the error 2 Σ σᵢ (removed)'), num(red.bound)],
      [T('Error ‖K − K_r‖∞'), num(red.err)],
      [
        T('Error that keeps the loop stable for sure 1/‖S G_s‖∞'),
        Number.isFinite(red.allowed) ? num(red.allowed) : '—',
        Number.isFinite(red.allowed) ? (red.err < red.allowed ? 'ok' : 'err') : '',
      ],
    );
  } else {
    clearPlot(
      ch,
      red?.error ? T('The controller has unstable poles: it is not reduced') : T('No controller to reduce'),
    );
  }
  const parts: HTMLElement[] = rows.length ? [table(rows)] : [];
  if (S.red.order > 0 && red && red.order === red.full && !red.error)
    parts.push(el('p', 'note', T('The order asked for is not below the order of the controller.')));
  $('redInfo').replaceChildren(...parts);
}

/** The panel Digital control */
function drawDisc(r: Result) {
  const cs = $<HTMLCanvasElement>('discStepPlot'),
    rows: [string, string, string?][] = [],
    d = r.disc,
    red = r.red;
  if (d) {
    const series = [
      ...(r.step ? [{ x: r.stepTimes, y: r.step.y, color: '#8a829a', label: T('continuous'), width: 1.4 }] : []),
      { x: d.t, y: d.y, color: COLORS.L, label: T('sampled'), dots: d.t.length <= 200 },
    ];
    drawPlot(cs, { xlabel: T('Time t (s)'), ylabel: 'y', series });
    rows.push(
      [T('Sampling period Ts'), num(d.Ts)],
      [T('Spectral radius of the sampled loop'), num(d.rho, 5), d.stable ? 'ok' : 'err'],
    );
    if (d.margins)
      rows.push(
        [T('Phase margin (sampled)'), Number.isFinite(d.margins.pm) ? `${num(d.margins.pm, 3)}°` : '∞'],
        [T('Gain margin (sampled)'), Number.isFinite(d.margins.gmDb) ? `${num(d.margins.gmDb, 3)} dB` : '∞'],
        [T('Vector margin (sampled)'), num(d.margins.vm, 3)],
      );
    if (d.setStable !== null)
      rows.push([
        T('Plants of the set with a stable sampled loop'),
        `${d.setStable} / ${d.setCount}`,
        d.setStable === d.setCount ? 'ok' : 'err',
      ]);
  } else clearPlot(cs, T('Set a sampling period Ts to see the sampled loop'));
  const parts: HTMLElement[] = rows.length ? [table(rows)] : [];
  if (d && red && !red.error && red.order < red.full)
    parts.push(
      el('p', 'note', T('The controller reduced to order {n} (Model reduction) is sampled.', { n: red.order })),
    );
  if (d) {
    const K = d.Kd,
      pre = el('pre', 'update-eq');
    pre.textContent =
      `${T('Update equations of the controller (every Ts, e = r − y)')}:\n` +
      `x[k+1] = A x[k] + B e[k]\nu[k]   = C x[k] + D e[k]\n` +
      [matText('A', K.A), matText('B', K.B), matText('C', K.C), matText('D', K.D)].join('\n');
    parts.push(pre);
  }
  $('discInfo').replaceChildren(...parts);
}

addView('red', {
  draw: drawRed,
  build: () => ($<HTMLInputElement>('redOrder').value = String(S.red.order)),
  init: () => numberInput('redOrder', 0, 100, v => (S.red.order = Math.round(v))),
});
addView('disc', {
  draw: drawDisc,
  build: () => {
    $<HTMLInputElement>('discTs').value = String(S.disc.Ts);
    $<HTMLSelectElement>('discMethod').value = S.disc.method;
  },
  init: () => {
    numberInput('discTs', 0, 1e4, v => (S.disc.Ts = v));
    onChange<HTMLSelectElement>('discMethod', s => (S.disc.method = s.value === 'zoh' ? 'zoh' : 'tustin'));
  },
});
