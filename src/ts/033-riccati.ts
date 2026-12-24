// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Lyapunov and Riccati equations =================
   - lyap(F, M): X with FᵀX + XF + M = 0, by the Kronecker product (the matrices are small: up to 20 states).
   - ric(A, R, Q): the stabilizing solution X of AᵀX + XA − XRX + Q = 0 (R and Q symmetric; R may be indefinite, as
     in the H∞ Riccati equations, where R = B₂B₂ᵀ − γ⁻²B₁B₁ᵀ). X is the stable invariant subspace of the Hamiltonian
     matrix H = [A −R; −Q −Aᵀ], found by its sign function (Newton's iteration with scaling by the determinant), then
     refined by Newton's method on the equation (each step a Lyapunov equation). There is no stabilizing solution
     when H has an eigenvalue on the imaginary axis; ric answers null then, or when the solution is not found. */
import { eig, eye, type Mat, mul, rows, scale, solve, sub, transpose, add } from './030-matrix.ts';

export const sym = (M: Mat): Mat => M.map((r, i) => r.map((x, j) => (x + M[j][i]) / 2));
export const normF = (M: Mat): number => Math.sqrt(M.reduce((s, r) => s + r.reduce((t, x) => t + x * x, 0), 0));
const finite = (M: Mat) => M.every(r => r.every(Number.isFinite));

/** log |det M| (Gaussian elimination with partial pivoting) */
function logAbsDet(M: Mat): number {
  const a = M.map(r => r.slice()),
    n = rows(a);
  let s = 0;
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(a[i][k]) > Math.abs(a[p][k])) p = i;
    if (a[p][k] === 0) return -Infinity;
    [a[k], a[p]] = [a[p], a[k]];
    s += Math.log(Math.abs(a[k][k]));
    for (let i = k + 1; i < n; i++) {
      const f = a[i][k] / a[k][k];
      for (let j = k; j < n; j++) a[i][j] -= f * a[k][j];
    }
  }
  return s;
}

/** The solution X of FᵀX + XF + M = 0 (symmetrized when M is symmetric); throws when there is no unique solution
 *  (two eigenvalues of F add up to zero) */
export function lyap(F: Mat, M: Mat): Mat {
  const n = rows(F),
    N = n * n,
    big: Mat = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  // the unknown X[i][j] is element i·n + j
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const r = i * n + j;
      for (let k = 0; k < n; k++) {
        big[r][k * n + j] += F[k][i];
        big[r][i * n + k] += F[k][j];
      }
    }
  const x = solve(
    big,
    M.flat().map(v => [-v]),
  );
  const X = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => x[i * n + j][0]));
  return M.every((r, i) => r.every((v, j) => v === M[j][i])) ? sym(X) : X;
}

/** The controllability Gramian W (A W + W Aᵀ + B Bᵀ = 0) and the observability Gramian (Aᵀ W + W A + Cᵀ C = 0) of a
 *  stable system */
export const ctrbGramian = (A: Mat, B: Mat): Mat => lyap(transpose(A), mul(B, transpose(B)));
export const obsvGramian = (A: Mat, C: Mat): Mat => lyap(A, mul(transpose(C), C));

/** The largest real part of the eigenvalues */
export const spectralAbscissa = (A: Mat): number => (rows(A) ? Math.max(...eig(A).map(z => z.re)) : -Infinity);

/** The residual AᵀX + XA − XRX + Q */
export const ricResidual = (A: Mat, R: Mat, Q: Mat, X: Mat): Mat =>
  add(sub(add(mul(transpose(A), X), mul(X, A)), mul(mul(X, R), X)), Q);

/** The stabilizing solution X of AᵀX + XA − XRX + Q = 0 (A − RX stable), or null when there is none or it is not
 *  found */
export function ric(A: Mat, R: Mat, Q: Mat): Mat | null {
  const n = rows(A);
  if (!n) return [];
  // a diagonal change of coordinates (powers of 2, so exact): Ã = D⁻¹AD, R̃ = D⁻¹RD⁻¹, Q̃ = DQD and X = D⁻¹X̃D⁻¹,
  // chosen so that row i of [Ã R̃] and column i of [Ã; Q̃] have about the same size
  const d = new Array<number>(n).fill(1);
  let At = A.map(r => r.slice()),
    Rt = R.map(r => r.slice()),
    Qt = Q.map(r => r.slice());
  for (let sweep = 0; sweep < 20; sweep++) {
    let changed = false;
    for (let i = 0; i < n; i++) {
      let r = 0,
        c = 0;
      for (let j = 0; j < n; j++) {
        if (j !== i) {
          r += Math.abs(At[i][j]);
          c += Math.abs(At[j][i]);
        }
        r += Math.abs(Rt[i][j]);
        c += Math.abs(Qt[j][i]);
      }
      if (!(r > 0 && c > 0)) continue;
      let f = 1;
      while (c * f * f < r / 4) f *= 2;
      while (c * f * f > r * 4) f /= 2;
      if (f === 1) continue;
      changed = true;
      d[i] *= f;
      // column i times f and row i divided by f (Ã); row and column i of R̃ divided, of Q̃ multiplied by f
      for (let j = 0; j < n; j++) {
        At[j][i] *= f;
        At[i][j] /= f;
        Rt[i][j] /= f;
        Rt[j][i] /= f;
        Qt[i][j] *= f;
        Qt[j][i] *= f;
      }
    }
    if (!changed) break;
  }
  // X̃ = s X̂ with s = √(‖Q̃‖/‖R̃‖) balances the two blocks (the eigenvalues do not change)
  const nR = normF(Rt),
    nQ = normF(Qt),
    s = nR > 0 && nQ > 0 ? Math.sqrt(nQ / nR) : 1;
  const Xh = ricBalanced(At, scale(Rt, s), scale(Qt, 1 / s));
  if (!Xh) return null;
  const X = Xh.map((r, i) => r.map((x, j) => (s * x) / (d[i] * d[j])));
  return ricChecked(A, R, Q, X);
}

// the final checks of a solution: residual and stability of A − RX
function ricChecked(A: Mat, R: Mat, Q: Mat, X: Mat): Mat | null {
  const big = Math.max(1, normF(X), normF(Q), normF(A) * normF(X), normF(X) * normF(R) * normF(X));
  if (normF(ricResidual(A, R, Q, X)) > 1e-6 * big) return null;
  if (spectralAbscissa(sub(A, mul(R, X))) >= 0) return null;
  return X;
}

// the solution for a balanced Hamiltonian matrix
function ricBalanced(A: Mat, R: Mat, Q: Mat): Mat | null {
  const n = rows(A);
  const H: Mat = [
    ...A.map((r, i) => [...r, ...R[i].map(x => -x)]),
    ...Q.map((r, i) => [...r.map(x => -x), ...A.map(row => -row[i])]),
  ];
  // an eigenvalue of H on the imaginary axis: no stabilizing solution
  const scaleH = Math.max(1, normF(H));
  if (eig(H).some(z => Math.abs(z.re) < 1e-9 * scaleH)) return null;
  // the sign function of H
  let Z = H;
  for (let it = 0; it < 100; it++) {
    let Zi: Mat;
    try {
      Zi = solve(Z, eye(2 * n));
    } catch {
      return null;
    }
    const ld = logAbsDet(Z),
      c = Number.isFinite(ld) ? Math.exp(-ld / (2 * n)) : 1,
      next = scale(add(scale(Z, c), scale(Zi, 1 / c)), 0.5);
    if (!finite(next)) return null;
    const d = normF(sub(next, Z)) / Math.max(1, normF(next));
    Z = next;
    if (d < 1e-13) break;
  }
  // [W12; W22 + I] X = −[W11 + I; W21], solved in the least-squares sense
  const W = (i0: number, j0: number) => Z.slice(i0, i0 + n).map(r => r.slice(j0, j0 + n)),
    I = eye(n),
    M = [...W(0, n), ...add(W(n, n), I)],
    Nn = [...scale(add(W(0, 0), I), -1), ...scale(W(n, 0), -1)],
    Mt = transpose(M);
  let X: Mat;
  try {
    X = sym(solve(mul(Mt, M), mul(Mt, Nn)));
  } catch {
    return null;
  }
  if (!finite(X)) return null;
  // Newton's method: (A − RX)ᵀ X⁺ + X⁺ (A − RX) + X R X + Q = 0
  for (let k = 0; k < 3; k++) {
    const F = sub(A, mul(R, X));
    if (spectralAbscissa(F) >= 0) break;
    let next: Mat;
    try {
      next = sym(lyap(F, add(mul(mul(X, R), X), Q)));
    } catch {
      break;
    }
    if (!finite(next)) break;
    const d = normF(sub(next, X)) / Math.max(1, normF(next));
    X = next;
    if (d < 1e-15) break;
  }
  return X;
}

/** The stabilizing solution of AᵀX + XA − X B R⁻¹ Bᵀ X + Q = 0 (the LQR), or null */
export const care = (A: Mat, B: Mat, Q: Mat, R: Mat): Mat | null =>
  ric(A, mul(mul(B, solve(R, eye(rows(R)))), transpose(B)), Q);

/** The smallest eigenvalue of a symmetric matrix */
export const minEig = (X: Mat): number => (rows(X) ? Math.min(...eig(sym(X)).map(z => z.re)) : 0);
