// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panels of the models as transfer functions =================
   The transfer functions of the plant and of the controller, each entry as a ratio of polynomials in its lowest terms
   (091-tf.ts) with its poles and zeros, and those of the sensitivity S and the complementary sensitivity T and of the
   weights of the settings. The panels of the state-space models are in 432-ss-views.ts. */
import { T } from './020-i18n.ts';
import type { Complex } from './030-matrix.ts';
import { type SS } from './034-ss.ts';
import { shapeCompensator, weightS, weightT, weightU } from './050-models.ts';
import { ctrlDef } from './059-kinds.ts';
import { type State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { tfEntries, type TfEntry } from './091-tf.ts';
import { $, el } from './400-dom.ts';
import { noteLine, num, subscripts } from './412-view-kit.ts';
import { fracSpan, texSpan } from './407-tex.ts';
import { addView } from './408-panel-views.ts';
import { weightISS } from './087-uncertainty.ts';

// a formula displayed on a line of its own (TeX, and its HTML until it is typeset)
const display = (tex: string, html: string) => {
  const p = el('p', 'note formula display');
  p.innerHTML = texSpan(tex, html.replace(/_([A-Za-z]+)/g, '<sub>$1</sub>'));
  return [p];
};

// a coefficient and a power of s as a term of a polynomial (its sign apart)
function term(c: number, k: number): string {
  const a = Math.abs(c),
    s = k === 0 ? '' : k === 1 ? 's' : `s<sup>${k}</sup>`;
  return k > 0 && Math.abs(a - 1) < 1e-12 ? s : num(a) + (s ? ' ' + s : '');
}
/** A polynomial (coefficients from the constant upwards) in HTML, the highest power first */
function polyHtml(a: number[]): string {
  const ts = a
    .map((c, k) => ({ c, k }))
    .filter(t => t.c !== 0)
    .reverse();
  if (!ts.length) return '0';
  return ts.map((t, i) => (i === 0 ? (t.c < 0 ? '−' : '') : t.c < 0 ? ' − ' : ' + ') + term(t.c, t.k)).join('');
}
// an entry as a fraction (or its numerator alone when the denominator is 1)
function fraction(e: TfEntry): string {
  if (e.den.length === 1) return `<span class="poly">${polyHtml(e.num.map(x => x / e.den[0]))}</span>`;
  return `<span class="frac"><span>${polyHtml(e.num)}</span><span>${polyHtml(e.den)}</span></span>`;
}
// roots as a list, a complex pair once as a ± bj
function rootsText(r: Complex[]): string {
  if (!r.length) return T('none');
  const out: string[] = [],
    big = Math.max(1, ...r.map(z => Math.hypot(z.re, z.im)));
  for (const z of [...r].sort((a, b) => a.re - b.re || b.im - a.im)) {
    if (Math.abs(z.im) <= 1e-9 * big) out.push(num(z.re));
    else if (z.im > 0) out.push(`${num(z.re)} ± ${num(z.im)}j`);
  }
  // each root kept on one line
  return out.map(x => `<span class="root">${x}</span>`).join(', ');
}
// transfer functions as a table: each with its name (HTML), as a fraction, and with its poles and zeros
function tfTable(rows: { name: string; e: TfEntry }[]): HTMLTableElement {
  const t = el('table', 'tfm');
  for (const { name, e } of rows) {
    const tr = el('tr'),
      th = el('th', ''),
      td = el('td', ''),
      info = el('td', 'pz');
    th.innerHTML = texSpan(`${name.replace(/<sub>(.+?)<\/sub>/g, '_{$1}')}(s) =`, `${name}(s) =`);
    td.innerHTML = fracSpan(e.num, e.den, fraction(e));
    info.innerHTML = e.gain === 0 ? '' : `${T('poles')}: ${rootsText(e.poles)}<br>${T('zeros')}: ${rootsText(e.zeros)}`;
    tr.append(th, td, info);
    t.append(tr);
  }
  return t;
}
// T: Each entry in its lowest terms (the poles and zeros that cancel are removed), with a monic denominator.
const LOWEST =
  'Each entry in its lowest terms (the poles and zeros that cancel are removed), with a monic denominator.';
// the panel of the transfer functions of a system: each entry with its poles and zeros
function tfPanel(box: HTMLElement, G: SS, name: string, sub: (i: number, j: number) => string, inOut: string) {
  const single = G.p === 1 && G.m === 1,
    rows = tfEntries(G).flatMap((row, i) =>
      row.map((e, j) => ({ name: `${name}${single ? '' : `<sub>${sub(i, j)}</sub>`}`, e })),
    );
  box.replaceChildren(...(single ? [] : [noteLine(subscripts(inOut))]), tfTable(rows), noteLine(T(LOWEST)));
}

/** The panel Transfer function of the plant */
function drawTfPlant(r: Result) {
  tfPanel(
    $('tfPlantBox'),
    r.G,
    'G',
    (i, j) => `${i + 1}${j + 1}`,
    `${T('The entry G_ij is from the input u_j to the output y_i.')}`,
  );
}

/** The panel Transfer function of the controller */
function drawTfCtrl(r: Result) {
  tfPanel(
    $('tfCtrlBox'),
    r.K,
    'K',
    (i, j) => `${i + 1}${j + 1}`,
    `${T('The entry K_ij is from the error e_j to the input u_i.')}`,
  );
}

// T: S(s) = (I + G(s)K(s))⁻¹ and T(s) = G(s)K(s)(I + G(s)K(s))⁻¹ (S + T = I); the entries S_ij and T_ij are from the reference r_j to the error e_i and to the output y_i.
// T: S(s) = 1/(1 + L(s)) and T(s) = L(s)/(1 + L(s)) with L = GK (S + T = 1).
/** The panel Transfer functions of S and T: the sensitivity S and the complementary sensitivity T of the loop, each
 *  entry in its lowest terms with its poles and zeros (the poles are those of the closed loop, but the ones that
 *  cancel in an entry) */
function drawTfST(r: Result) {
  const single = r.G.p === 1 && r.G.m === 1,
    rows = (H: SS, name: string) =>
      tfEntries(H).flatMap((row, i) =>
        row.map((e, j) => ({ name: `${name}${single ? '' : `<sub>${i + 1}${j + 1}</sub>`}`, e })),
      ),
    note = single
      ? 'S(s) = 1/(1 + L(s)) and T(s) = L(s)/(1 + L(s)) with L = GK (S + T = 1).'
      : 'S(s) = (I + G(s)K(s))⁻¹ and T(s) = G(s)K(s)(I + G(s)K(s))⁻¹ (S + T = I); the entries S_ij and T_ij are from the reference r_j to the error e_i and to the output y_i.';
  $('tfSTBox').replaceChildren(
    noteLine(subscripts(T(note))),
    tfTable([...rows(r.S, 'S'), ...rows(r.T, 'T')]),
    noteLine(T(LOWEST)),
  );
}

/** The panel Transfer functions of the weights: W_S, W_T and W_u of the settings (the design of mixed sensitivity, and
 *  the performance of every controller), W_I of the set of plants when it is on, and the shaping weight W₁ of the H∞
 *  loop shaping; with what each is used for */
function drawTfWeights(r: Result, st: State) {
  const one = (name: string, sys: SS) => ({ name, e: tfEntries(sys)[0][0] }),
    kind = ctrlDef(st.ctrl),
    set = st.unc.on && r.G.m === 1 && r.G.p === 1,
    rows = [
      one('W<sub>S</sub>', weightS(st.w)),
      one('W<sub>T</sub>', weightT(st.w)),
      one('W<sub>u</sub>', weightU(st.w)),
      ...(set ? [one('W<sub>I</sub>', weightISS(st.unc.wI))] : []),
      ...(kind.w1 ? [one('W<sub>1</sub>', shapeCompensator(st.shape))] : []),
    ],
    notes = [
      // T: W_S, W_T and W_u design the H∞ controller of mixed sensitivity:
      // T: W_S, W_T and W_u evaluate the performance of the controller (‖W_S S‖∞, ‖W_T T‖∞, ‖W_u KS‖∞); they design only the H∞ controller of mixed sensitivity.
      kind.weights
        ? 'W_S, W_T and W_u design the H∞ controller of mixed sensitivity:'
        : 'W_S, W_T and W_u evaluate the performance of the controller (‖W_S S‖∞, ‖W_T T‖∞, ‖W_u KS‖∞); they design only the H∞ controller of mixed sensitivity.',
      // T: W_I covers the relative error of the plants of the set; robust stability:
      ...(set ? ['W_I covers the relative error of the plants of the set; robust stability:'] : []),
      // T: W₁ is the shaping weight of the H∞ loop shaping (the shaped plant G W₁).
      ...(kind.w1 ? ['W₁ is the shaping weight of the H∞ loop shaping (the shaped plant G W₁).'] : []),
      // T: With several loops, each weight acts on every channel (diag(W, …, W)).
      ...(r.G.m > 1 || r.G.p > 1 ? ['With several loops, each weight acts on every channel (diag(W, …, W)).'] : []),
    ];
  // the formula of a sentence ending with a colon, displayed on the line under it
  const shown = (n: string) =>
    n.startsWith('W_S, W_T and W_u design')
      ? display(
          '\\left\\|\\begin{bmatrix} W_S S \\\\ W_u K S \\\\ W_T T \\end{bmatrix}\\right\\|_\\infty < \\gamma',
          '‖[W_S S; W_u KS; W_T T]‖∞ < γ',
        )
      : n.startsWith('W_I covers')
        ? display('\\|W_I T\\|_\\infty < 1', '‖W_I T‖∞ < 1')
        : [];
  $('tfWeightsBox').replaceChildren(
    tfTable(rows),
    ...notes.flatMap(n => [noteLine(subscripts(T(n))), ...shown(n)]),
    noteLine(T(LOWEST)),
  );
}

addView('tfplant', { draw: drawTfPlant });
addView('tfctrl', { draw: drawTfCtrl });
addView('tfst', { draw: drawTfST });
addView('tfweights', { draw: drawTfWeights });
