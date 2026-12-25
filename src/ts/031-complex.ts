// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Complex matrices =================
   A complex matrix is the pair of its real and imaginary parts, { re, im }, each an array of rows. The frequency
   responses G(jω) are such matrices. A linear system with a complex matrix is solved through its real form of twice
   the size, [[Re A, −Im A], [Im A, Re A]] [Re X; Im X] = [Re B; Im B]. */
import { add, cols, type Mat, mul, rows, solve, sub, zeros } from './030-matrix.ts';

/** A complex matrix: its real and imaginary parts, of the same size */
export interface CMat {
  re: Mat;
  im: Mat;
}

/** The complex matrix of a real one (imaginary part zero), or of two parts */
export const cmat = (re: Mat, im: Mat = zeros(rows(re), cols(re))): CMat => ({ re, im });
export const cmul = (A: CMat, B: CMat): CMat => ({
  re: sub(mul(A.re, B.re), mul(A.im, B.im)),
  im: add(mul(A.re, B.im), mul(A.im, B.re)),
});

/** The real form [[Re, −Im], [Im, Re]] of a complex matrix (its singular values are those of the matrix, each
 *  twice) */
export const realForm = (A: CMat): Mat => [
  ...A.re.map((r, i) => [...r, ...A.im[i].map(x => -x)]),
  ...A.im.map((r, i) => [...r, ...A.re[i]]),
];

/** X with A X = B (A square and nonsingular); each row of the real form scaled to a largest element of 1 first, so
 *  that a matrix with rows of very different sizes (as jωI − A of a companion form) is not taken for singular */
export function csolve(A: CMat, B: CMat): CMat {
  const n = rows(A.re),
    M = realForm(A),
    R = [...B.re, ...B.im],
    k = M.map(r => 1 / (Math.max(...r.map(Math.abs)) || 1)),
    X = solve(
      M.map((r, i) => r.map(x => x * k[i])),
      R.map((r, i) => r.map(x => x * k[i])),
    );
  return { re: X.slice(0, n), im: X.slice(n) };
}
