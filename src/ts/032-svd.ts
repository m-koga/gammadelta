// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The singular value decomposition =================
   A = U Σ Vᵀ by the one-sided Jacobi method (Hestenes): plane rotations of the columns of A until every two are
   orthogonal; the norms of the columns are the singular values, the rotations accumulated give V, and the columns
   divided by their norms give U. It is accurate (relative accuracy of the singular values) and simple, and the
   matrices of this app are small (a frequency response of a few inputs and outputs, a Gramian of up to 20 states).
   A complex matrix is decomposed through its real form [[Re, −Im], [Im, Re]], whose singular values are those of the
   matrix, each twice; its singular vectors [x; y] are those of the matrix, x + jy. */
import { cols, eye, type Mat, rows, transpose } from './030-matrix.ts';
import { type CMat, realForm } from './031-complex.ts';

/** The decomposition: U (m × k), the singular values s (k, decreasing) and V (n × k), k = min(m, n) */
export interface SVD {
  U: Mat;
  s: number[];
  V: Mat;
}

// the decomposition of a matrix with at least as many rows as columns
function tall(A: Mat): SVD {
  const m = rows(A),
    n = cols(A),
    W = A.map(r => r.slice()),
    V = eye(n);
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n - 1; p++)
      for (let q = p + 1; q < n; q++) {
        let a = 0,
          b = 0,
          c = 0;
        for (let i = 0; i < m; i++) {
          a += W[i][p] * W[i][p];
          b += W[i][q] * W[i][q];
          c += W[i][p] * W[i][q];
        }
        if (c === 0 || Math.abs(c) <= 1e-15 * Math.sqrt(a * b)) continue;
        off = Math.max(off, Math.abs(c) / Math.sqrt(a * b));
        // the rotation that makes columns p and q orthogonal
        const z = (b - a) / (2 * c),
          t = Math.sign(z || 1) / (Math.abs(z) + Math.sqrt(1 + z * z)),
          cs = 1 / Math.sqrt(1 + t * t),
          sn = cs * t;
        for (let i = 0; i < m; i++) {
          const x = W[i][p],
            y = W[i][q];
          W[i][p] = cs * x - sn * y;
          W[i][q] = sn * x + cs * y;
        }
        for (let i = 0; i < n; i++) {
          const x = V[i][p],
            y = V[i][q];
          V[i][p] = cs * x - sn * y;
          V[i][q] = sn * x + cs * y;
        }
      }
    if (off < 1e-15) break;
  }
  const norms = Array.from({ length: n }, (_, j) => Math.sqrt(W.reduce((s, r) => s + r[j] * r[j], 0))),
    order = norms.map((_, j) => j).sort((x, y) => norms[y] - norms[x]);
  return {
    U: W.map(r => order.map(j => (norms[j] > 0 ? r[j] / norms[j] : 0))),
    s: order.map(j => norms[j]),
    V: V.map(r => order.map(j => r[j])),
  };
}

/** The singular value decomposition of a real matrix */
export function svd(A: Mat): SVD {
  if (!rows(A) || !cols(A)) return { U: [], s: [], V: [] };
  if (rows(A) >= cols(A)) return tall(A);
  const t = tall(transpose(A));
  return { U: t.V, s: t.s, V: t.U };
}

/** The singular values of a real matrix, decreasing */
export const singularValues = (A: Mat): number[] => svd(A).s;

/** A complex vector */
export interface CVec {
  re: number[];
  im: number[];
}
/** The singular values of a complex matrix, decreasing, with the singular vectors as complex vectors: A V[i] = s[i]
 *  U[i]; u and v are the first ones (the principal output and input directions). The SVD of the real form
 *  [[Re, −Im], [Im, Re]] has every singular value twice; one vector of each pair gives the complex vector. */
export function csvd(A: CMat): { s: number[]; u: CVec; v: CVec; U: CVec[]; V: CVec[] } {
  const m = rows(A.re),
    n = cols(A.re);
  if (!m || !n) return { s: [], u: { re: [], im: [] }, v: { re: [], im: [] }, U: [], V: [] };
  const d = svd(realForm(A)),
    k = Math.min(m, n),
    col = (M: Mat, j: number) => M.map(r => r[j]),
    cvec = (x: number[], len: number): CVec => ({ re: x.slice(0, len), im: x.slice(len) });
  const U = Array.from({ length: k }, (_, i) => cvec(col(d.U, 2 * i), m)),
    V = Array.from({ length: k }, (_, i) => cvec(col(d.V, 2 * i), n));
  return { s: Array.from({ length: k }, (_, i) => d.s[2 * i]), u: U[0], v: V[0], U, V };
}

/** The largest singular value of a complex matrix */
export const csigmaMax = (A: CMat): number =>
  rows(A.re) === 1 && cols(A.re) === 1
    ? Math.hypot(A.re[0][0], A.im[0][0])
    : rows(A.re) && cols(A.re)
      ? svd(realForm(A)).s[0]
      : 0;
