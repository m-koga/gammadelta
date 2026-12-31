// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panels Structure of the uncertainty and Parameter plane =================
   Structure of the uncertainty: the blocks of Δ of the uncertain parameters (card Uncertain parameters), the sizes of
   the loop M–Δ, and the check of the LFT at the vertices of the box. Parameter plane: the stability of the loop on a
   grid of two parameters (the others nominal), with the box of the ranges, the box scaled by the margin k_m of the
   real parameters (the largest box with every loop stable) and by 1/‖M‖∞ (what the small-gain theorem with one full
   block guarantees). */
import { T } from './020-i18n.ts';
import { plantParams } from './051-entered-plant.ts';
import { S, type State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { boxBounds, lftCheck, paramPlane, type UStructure, ustructure } from './099-structured.ts';
import { $, el } from './400-dom.ts';
import { table, yesNo } from './402-tables.ts';
import { texSpan } from './407-tex.ts';
import { addView } from './408-panel-views.ts';
import { drawPlot } from './410-plot.ts';
import { clearPlot, num } from './412-view-kit.ts';
import { onChange } from './422-settings-events.ts';
import { options } from './420-settings.ts';

// T: Set some parameters uncertain in the card Uncertain parameters
// T: For the two-inertia systems, the mass-spring-damper and the first-order lag only
/** The loop M–Δ of the state, or the note that says why there is none */
export function structureOrNote(r: Result, st: State): UStructure | string {
  if (r.G.m !== 1 || r.G.p !== 1 || r.error) return T('For a single loop only (one input and one output)');
  const us = ustructure(st, r.K);
  if ('why' in us)
    return us.why === 'plant'
      ? T('For the two-inertia systems, the mass-spring-damper and the first-order lag only')
      : T('Set some parameters uncertain in the card Uncertain parameters');
  return us;
}
/** The name of a parameter of the plant with its symbol */
export function paramLabel(st: State, key: string): string {
  if (key === 'WI') return 'W_I Δ_I';
  const p = plantParams(st.plant).find(q => q.key === key);
  return p ? `${T(p.name)} ${p.sym}` : key;
}

// T: real scalar
// T: full complex
// T: Dynamics left out at the input W_I Δ_I
// T: Block of Δ
// T: Kind
// T: Repeated
// T: Range
// T: Inputs w and outputs z of Δ
// T: Largest error of F_u(P, Δ) at the vertices of the box
/** The panel Structure of the uncertainty */
function drawUlft(r: Result, st: State) {
  const box = $('ulftInfo');
  if (!st.panels.includes('ulft')) return;
  const us = structureOrNote(r, st);
  if (typeof us === 'string') {
    box.replaceChildren(el('p', 'note', us));
    return;
  }
  const t = el('table', 'variants'),
    head = el('tr');
  for (const h of [T('Block of Δ'), T('Kind'), T('Repeated'), T('Range')]) head.append(el('th', '', h));
  t.append(head);
  for (const b of us.blocks) {
    const tr = el('tr');
    if (b.kind !== 'real') {
      tr.append(
        el('td', '', T('Dynamics left out at the input W_I Δ_I')),
        el('td', 'v', T('full complex')),
        el('td', 'v', `${b.rows} × ${b.cols}`),
        el('td', 'v', '‖Δ_I‖∞ ≤ 1'),
      );
      t.append(tr);
      continue;
    }
    const lo = b.nominal! - b.weight!,
      hi = b.nominal! + b.weight!;
    tr.append(
      el('td', '', paramLabel(st, b.name)),
      el('td', 'v', T('real scalar')),
      el('td', 'v', `${b.rows}`),
      el('td', 'v', `${num(b.nominal!)} ± ${num(b.weight!)} (${num(lo)} – ${num(hi)})`),
    );
    t.append(tr);
  }
  const q = us.blocks.reduce((s, b) => s + b.rows, 0),
    delta = el('p', 'note formula display'),
    sym = (k: string) => plantParams(st.plant).find(p => p.key === k)?.sym ?? k,
    tex = (k: string) => sym(k).replace(/_(\w+)/, '_{$1}');
  delta.innerHTML = texSpan(
    `\\Delta = \\operatorname{diag}(${us.blocks.map(b => (b.kind !== 'real' ? '\\Delta_I' : `\\delta_{${tex(b.name)}}${b.rows > 1 ? `I_{${b.rows}}` : ''}`)).join(', ')})`,
    `Δ = diag(${us.blocks.map(b => (b.kind !== 'real' ? 'Δ_I' : `δ_${sym(b.name)}`)).join(', ')})`,
  );
  const err = lftCheck(st, us, [0.1, 1, 10, 100]);
  box.replaceChildren(
    delta,
    t,
    table([
      [T('Inputs w and outputs z of Δ'), `${q} / ${q}`],
      [T('States of M(s)'), `${us.M.n}`],
      [T('Closed loop of the nominal plant'), us.stable ? T('stable') : T('unstable'), us.stable ? 'ok' : 'err'],
      [T('Largest error of F_u(P, Δ) at the vertices of the box'), num(err), err < 1e-6 ? 'ok' : 'err'],
    ]),
  );
}

// the last parameter plane: its inputs and its result
let plane: { key: string; us: UStructure; grid: ReturnType<typeof paramPlane>; km: number; sg: number } | null = null;

// T: Parameter on the x axis
// T: Parameter on the y axis
// T: stable
// T: unstable
// T: box of the ranges
// T: largest box with every loop stable (k_m)
// T: guaranteed by the small-gain theorem (1/‖M‖∞)
// T: Two uncertain parameters are needed
/** The panel Parameter plane */
function drawUplane(r: Result, st: State) {
  const cv = $<HTMLCanvasElement>('uplanePlot'),
    info = $('uplaneInfo');
  if (!st.panels.includes('uplane')) return;
  buildUplane();
  const us = structureOrNote(r, st);
  if (typeof us === 'string' || us.blocks.length < 2) {
    clearPlot(cv, typeof us === 'string' ? us : T('Two uncertain parameters are needed'));
    info.replaceChildren();
    return;
  }
  const uncertain = us.blocks.map(b => b.name),
    names = plantParams(st.plant)
      .map(p => p.key)
      .filter(k => uncertain.includes(k)),
    x = names.includes(st.upar.x) ? st.upar.x : names[0],
    y = names.includes(st.upar.y) && st.upar.y !== x ? st.upar.y : names.find(n => n !== x)!,
    key = JSON.stringify([st.plant, st.p[st.plant], st.upar.pct[st.plant], r.K, x, y]);
  if (plane?.key !== key) plane = { key, us, grid: paramPlane(us, x, y, 61, 2), ...boxBounds(us) };
  drawPlane(cv, st, plane, x, y);
  info.replaceChildren(
    table([
      [T('Closed loop of the nominal plant'), us.stable ? T('stable') : T('unstable'), us.stable ? 'ok' : 'err'],
      [T('Stability margin k_m of the real parameters'), Number.isFinite(plane.km) ? num(plane.km) : '∞'],
      [T('Small-gain bound 1/‖M‖∞ (one full block)'), num(plane.sg)],
      [T('Every plant of the box has a stable loop'), ...yesNo(plane.km > 1)],
    ]),
    el('p', 'note', T('The other parameters are at their nominal values; the plane spans twice the ranges.')),
  );
}
// the plane of the parameters x and y: the stable and unstable points of the grid, the box of the ranges and the boxes
// of k_m and of the small-gain theorem
function drawPlane(cv: HTMLCanvasElement, st: State, pl: NonNullable<typeof plane>, x: string, y: string) {
  const bx = pl.us.blocks.find(b => b.name === x)!,
    by = pl.us.blocks.find(b => b.name === y)!,
    px = (d: number) => bx.nominal! + bx.weight! * d,
    py = (d: number) => by.nominal! + by.weight! * d,
    pts = (want: boolean) => {
      const xs: number[] = [],
        ys: number[] = [];
      pl.grid.vals.forEach((dx, i) =>
        pl.grid.vals.forEach((dy, j) => {
          if (pl.grid.stable[i][j] === want) {
            xs.push(px(dx));
            ys.push(py(dy));
          }
        }),
      );
      return { x: xs, y: ys };
    },
    rect = (s: number, color: string, label: string, dash?: number[]) => ({
      x: [px(-s), px(s), px(s), px(-s), px(-s)],
      y: [py(-s), py(-s), py(s), py(s), py(-s)],
      color,
      label,
      width: 2,
      dash,
    }),
    lim = (f: (d: number) => number): [number, number] => [Math.min(f(-2), f(2)), Math.max(f(-2), f(2))];
  drawPlot(cv, {
    xlabel: paramLabel(st, x),
    ylabel: paramLabel(st, y),
    xlim: lim(px),
    ylim: lim(py),
    series: [
      { ...pts(true), color: '#b9dcc6', label: T('stable'), dots: true },
      { ...pts(false), color: '#e8a397', label: T('unstable'), dots: true },
      rect(1, '#1f1a2b', T('box of the ranges')),
      ...(pl.km > 0 && pl.km < 2
        ? [rect(pl.km, '#2a6fdb', T('largest box with every loop stable (k_m)'), [6, 4])]
        : []),
      ...(pl.sg > 0 && pl.sg < 2
        ? [rect(pl.sg, '#d9452b', T('guaranteed by the small-gain theorem (1/‖M‖∞)'), [2, 3])]
        : []),
      { x: [px(0)], y: [py(0)], color: '#1f1a2b', label: '', dots: true },
    ],
  });
}
/** The selects of the parameters of the plane, from the uncertain parameters of the plant */
function buildUplane() {
  const pct = S.upar.pct[S.plant] ?? {},
    keys = plantParams(S.plant)
      .map(p => p.key)
      .filter(k => (pct[k] ?? 0) > 0),
    items = keys.map((k): [string, string] => [k, paramLabel(S, k)]);
  options('uplaneX', items, keys.includes(S.upar.x) ? S.upar.x : (keys[0] ?? ''));
  options(
    'uplaneY',
    items,
    keys.includes(S.upar.y) ? S.upar.y : (keys.find(k => k !== $<HTMLSelectElement>('uplaneX').value) ?? ''),
  );
}
function initUplane() {
  onChange<HTMLSelectElement>('uplaneX', s => (S.upar.x = s.value));
  onChange<HTMLSelectElement>('uplaneY', s => (S.upar.y = s.value));
}

addView('ulft', { draw: drawUlft });
addView('uplane', { draw: drawUplane, build: buildUplane, init: initUplane });
