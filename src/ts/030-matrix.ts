// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Matrices: arithmetic, linear equations, the matrix exponential and eigenvalues =================
   A matrix is an array of rows (number[][]); a vector is number[]. The functions never change their arguments.
   The methods are the standard ones of numerical linear algebra:
   - solve: LU decomposition with partial pivoting
   - expm: scaling and squaring with the diagonal Padé approximant of degree 6 (the scaled matrix has 1-norm ≤ 1/2)
   - eig: balancing, reduction to Hessenberg form by elimination, and the shifted QR algorithm (Francis double
     shift), after Numerical Recipes (balanc, elmhes, hqr) */

export type Mat = number[][];
type Vec = number[];
/** A complex number */
export interface Complex {
  re: number;
  im: number;
}

// the small helpers below are written as plain loops: they run in the innermost steps of the solvers, where
// Array.from with a callback and chains of map cost more than the arithmetic
export function zeros(r: number, c: number): Mat {
  const A: Mat = new Array<number[]>(r);
  for (let i = 0; i < r; i++) A[i] = new Array<number>(c).fill(0);
  return A;
}
export function eye(n: number): Mat {
  const A = zeros(n, n);
  for (let i = 0; i < n; i++) A[i][i] = 1;
  return A;
}
export const clone = (A: Mat): Mat => A.map(r => r.slice());
export const rows = (A: Mat): number => A.length;
export const cols = (A: Mat): number => (A.length ? A[0].length : 0);
// an entrywise combination a·A + b·B (a new matrix)
function combine2(A: Mat, B: Mat, a: number, b: number): Mat {
  const n = A.length,
    C: Mat = new Array<number[]>(n);
  for (let i = 0; i < n; i++) {
    const x = A[i],
      y = B[i],
      m = x.length,
      z = new Array<number>(m);
    for (let j = 0; j < m; j++) z[j] = a * x[j] + b * y[j];
    C[i] = z;
  }
  return C;
}
export const add = (A: Mat, B: Mat): Mat => combine2(A, B, 1, 1);
export const sub = (A: Mat, B: Mat): Mat => combine2(A, B, 1, -1);
export function scale(A: Mat, k: number): Mat {
  const n = A.length,
    C: Mat = new Array<number[]>(n);
  for (let i = 0; i < n; i++) {
    const x = A[i],
      m = x.length,
      z = new Array<number>(m);
    for (let j = 0; j < m; j++) z[j] = x[j] * k;
    C[i] = z;
  }
  return C;
}
export function transpose(A: Mat): Mat {
  const n = rows(A),
    m = cols(A),
    T = zeros(m, n);
  for (let i = 0; i < n; i++) {
    const r = A[i];
    for (let j = 0; j < m; j++) T[j][i] = r[j];
  }
  return T;
}
export function mul(A: Mat, B: Mat): Mat {
  const n = rows(A),
    m = cols(B),
    p = cols(A),
    C = zeros(n, m);
  for (let i = 0; i < n; i++)
    for (let k = 0; k < p; k++) {
      const a = A[i][k];
      if (a !== 0) for (let j = 0; j < m; j++) C[i][j] += a * B[k][j];
    }
  return C;
}
export const mulVec = (A: Mat, x: Vec): Vec => A.map(r => r.reduce((s, a, j) => s + a * x[j], 0));
/** A x + B u: the derivative of a state-space model (A, B) or its output (C, D) */
export const affine = (A: Mat, x: Vec, B: Mat, u: Vec): Vec =>
  A.map((r, i) => r.reduce((s, a, j) => s + a * x[j], 0) + B[i].reduce((s, b, j) => s + b * u[j], 0));
/** The 1-norm: the largest sum of the absolute values of a column */
const norm1 = (A: Mat): number =>
  Array.from({ length: cols(A) }, (_, j) => A.reduce((s, r) => s + Math.abs(r[j]), 0)).reduce(
    (a, b) => Math.max(a, b),
    0,
  );
/** The block of rows r0…r1−1 and columns c0…c1−1 */
export const part = (A: Mat, r0: number, r1: number, c0: number, c1: number): Mat =>
  A.slice(r0, r1).map(r => r.slice(c0, c1));

/** Solves A X = B (A square) by LU decomposition with partial pivoting; throws if A is singular */
export function solve(A: Mat, B: Mat): Mat {
  const n = rows(A),
    a = clone(A),
    x = clone(B),
    m = cols(B),
    scaleA = norm1(A) || 1;
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(a[i][k]) > Math.abs(a[p][k])) p = i;
    if (Math.abs(a[p][k]) <= 1e-14 * scaleA) throw new Error('singular matrix');
    if (p !== k) {
      [a[p], a[k]] = [a[k], a[p]];
      [x[p], x[k]] = [x[k], x[p]];
    }
    for (let i = k + 1; i < n; i++) {
      const f = a[i][k] / a[k][k];
      if (f === 0) continue;
      for (let j = k; j < n; j++) a[i][j] -= f * a[k][j];
      for (let j = 0; j < m; j++) x[i][j] -= f * x[k][j];
    }
  }
  for (let k = n - 1; k >= 0; k--)
    for (let j = 0; j < m; j++) {
      let s = x[k][j];
      for (let i = k + 1; i < n; i++) s -= a[k][i] * x[i][j];
      x[k][j] = s / a[k][k];
    }
  return x;
}
export const inv = (A: Mat): Mat => solve(A, eye(rows(A)));

/** The matrix exponential e^A */
export function expm(A: Mat): Mat {
  const n = rows(A);
  if (!n) return [];
  const nrm = norm1(A),
    s = nrm > 0.5 ? Math.ceil(Math.log2(nrm / 0.5)) : 0,
    X = scale(A, 2 ** -s),
    q = 6;
  let c = 1,
    Xk = eye(n),
    N = eye(n),
    D = eye(n);
  for (let k = 1; k <= q; k++) {
    c = (c * (q - k + 1)) / (k * (2 * q - k + 1));
    Xk = mul(Xk, X);
    N = add(N, scale(Xk, c));
    D = add(D, scale(Xk, k % 2 ? -c : c));
  }
  let F = solve(D, N);
  for (let k = 0; k < s; k++) F = mul(F, F);
  return F;
}

/** The eigenvalues of a square matrix, sorted by decreasing real part (then decreasing imaginary part); the two of a
 *  complex pair are next to each other, the one with the positive imaginary part first */
export function eig(A: Mat): Complex[] {
  const n = rows(A);
  if (!n) return [];
  // 1-based copy, as in the algorithms of Numerical Recipes
  const a: number[][] = [[]];
  for (let i = 0; i < n; i++) a.push([0, ...A[i]]);
  balance(a, n);
  hessenberg(a, n);
  for (let i = 3; i <= n; i++) for (let j = 1; j <= i - 2; j++) a[i][j] = 0;
  const wr = new Array<number>(n + 1).fill(0),
    wi = new Array<number>(n + 1).fill(0);
  hqr(a, n, wr, wi);
  const out: Complex[] = [];
  for (let i = 1; i <= n; i++) out.push({ re: wr[i] + 0, im: wi[i] + 0 });
  return out.sort((x, y) => y.re - x.re || y.im - x.im);
}

// balancing: similar matrix with rows and columns of comparable norms (better accuracy of the eigenvalues)
function balance(a: number[][], n: number) {
  const RADIX = 2,
    sqrdx = RADIX * RADIX;
  let last = false;
  while (!last) {
    last = true;
    for (let i = 1; i <= n; i++) {
      let r = 0,
        c = 0;
      for (let j = 1; j <= n; j++)
        if (j !== i) {
          c += Math.abs(a[j][i]);
          r += Math.abs(a[i][j]);
        }
      if (c && r) {
        let g = r / RADIX,
          f = 1;
        const s = c + r;
        while (c < g) {
          f *= RADIX;
          c *= sqrdx;
        }
        g = r * RADIX;
        while (c > g) {
          f /= RADIX;
          c /= sqrdx;
        }
        if ((c + r) / f < 0.95 * s) {
          last = false;
          g = 1 / f;
          for (let j = 1; j <= n; j++) a[i][j] *= g;
          for (let j = 1; j <= n; j++) a[j][i] *= f;
        }
      }
    }
  }
}

// reduction to upper Hessenberg form by Gaussian elimination with pivoting (similarity transformations)
function hessenberg(a: number[][], n: number) {
  for (let m = 2; m < n; m++) {
    let x = 0,
      i = m;
    for (let j = m; j <= n; j++)
      if (Math.abs(a[j][m - 1]) > Math.abs(x)) {
        x = a[j][m - 1];
        i = j;
      }
    if (i !== m) {
      for (let j = m - 1; j <= n; j++) [a[i][j], a[m][j]] = [a[m][j], a[i][j]];
      for (let j = 1; j <= n; j++) [a[j][i], a[j][m]] = [a[j][m], a[j][i]];
    }
    if (x)
      for (i = m + 1; i <= n; i++) {
        let y = a[i][m - 1];
        if (y !== 0) {
          y /= x;
          a[i][m - 1] = y;
          for (let j = m; j <= n; j++) a[i][j] -= y * a[m][j];
          for (let j = 1; j <= n; j++) a[j][m] += y * a[j][i];
        }
      }
  }
}

const sign = (a: number, b: number) => (b >= 0 ? Math.abs(a) : -Math.abs(a));

// the start of a double QR step with the Francis shifts x, y, w (the trailing 2 × 2 block) on rows l…nn of an upper
// Hessenberg matrix: the row m after two consecutive small subdiagonal elements, and the first column (p, q, r) of the
// shifted matrix there
function francisStart(a: number[][], l: number, nn: number, x: number, y: number, w: number) {
  let m: number,
    p = 0,
    q = 0,
    r = 0;
  for (m = nn - 2; m >= l; m--) {
    const z = a[m][m];
    r = x - z;
    const s0 = y - z;
    p = (r * s0 - w) / a[m + 1][m] + a[m][m + 1];
    q = a[m + 1][m + 1] - z - r - s0;
    r = a[m + 2][m + 1];
    const s = Math.abs(p) + Math.abs(q) + Math.abs(r);
    p /= s;
    q /= s;
    r /= s;
    if (m === l) break;
    const u = Math.abs(a[m][m - 1]) * (Math.abs(q) + Math.abs(r)),
      v = Math.abs(p) * (Math.abs(a[m - 1][m - 1]) + Math.abs(z) + Math.abs(a[m + 1][m + 1]));
    if (u + v === v) break;
  }
  return { m, p, q, r };
}

// one double QR step with the Francis shifts x, y, w on rows l…nn of an upper Hessenberg matrix, from its start
// (francisStart): the bulge chased down by Householder reflections of size 3 on rows l…nn and columns m…nn
function francisStep(a: number[][], l: number, nn: number, x: number, y: number, w: number) {
  const start = francisStart(a, l, nn, x, y, w),
    m = start.m;
  let { p, q, r } = start,
    z: number;
  for (let i = m + 2; i <= nn; i++) {
    a[i][i - 2] = 0;
    if (i !== m + 2) a[i][i - 3] = 0;
  }
  for (let k = m; k <= nn - 1; k++) {
    if (k !== m) {
      p = a[k][k - 1];
      q = a[k + 1][k - 1];
      r = 0;
      if (k !== nn - 1) r = a[k + 2][k - 1];
      if ((x = Math.abs(p) + Math.abs(q) + Math.abs(r)) !== 0) {
        p /= x;
        q /= x;
        r /= x;
      }
    }
    const s = sign(Math.sqrt(p * p + q * q + r * r), p);
    if (s === 0) continue;
    if (k === m) {
      if (l !== m) a[k][k - 1] = -a[k][k - 1];
    } else a[k][k - 1] = -s * x;
    p += s;
    x = p / s;
    y = q / s;
    z = r / s;
    q /= p;
    r /= p;
    reflectRows(a, k, nn, q, r, x, y, z);
    reflectColumns(a, k, l, nn, q, r, x, y, z);
  }
}
// the reflection of the step on the rows k…k + 2 (columns k…nn)
function reflectRows(a: number[][], k: number, nn: number, q: number, r: number, x: number, y: number, z: number) {
  for (let j = k; j <= nn; j++) {
    let p = a[k][j] + q * a[k + 1][j];
    if (k !== nn - 1) {
      p += r * a[k + 2][j];
      a[k + 2][j] -= p * z;
    }
    a[k + 1][j] -= p * y;
    a[k][j] -= p * x;
  }
}
// the reflection of the step on the columns k…k + 2 (rows l…min(nn, k + 3))
function reflectColumns(
  a: number[][],
  k: number,
  l: number,
  nn: number,
  q: number,
  r: number,
  x: number,
  y: number,
  z: number,
) {
  const mmin = nn < k + 3 ? nn : k + 3;
  for (let i = l; i <= mmin; i++) {
    let p = x * a[i][k] + y * a[i][k + 1];
    if (k !== nn - 1) {
      p += z * a[i][k + 2];
      a[i][k + 2] -= p * r;
    }
    a[i][k + 1] -= p * q;
    a[i][k] -= p;
  }
}

// the eigenvalues of an upper Hessenberg matrix by the QR algorithm with Francis double shifts
function hqr(a: number[][], n: number, wr: number[], wi: number[]) {
  let anorm = 0;
  for (let i = 1; i <= n; i++) for (let j = Math.max(i - 1, 1); j <= n; j++) anorm += Math.abs(a[i][j]);
  let nn = n,
    t = 0;
  while (nn >= 1) {
    let its = 0,
      l: number;
    do {
      // look for a single small subdiagonal element
      for (l = nn; l >= 2; l--) {
        let s = Math.abs(a[l - 1][l - 1]) + Math.abs(a[l][l]);
        if (s === 0) s = anorm;
        if (Math.abs(a[l][l - 1]) + s === s) {
          a[l][l - 1] = 0;
          break;
        }
      }
      let x = a[nn][nn];
      if (l === nn) {
        // one root found
        wr[nn] = x + t;
        wi[nn--] = 0;
      } else {
        let y = a[nn - 1][nn - 1],
          w = a[nn][nn - 1] * a[nn - 1][nn];
        if (l === nn - 1) {
          // two roots found
          const p = 0.5 * (y - x),
            q = p * p + w;
          let z = Math.sqrt(Math.abs(q));
          x += t;
          if (q >= 0) {
            z = p + sign(z, p);
            wr[nn - 1] = wr[nn] = x + z;
            if (z) wr[nn] = x - w / z;
            wi[nn - 1] = wi[nn] = 0;
          } else {
            wr[nn - 1] = wr[nn] = x + p;
            wi[nn - 1] = -(wi[nn] = z);
          }
          nn -= 2;
        } else {
          // no roots found yet: continue the iteration
          if (its === 60) throw new Error('the eigenvalues did not converge');
          if (its === 10 || its === 20) {
            // exceptional shift
            t += x;
            for (let i = 1; i <= nn; i++) a[i][i] -= x;
            const s = Math.abs(a[nn][nn - 1]) + Math.abs(a[nn - 1][nn - 2]);
            y = x = 0.75 * s;
            w = -0.4375 * s * s;
          }
          ++its;
          francisStep(a, l, nn, x, y, w);
        }
      }
    } while (l < nn - 1);
  }
}

/** An eigenvector of a real eigenvalue lam (unit length, its largest element positive), by inverse iteration with a
 *  small shift; for a repeated eigenvalue, one vector of its eigenspace */
export function eigenvector(A: Mat, lam: number): Vec {
  const n = rows(A),
    base = 1e-9 * (norm1(A) + Math.abs(lam) + 1);
  let v: Vec = [];
  // a larger shift when the shifted matrix is still singular in floating point (a repeated eigenvalue)
  for (const delta of [base, base * 1e3, base * 1e6]) {
    const M = A.map((r, i) => r.map((x, j) => x - (i === j ? lam + delta : 0)));
    v = Array.from({ length: n }, (_, i) => 1 + i / n);
    try {
      for (let k = 0; k < 4; k++) {
        v = solve(
          M,
          v.map(x => [x]),
        ).map(r => r[0]);
        const len = Math.hypot(...v);
        v = v.map(x => x / len);
      }
      break;
    } catch {
      continue;
    }
  }
  const big = v.reduce((b, x) => (Math.abs(x) > Math.abs(b) ? x : b), 0);
  return v.map(x => (big < 0 ? -x : x) + 0);
}
