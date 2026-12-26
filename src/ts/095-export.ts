// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The results as files =================
   The texts of the files the menu File exports (448-export.ts saves them): the step response as CSV (the time, every
   output and the first input), the frequency responses as CSV (the gains of G, K, L, S and T, the largest singular
   value for several inputs and outputs, and the phase of L for a single loop), and the plant and the controller in
   state space for MATLAB/Octave or Python (NumPy, python-control), with the generalized plant of the settings and the
   sizes of its inputs [w; u] and outputs [z; y]. */
import { CHANGELOG } from './010-changelog.ts';
import type { Mat } from './030-matrix.ts';
import type { Plant, SS } from './034-ss.ts';
import type { Result } from './090-analysis.ts';

const num = (x: number) => (Number.isFinite(x) ? String(+x.toPrecision(10)) : 'NaN');
const csv = (head: string[], rows: number[][]) =>
  [head.join(','), ...rows.map(r => r.map(num).join(','))].join('\n') + '\n';

/** The time response as CSV: t, the reference r₁, every output y and every input u (null without one: the loop
 *  unstable) */
export function stepCSV(r: Result): string | null {
  const s = r.step;
  if (!s) return null;
  const name = (x: string, n: number) => Array.from({ length: n }, (_, i) => (n > 1 ? `${x}${i + 1}` : x));
  return csv(
    ['t', 'r', ...name('y', s.ys.length), ...name('u', s.us.length)],
    s.t.map((t, k) => [t, s.r[k], ...s.ys.map(y => y[k]), ...s.us.map(u => u[k])]),
  );
}
/** The frequency responses as CSV: ω and the gains (dB), and the phase of L (deg) for a single loop */
export function freqCSV(r: Result): string {
  const g = r.gain,
    dB = (x: number) => 20 * Math.log10(x),
    phase = r.phaseL.length === r.w.length;
  return csv(
    ['omega_rad_s', 'G_dB', 'K_dB', 'L_dB', 'S_dB', 'T_dB', ...(phase ? ['L_phase_deg'] : [])],
    r.w.map((w, k) => [w, dB(g.G[k]), dB(g.K[k]), dB(g.L[k]), dB(g.S[k]), dB(g.T[k]), ...(phase ? [r.phaseL[k]] : [])]),
  );
}

/** The languages of the matrices */
export type MatrixLanguage = 'matlab' | 'python';
// a matrix in the language
const matText = (M: Mat, lang: MatrixLanguage) =>
  lang === 'matlab'
    ? `[${M.map(r => r.map(num).join(' ')).join('; ')}]`
    : `np.array([${M.map(r => `[${r.map(num).join(', ')}]`).join(', ')}])`;
// the four matrices of a system, named with a prefix
const ssText = (name: string, P: SS, lang: MatrixLanguage) =>
  (['A', 'B', 'C', 'D'] as const)
    .map(k => {
      // an empty matrix (a static controller has no state)
      const M = P[k],
        empty = M.length === 0 || M[0].length === 0,
        rows = k === 'A' || k === 'B' ? P.n : P.p,
        cols = k === 'A' || k === 'C' ? P.n : P.m;
      const text = empty
        ? lang === 'matlab'
          ? `zeros(${rows}, ${cols})`
          : `np.zeros((${rows}, ${cols}))`
        : matText(M, lang);
      return `${k}${name} = ${text}${lang === 'matlab' ? ';' : ''}`;
    })
    .join('\n');
/** The plant G and the controller K of the results in state space, for MATLAB/Octave or Python, with the generalized
 *  plant P (inputs [w; u], outputs [z; y]) when it is given */
export function matricesText(r: Result, lang: MatrixLanguage, P?: Plant | null): string {
  const c = lang === 'matlab' ? '%' : '#',
    end = lang === 'matlab' ? ';' : '',
    ss = lang === 'matlab' ? 'ss' : 'ct.ss',
    head = `${c} GammaDelta ${CHANGELOG[0].v}: the plant G and the controller K (u = K e, e = r - y)\n`,
    gen = P
      ? `${c} the generalized plant P: inputs [w; u], outputs [z; y]\n${ssText('p', P.sys, lang)}\n` +
        `nw = ${P.sys.m - P.nu}${end}\nnu = ${P.nu}${end}\nnz = ${P.sys.p - P.ny}${end}\nny = ${P.ny}${end}\n` +
        `P = ${ss}(Ap, Bp, Cp, Dp)${end}\n`
      : '';
  return (
    head +
    (lang === 'matlab' ? '' : 'import numpy as np\nimport control as ct\n') +
    `${ssText('g', r.G, lang)}\n${ssText('k', r.K, lang)}\nG = ${ss}(Ag, Bg, Cg, Dg)${end}\nK = ${ss}(Ak, Bk, Ck, Dk)${end}\n` +
    gen
  );
}
