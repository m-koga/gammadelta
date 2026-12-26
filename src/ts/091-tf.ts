// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Transfer functions of a state-space system =================
   Each entry G_ij(s) = c_i (sI − A)⁻¹ b_j + d_ij of a system as a ratio of polynomials: the denominator det(sI − A),
   the numerator d_ij det(sI − A) + det(sI − A + b_j c_i) − det(sI − A) (as zerosSISO of 089-performance.ts), then the
   poles and zeros that cancel (the modes the entry does not see) removed, so that each entry is in its lowest terms
   with a monic denominator. The panels of the transfer functions of the plant and of the controller show them. */
import type { Complex } from './030-matrix.ts';
import { eig, mul, sub } from './030-matrix.ts';
import type { SS } from './034-ss.ts';
import { polyFromRoots } from './089-performance.ts';
import { roots } from './039-kharitonov.ts';

/** One entry of a transfer-function matrix in its lowest terms (coefficients from the constant upwards; the
 *  denominator monic) with its zeros, poles and the gain of its leading coefficients */
export interface TfEntry {
  num: number[];
  den: number[];
  zeros: Complex[];
  poles: Complex[];
  gain: number;
}

// the leading coefficients of n that are zero up to the rounding of the terms they are made of (scale: the size of
// those terms) dropped
function trim(n: number[], scale: number[], tol = 1e-9): number[] {
  let m = n.length;
  while (m > 1 && Math.abs(n[m - 1]) <= tol * scale[m - 1]) m--;
  return n.slice(0, m);
}
// the real coefficients of the polynomial k Π (s − rᵢ) (its roots real or in conjugate pairs)
const realPoly = (r: Complex[], k: number) => polyFromRoots(r).map(x => k * x);

/** The entry (i, j) of G in its lowest terms; tol is the relative distance under which a zero and a pole cancel */
export function tfEntry(G: SS, i: number, j: number, tol = 1e-6): TfEntry {
  const d = G.D[i][j];
  if (!G.n) return { num: [d], den: [1], zeros: [], poles: [], gain: d };
  const b = G.B.map(r => [r[j]]),
    c = [G.C[i]],
    A = G.A,
    poles = eig(A),
    pd = polyFromRoots(poles),
    pe = polyFromRoots(eig(sub(A, mul(b, c)))),
    n = trim(
      pd.map((x, k) => d * x + pe[k] - x),
      pd.map((x, k) => Math.abs(d * x) + Math.abs(pe[k]) + Math.abs(x)),
    );
  if (n.length === 1 && Math.abs(n[0]) <= 1e-9 * (Math.abs(d * pd[0]) + Math.abs(pe[0]) + Math.abs(pd[0])))
    return { num: [0], den: [1], zeros: [], poles: [], gain: 0 };
  const gain = n[n.length - 1],
    zeros = roots(n),
    left = poles.slice(),
    kept: Complex[] = [];
  // each zero cancels the nearest pole left within the tolerance
  for (const z of zeros) {
    let best = -1,
      dist = Infinity;
    left.forEach((p, k) => {
      const e = Math.hypot(z.re - p.re, z.im - p.im);
      if (e < dist) {
        dist = e;
        best = k;
      }
    });
    if (best >= 0 && dist <= tol * Math.max(1, Math.hypot(z.re, z.im))) left.splice(best, 1);
    else kept.push(z);
  }
  // a root at the origin up to rounding (an integrator) written as 0, so that the constant coefficient is 0
  const big = Math.max(1, ...[...kept, ...left].map(z => Math.hypot(z.re, z.im))),
    clean = (z: Complex): Complex => (Math.hypot(z.re, z.im) <= 1e-11 * big ? { re: 0, im: 0 } : z),
    zs = kept.map(clean),
    ps = left.map(clean);
  return { num: realPoly(zs, gain), den: realPoly(ps, 1), zeros: zs, poles: ps, gain };
}

/** Every entry of G in its lowest terms: rows the outputs, columns the inputs */
export const tfEntries = (G: SS): TfEntry[][] =>
  Array.from({ length: G.p }, (_, i) => Array.from({ length: G.m }, (_, j) => tfEntry(G, i, j)));
