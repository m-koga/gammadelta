// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panels of the state-space models =================
   The state-space model of the plant G (ẋ = A x + B u, y = C x + D u) and the one of the generalized plant P of the
   settings (093-genplant.ts, the same as the block diagram in its mode Generalized plant), each as one partitioned
   matrix [A B; C D] whose rows and columns are labelled by the states, inputs and outputs they belong to, with the
   names and sizes of the blocks under it. */
import { T } from './020-i18n.ts';
import type { SS } from './034-ss.ts';
import { blocks } from './034-ss.ts';
import { S } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { genPlantOf, type Part } from './093-genplant.ts';
import { $, el } from './400-dom.ts';
import { num } from './430-views.ts';

// a name with x_G written as x with the subscript G
const named = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/_([A-Za-zΔ0-9]+)/g, '<sub>$1</sub>');

/** The matrix [A B; C D] of sys as a table: its rows the parts of ẋ and of the outputs, its columns the parts of x and
 *  of the inputs; a thick line between A and B and between the rows of the states and of the outputs, a thin one
 *  between the parts */
export function ssTable(sys: SS, states: Part[], inputs: Part[], outputs: Part[]): HTMLTableElement {
  const big = Math.max(1e-300, ...[...sys.A, ...sys.B, ...sys.C, ...sys.D].flat().map(Math.abs)),
    cell = (x: number) => num(Math.abs(x) < 1e-12 * big ? 0 : x),
    t = el('table', 'ssm'),
    head = el('tr');
  head.append(el('th', ''), el('th', ''));
  const cols = [...states.map(s => ({ ...s, state: true })), ...inputs.map(s => ({ ...s, state: false }))];
  cols.forEach((c, k) => {
    if (!c.size) return;
    const th = el('th', 'ch' + (k === states.length ? ' split' : k ? ' part' : ''));
    th.colSpan = c.size;
    th.innerHTML = named(c.name);
    head.append(th);
  });
  t.append(head);
  const rowParts = [
    ...states.map(s => ({ ...s, name: 'd/dt ' + s.name, M: sys.A, N: sys.B })),
    ...outputs.map(s => ({ ...s, M: sys.C, N: sys.D })),
  ];
  let r0 = 0,
    rs = 0;
  rowParts.forEach((part, k) => {
    if (!part.size) return;
    const local = k < states.length ? rs : r0;
    for (let i = 0; i < part.size; i++) {
      const tr = el('tr', i === 0 ? (k === states.length ? 'split' : k ? 'part' : '') : '');
      if (i === 0) {
        const th = el('th', 'rh');
        th.rowSpan = part.size;
        th.innerHTML = named(part.name);
        tr.append(th);
      }
      tr.append(el('th', 'idx', String(i + 1)));
      const row = [...part.M[local + i], ...part.N[local + i]];
      let c = 0;
      cols.forEach((col, kc) => {
        for (let j = 0; j < col.size; j++, c++)
          tr.append(el('td', j === 0 ? (kc === states.length ? 'split' : kc ? 'part' : '') : '', cell(row[c])));
      });
      t.append(tr);
    }
    if (k < states.length) rs += part.size;
    else r0 += part.size;
  });
  return t;
}

// a line of text under a table
const line = (html: string) => {
  const p = el('p', 'note');
  p.innerHTML = html;
  return p;
};
const size = (r: number, c: number) => `${r}×${c}`;

/** The panel State-space model of the plant */
export function drawSsPlant(r: Result) {
  const box = $('ssPlantBox'),
    G = r.G;
  box.replaceChildren(
    line(named('ẋ = A x + B u,  y = C x + D u')),
    ssTable(G, [{ name: 'x', size: G.n }], [{ name: 'u', size: G.m }], [{ name: 'y', size: G.p }]),
    line(
      `${T('States')} n = ${G.n}, ${T('inputs')} m = ${G.m}, ${T('outputs')} p = ${G.p}: ` +
        named(`A ${size(G.n, G.n)}, B ${size(G.n, G.m)}, C ${size(G.p, G.n)}, D ${size(G.p, G.m)}`),
    ),
    ...(S.unc.on ? [line(T('The nominal plant of the set of plants.'))] : []),
  );
}

/** The panel State-space model of the generalized plant */
export function drawSsGen(r: Result) {
  const box = $('ssGenBox'),
    g = genPlantOf(S, r);
  if (!g) {
    box.replaceChildren(line(T('No generalized plant: the loop-shaping weight W₁ could not be made.')));
    return;
  }
  const b = blocks(g.P),
    dims =
      `A ${size(b.n, b.n)}, B_1 ${size(b.n, b.nw)}, B_2 ${size(b.n, b.nu)}, C_1 ${size(b.nz, b.n)}, ` +
      `C_2 ${size(b.ny, b.n)}, D_11 ${size(b.nz, b.nw)}, D_12 ${size(b.nz, b.nu)}, D_21 ${size(b.ny, b.nw)}, ` +
      `D_22 ${size(b.ny, b.nu)}`;
  box.replaceChildren(
    line(
      named(
        g.ncf
          ? T('H∞ loop shaping: the robust stabilization of the normalized coprime factors of G_s = G W₁.')
          : T('Mixed sensitivity with the weights of the settings.') +
              (g.inputs.length > 2 ? ' ' + T('With the uncertainty of the set of plants (w_Δ, z_Δ).') : ''),
      ),
    ),
    line(named('ẋ = A x + B_1 w + B_2 u,  z = C_1 x + D_11 w + D_12 u,  y = C_2 x + D_21 w + D_22 u')),
    ssTable(g.P.sys, g.states, g.inputs, g.outputs),
    line(named(`n = ${b.n}, n_w = ${b.nw}, n_u = ${b.nu}, n_z = ${b.nz}, n_y = ${b.ny}: `) + named(dims)),
  );
}
