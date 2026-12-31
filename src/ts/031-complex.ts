// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Complex matrices =================
   A complex matrix is the pair of its real and imaginary parts, { re, im }, each an array of rows. The frequency
   responses G(jω) are such matrices. Their sums, products, conjugate transposes and eigenvalues, the Cholesky factor of
   a Hermitian positive definite one and the inverse of a triangular one (for μ, 045-mu.ts), and a linear system
   solved by Gaussian elimination in complex arithmetic (csolve). */
import { add, cols, eig, type Mat, mul, rows, sub, zeros } from './030-matrix.ts';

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

/** The conjugate transpose A* */
export const cH = (A: CMat): CMat => ({
  re: A.re[0] ? A.re[0].map((_, j) => A.re.map(r => r[j])) : [],
  im: A.im[0] ? A.im[0].map((_, j) => A.im.map(r => -r[j])) : [],
});
/** A + kB */
export const cadd = (A: CMat, B: CMat, k = 1): CMat => ({
  re: A.re.map((r, i) => r.map((x, j) => x + k * B.re[i][j])),
  im: A.im.map((r, i) => r.map((x, j) => x + k * B.im[i][j])),
});
/** kA for a real k */
export const cscale = (A: CMat, k: number): CMat => ({
  re: A.re.map(r => r.map(x => x * k)),
  im: A.im.map(r => r.map(x => x * k)),
});
/** jA */
export const cj = (A: CMat): CMat => ({ re: A.im.map(r => r.map(x => -x)), im: A.re });
/** The complex zero matrix r × c */
export const czeros = (r: number, c: number): CMat => cmat(zeros(r, c));
/** The eigenvalues of a complex square matrix (each twice from its real form; enough for |λ| and for real λ) */
export const ceigs = (A: CMat) => eig(realForm(A));
/** The lower Cholesky factor of a Hermitian positive definite matrix (A = LL*), or null */
export function cchol(A: CMat): CMat | null {
  const n = A.re.length,
    L = czeros(n, n);
  for (let j = 0; j < n; j++) {
    let d = A.re[j][j];
    for (let k = 0; k < j; k++) d -= L.re[j][k] ** 2 + L.im[j][k] ** 2;
    if (!(d > 0)) return null;
    const ljj = Math.sqrt(d);
    L.re[j][j] = ljj;
    for (let i = j + 1; i < n; i++) {
      // L_ij = (A_ij − Σ_k L_ik conj(L_jk)) / L_jj
      let sr = A.re[i][j],
        si = A.im[i][j];
      for (let k = 0; k < j; k++) {
        sr -= L.re[i][k] * L.re[j][k] + L.im[i][k] * L.im[j][k];
        si -= L.im[i][k] * L.re[j][k] - L.re[i][k] * L.im[j][k];
      }
      L.re[i][j] = sr / ljj;
      L.im[i][j] = si / ljj;
    }
  }
  return L;
}
/** The inverse of a complex lower triangular matrix */
export function clowerInv(L: CMat): CMat {
  const n = L.re.length,
    X = czeros(n, n);
  for (let j = 0; j < n; j++) {
    const dr = L.re[j][j],
      di = L.im[j][j],
      dd = dr * dr + di * di;
    X.re[j][j] = dr / dd;
    X.im[j][j] = -di / dd;
    for (let i = j + 1; i < n; i++) {
      let sr = 0,
        si = 0;
      for (let k = j; k < i; k++) {
        sr -= L.re[i][k] * X.re[k][j] - L.im[i][k] * X.im[k][j];
        si -= L.re[i][k] * X.im[k][j] + L.im[i][k] * X.re[k][j];
      }
      const ar = L.re[i][i],
        ai = L.im[i][i],
        aa = ar * ar + ai * ai;
      X.re[i][j] = (sr * ar + si * ai) / aa;
      X.im[i][j] = (si * ar - sr * ai) / aa;
    }
  }
  return X;
}

/** X with A X = B (A square and nonsingular), by Gaussian elimination in complex arithmetic with partial pivoting
 *  (csolveFlat). Throws if A is singular. */
export function csolve(A: CMat, B: CMat): CMat {
  const n = rows(A.re),
    m = cols(B.re),
    ar = new Float64Array(n * n),
    ai = new Float64Array(n * n),
    xr = new Float64Array(n * m),
    xi = new Float64Array(n * m);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      ar[i * n + j] = A.re[i][j];
      ai[i * n + j] = A.im[i][j];
    }
    for (let j = 0; j < m; j++) {
      xr[i * m + j] = B.re[i][j];
      xi[i * m + j] = B.im[i][j];
    }
  }
  csolveFlat(n, m, ar, ai, xr, xi);
  const re: Mat = [],
    im: Mat = [];
  for (let i = 0; i < n; i++) {
    re.push(Array.from(xr.subarray(i * m, i * m + m)));
    im.push(Array.from(xi.subarray(i * m, i * m + m)));
  }
  return { re, im };
}
/** Solves A X = B in place on flat row-major arrays (A n × n in ar, ai; B n × m in xr, xi, where X is left): each row
 *  scaled to a largest element of 1 first, so that a matrix with rows of very different sizes (as jωI − A of a
 *  companion form) is not taken for singular. Throws if A is singular. It is called for every frequency of every
 *  plot, so it allocates nothing but the sums of the columns. */
function csolveFlat(n: number, m: number, ar: Float64Array, ai: Float64Array, xr: Float64Array, xi: Float64Array) {
  const colSum = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let big = 0;
    for (let j = 0; j < n; j++) big = Math.max(big, Math.abs(ar[i * n + j]), Math.abs(ai[i * n + j]));
    const k = 1 / (big || 1);
    for (let j = 0; j < n; j++) {
      ar[i * n + j] *= k;
      ai[i * n + j] *= k;
      colSum[j] += Math.abs(ar[i * n + j]) + Math.abs(ai[i * n + j]);
    }
    for (let j = 0; j < m; j++) {
      xr[i * m + j] *= k;
      xi[i * m + j] *= k;
    }
  }
  let big = 0;
  for (let j = 0; j < n; j++) big = Math.max(big, colSum[j]);
  eliminate(n, m, ar, ai, xr, xi, 1e-14 * (big || 1));
  backSubstitute(n, m, ar, ai, xr, xi);
}
// the elimination of csolve with partial pivoting, in place (row-major n × n and n × m): A becomes upper triangular
function eliminate(
  n: number,
  m: number,
  ar: Float64Array,
  ai: Float64Array,
  xr: Float64Array,
  xi: Float64Array,
  tiny: number,
) {
  const swap = (a: Float64Array, w: number, r: number, s: number) => {
    for (let j = 0; j < w; j++) {
      const t = a[r * w + j];
      a[r * w + j] = a[s * w + j];
      a[s * w + j] = t;
    }
  };
  const mod2 = (i: number) => ar[i] * ar[i] + ai[i] * ai[i];
  for (let k = 0; k < n; k++) {
    let p = k,
      best = mod2(k * n + k);
    for (let i = k + 1; i < n; i++) {
      const v = mod2(i * n + k);
      if (v > best) ((p = i), (best = v));
    }
    if (Math.sqrt(best) <= tiny) throw new Error('singular matrix');
    if (p !== k) {
      swap(ar, n, p, k);
      swap(ai, n, p, k);
      swap(xr, m, p, k);
      swap(xi, m, p, k);
    }
    const pr = ar[k * n + k],
      pi = ai[k * n + k],
      d = pr * pr + pi * pi;
    for (let i = k + 1; i < n; i++) {
      const qr = ar[i * n + k],
        qi = ai[i * n + k];
      if (qr === 0 && qi === 0) continue;
      // f = a[i][k] / a[k][k]
      const fr = (qr * pr + qi * pi) / d,
        fi = (qi * pr - qr * pi) / d;
      for (let j = k; j < n; j++) {
        const r = ar[k * n + j],
          c = ai[k * n + j];
        ar[i * n + j] -= fr * r - fi * c;
        ai[i * n + j] -= fr * c + fi * r;
      }
      for (let j = 0; j < m; j++) {
        const r = xr[k * m + j],
          c = xi[k * m + j];
        xr[i * m + j] -= fr * r - fi * c;
        xi[i * m + j] -= fr * c + fi * r;
      }
    }
  }
}
// the back substitution of csolve on the upper triangular A, in place: X is left in xr, xi
function backSubstitute(n: number, m: number, ar: Float64Array, ai: Float64Array, xr: Float64Array, xi: Float64Array) {
  for (let k = n - 1; k >= 0; k--) {
    const pr = ar[k * n + k],
      pi = ai[k * n + k],
      d = pr * pr + pi * pi;
    for (let j = 0; j < m; j++) {
      let sr = xr[k * m + j],
        si = xi[k * m + j];
      for (let i = k + 1; i < n; i++) {
        const r = ar[k * n + i],
          c = ai[k * n + i];
        sr -= r * xr[i * m + j] - c * xi[i * m + j];
        si -= r * xi[i * m + j] + c * xr[i * m + j];
      }
      xr[k * m + j] = (sr * pr + si * pi) / d;
      xi[k * m + j] = (si * pr - sr * pi) / d;
    }
  }
}

/** The frequency response C (jωI − A)⁻¹ B + D of a state-space model as a function of ω, which keeps its work arrays
 *  between the calls: for the plots and the searches that evaluate one system at many frequencies */
export function freqFn(A: Mat, B: Mat, C: Mat, D: Mat): (w: number) => CMat {
  const n = rows(A),
    p = rows(D),
    m = cols(D);
  if (!n) return () => cmat(D);
  const ar = new Float64Array(n * n),
    ai = new Float64Array(n * n),
    xr = new Float64Array(n * m),
    xi = new Float64Array(n * m);
  return (w: number) => {
    // (jωI − A) X = B on flat arrays, then C X + D
    ai.fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) ar[i * n + j] = -A[i][j];
      ai[i * n + i] = w;
      for (let j = 0; j < m; j++) ((xr[i * m + j] = B[i][j]), (xi[i * m + j] = 0));
    }
    csolveFlat(n, m, ar, ai, xr, xi);
    const re: Mat = [],
      im: Mat = [];
    for (let i = 0; i < p; i++) {
      const r = D[i].slice(),
        c = new Array<number>(m).fill(0);
      for (let k = 0; k < n; k++) {
        const ck = C[i][k];
        if (ck === 0) continue;
        for (let j = 0; j < m; j++) {
          r[j] += ck * xr[k * m + j];
          c[j] += ck * xi[k * m + j];
        }
      }
      re.push(r);
      im.push(c);
    }
    return { re, im };
  };
}
