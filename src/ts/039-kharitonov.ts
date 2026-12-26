// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Parametric uncertainty: Kharitonov's theorem =================
   An interval polynomial p(s) = a₀ + a₁s + … + a_n sⁿ with aᵢ ∈ [loᵢ, hiᵢ] (and 0 ∉ [lo_n, hi_n]) is stable (every
   root in the open left half plane, for every choice of the coefficients) exactly when its four Kharitonov
   polynomials are stable. They take the lower or upper bounds in the patterns (from a₀ upwards)
     K₁: lo lo hi hi …   K₂: hi hi lo lo …   K₃: lo hi hi lo …   K₄: hi lo lo hi …
   At a frequency ω the values p(jω) fill a rectangle in the complex plane (the value set), whose corners are the
   values of the four polynomials; by the zero exclusion principle the family is stable when one member is stable
   and no value set contains the origin. Stability is tested by the Routh–Hurwitz criterion. The test of an
   interval polynomial (intervalPolynomial) gives the four polynomials, their roots and the value sets. */
import { eig } from './030-matrix.ts';

/** The four Kharitonov polynomials, coefficients from a₀ upwards */
export function kharitonov(lo: number[], hi: number[]): number[][] {
  const pat = [
    [0, 0, 1, 1],
    [1, 1, 0, 0],
    [0, 1, 1, 0],
    [1, 0, 0, 1],
  ];
  return pat.map(p => lo.map((l, i) => (p[i % 4] ? hi[i] : l)));
}

/** Whether a polynomial (coefficients from a₀ upwards) is Hurwitz (every root with a negative real part), by the
 *  Routh–Hurwitz criterion: every element of the first column of the Routh array is positive */
export function isHurwitz(a: number[]): boolean {
  let c = a.slice();
  while (c.length > 1 && c[c.length - 1] === 0) c = c.slice(0, -1);
  const n = c.length - 1;
  if (n < 1) return false;
  // decreasing powers, leading coefficient positive
  const d = c
    .slice()
    .reverse()
    .map(x => (c[n] < 0 ? -x : x));
  let prev = d.filter((_, i) => i % 2 === 0),
    cur = d.filter((_, i) => i % 2 === 1);
  for (let row = 1; row <= n; row++) {
    if (!(cur.length && cur[0] > 0)) return false;
    const next = prev.slice(0, -1).map((_, i) => (cur[0] * prev[i + 1] - prev[0] * (cur[i + 1] ?? 0)) / cur[0]);
    prev = cur;
    cur = next;
  }
  return true;
}

/** The test of an interval polynomial: the four polynomials and whether each is stable */
export function kharitonovTest(lo: number[], hi: number[]): { polys: number[][]; stable: boolean[]; robust: boolean } {
  if (lo.length !== hi.length || lo.some((l, i) => l > hi[i])) throw new Error('Kharitonov: the intervals are wrong');
  const n = lo.length - 1;
  if (lo[n] <= 0 && hi[n] >= 0) throw new Error('Kharitonov: the leading coefficient may be zero');
  const polys = kharitonov(lo, hi),
    stable = polys.map(isHurwitz);
  return { polys, stable, robust: stable.every(Boolean) };
}

/** The value set at ω: the rectangle [re_lo, re_hi] × [im_lo, im_hi] of p(jω) */
export function valueSet(lo: number[], hi: number[], w: number): { re: [number, number]; im: [number, number] } {
  let reLo = 0,
    reHi = 0,
    imLo = 0,
    imHi = 0;
  lo.forEach((l, i) => {
    // (jω)ⁱ = ωⁱ jⁱ: real for even i (sign (−1)^{i/2}), imaginary for odd i
    const mag = w ** i,
      sgn = i % 4 < 2 ? 1 : -1,
      a = l * mag * sgn,
      b = hi[i] * mag * sgn,
      [x, y] = a < b ? [a, b] : [b, a];
    if (i % 2 === 0) {
      reLo += x;
      reHi += y;
    } else {
      imLo += x;
      imHi += y;
    }
  });
  return { re: [reLo, reHi], im: [imLo, imHi] };
}

export interface IntervalResult {
  /** Kharitonov's four polynomials (coefficients from a₀ upwards), whether each is stable, and the verdict */
  polys: number[][];
  stable: boolean[];
  robust: boolean;
  /** the value sets p(jω) (rectangles) at 31 frequencies from 0 to ω_max */
  sets: { w: number; re: [number, number]; im: [number, number] }[];
  /** whether some value set on a fine grid from 0 to ω_max contains the origin (the box of two neighbouring sets) */
  zeroIn: boolean;
  /** the roots of the four polynomials */
  roots: { re: number; im: number }[][];
}

/** The roots of a polynomial (coefficients from a₀ upwards), as the eigenvalues of its companion matrix */
export function roots(a: number[]): { re: number; im: number }[] {
  const n = a.length - 1;
  if (n < 1) return [];
  const C = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === 0 ? -a[n - 1 - j] / a[n] : i === j + 1 ? 1 : 0)),
  );
  return eig(C);
}

/** The test of an interval polynomial with the bounds lo, hi of its coefficients (from a₀ upwards) */
export function intervalPolynomial(lo: number[], hi: number[], wmax: number): IntervalResult {
  const t = kharitonovTest(lo, hi),
    sets = Array.from({ length: 31 }, (_, i) => {
      const x = (wmax * i) / 30;
      return { w: x, ...valueSet(lo, hi, x) };
    }),
    fine = Array.from({ length: 4001 }, (_, i) => valueSet(lo, hi, (wmax * i) / 4000)),
    // the box of two neighbouring value sets, so that a thin set that crosses the origin between two grid points
    // is not missed
    zeroIn = fine.some((v, i) => {
      const u = fine[Math.min(i + 1, fine.length - 1)];
      return (
        Math.min(v.re[0], u.re[0]) <= 0 &&
        Math.max(v.re[1], u.re[1]) >= 0 &&
        Math.min(v.im[0], u.im[0]) <= 0 &&
        Math.max(v.im[1], u.im[1]) >= 0
      );
    });
  return { ...t, sets, zeroIn, roots: t.polys.map(roots) };
}
