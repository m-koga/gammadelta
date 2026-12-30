// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Balanced truncation =================
   For a stable system the controllability and observability Gramians P and Q give the Hankel singular values
   σᵢ = √λᵢ(PQ). The square-root method: P = LₚLₚᵀ, Q = L_qL_qᵀ (Cholesky), L_qᵀLₚ = U Σ Vᵀ; T = LₚVΣ^{-1/2} and
   T⁻¹ = Σ^{-1/2}UᵀL_qᵀ balance the realization. Keeping the first r states gives a stable model whose error is at
   most 2(σ_{r+1} + … + σ_n) in the H∞ norm. An unstable system is reduced in its stable part only (the unstable
   modes are kept). */
import { type Mat, mul, transpose, zeros } from './030-matrix.ts';
import { svd } from './032-svd.ts';
import { ctrbGramian, obsvGramian, sym } from './033-riccati.ts';
import { chol } from './036-hinf.ts';
import { type SS, ss } from './034-ss.ts';
import { isStable } from './035-norms.ts';

// the Cholesky factor of a positive semidefinite matrix, with a small shift when it is singular
function cholPsd(M: Mat): Mat {
  const big = Math.max(1e-300, ...M.map((r, i) => Math.abs(r[i])));
  for (let k = 0; k < 8; k++) {
    const eps = k ? big * 1e-14 * 10 ** (2 * k) : 0,
      L = chol(M.map((r, i) => r.map((x, j) => x + (i === j ? eps : 0))));
    if (L) return L;
  }
  // from the eigen-decomposition: M = V Λ Vᵀ, L = V Λ^{1/2} (not triangular, which the method does not need)
  const d = svd(sym(M));
  return d.U.map(r => r.map((x, j) => x * Math.sqrt(Math.max(0, d.s[j]))));
}

/** The diagonal d of a similarity x = D x̃ (D = diag d) that makes the rows and columns of D⁻¹AD of comparable norms
 *  (powers of 2, as the balancing before eigenvalues) */
export function balanceDiag(A0: Mat): number[] {
  const n = A0.length,
    d = new Array<number>(n).fill(1),
    A = A0.map(r => r.slice());
  for (let it = 0; it < 50; it++) {
    let done = true;
    for (let i = 0; i < n; i++) {
      let c = 0,
        r = 0;
      for (let j = 0; j < n; j++)
        if (j !== i) {
          c += Math.abs(A[j][i]);
          r += Math.abs(A[i][j]);
        }
      if (!c || !r) continue;
      let f = 1;
      const s = c + r;
      while (c < r / 2) {
        c *= 2;
        r /= 2;
        f *= 2;
      }
      while (c > r * 2) {
        c /= 2;
        r *= 2;
        f /= 2;
      }
      if ((c + r) / f < 0.95 * s) {
        done = false;
        d[i] *= f;
        for (let j = 0; j < n; j++) {
          A[i][j] /= f;
          A[j][i] *= f;
        }
      }
    }
    if (done) break;
  }
  return d;
}

/** The realization balanced by the diagonal similarity of balanceDiag: the Gramians of a system with poles far apart
 *  are then computed accurately; the transfer function and the Hankel singular values do not change */
export function scaleRealization(G: SS): SS {
  const d = balanceDiag(G.A),
    A = G.A.map((r, i) => r.map((x, j) => (x * d[j]) / d[i]));
  return ss(
    A,
    G.B.map((r, i) => r.map(x => x / d[i])),
    G.C.map(r => r.map((x, j) => x * d[j])),
    G.D,
  );
}

/** The balanced realization of a stable system of full order (equal, diagonal Gramians: the Hankel singular values),
 *  for numerical work on the realization rather than for reduction; null when the system is unstable or nearly not
 *  minimal (the smallest Hankel singular value below 10⁻¹² of the largest), where the transformation is ill-conditioned */
export function balancedRealization(G0: SS): SS | null {
  if (!G0.n || !isStable(G0)) return null;
  const G = scaleRealization(G0),
    Lp = cholPsd(ctrbGramian(G.A, G.B)),
    Lq = cholPsd(obsvGramian(G.A, G.C)),
    d = svd(mul(transpose(Lq), Lp));
  if (!(d.s[d.s.length - 1] > 1e-12 * d.s[0])) return null;
  const isq = d.s.map(x => 1 / Math.sqrt(x)),
    T = mul(
      Lp,
      d.V.map(row => row.map((x, j) => x * isq[j])),
    ),
    Ti = mul(
      transpose(d.U).map((row, i) => row.map(x => x * isq[i])),
      transpose(Lq),
    );
  return ss(mul(mul(Ti, G.A), T), mul(Ti, G.B), mul(G.C, T), G.D);
}

/** The Hankel singular values of a stable system, decreasing */
export function hankelSV(G0: SS): number[] {
  if (!isStable(G0)) throw new Error('Hankel singular values: the system must be stable');
  if (!G0.n) return [];
  // the singular values of L_qᵀ L_p (P = L_p L_pᵀ, Q = L_q L_qᵀ): more accurate than √λ(PQ) when the values are far
  // apart
  const G = scaleRealization(G0);
  return svd(mul(transpose(cholPsd(obsvGramian(G.A, G.C))), cholPsd(ctrbGramian(G.A, G.B)))).s.slice();
}

/** The truncation to r states of the realization of G balanced for the Gramians P and Q (equal and diagonal after
 *  the change of coordinates), with the values σᵢ = √λᵢ(PQ), decreasing */
export function truncateBalanced(G: SS, P: Mat, Q: Mat, r: number): { sys: SS; sv: number[] } {
  const Lp = cholPsd(P),
    Lq = cholPsd(Q),
    d = svd(mul(transpose(Lq), Lp)),
    k = Math.max(0, Math.min(r, G.n));
  const isq = d.s.slice(0, k).map(s => 1 / Math.sqrt(s)),
    T = mul(
      Lp,
      d.V.map(row => row.slice(0, k).map((x, j) => x * isq[j])),
    ),
    Ti = mul(
      transpose(d.U)
        .slice(0, k)
        .map((row, i) => row.map(x => x * isq[i])),
      transpose(Lq),
    );
  return {
    sys: k ? ss(mul(mul(Ti, G.A), T), mul(Ti, G.B), mul(G.C, T), G.D) : ss([], [], zeros(G.p, 0), G.D),
    sv: d.s,
  };
}

/** The balanced truncation of a stable system to r states, with the Hankel singular values and the bound
 *  2 Σ_{i>r} σᵢ of the H∞ norm of the error */
export function balred(G0: SS, r: number): { sys: SS; hsv: number[]; bound: number } {
  if (!isStable(G0)) throw new Error('balanced truncation: the system must be stable');
  const G = scaleRealization(G0);
  if (r >= G.n) return { sys: G, hsv: hankelSV(G), bound: 0 };
  const k = Math.max(0, r),
    t = truncateBalanced(G, ctrbGramian(G.A, G.B), obsvGramian(G.A, G.C), k);
  return { sys: t.sys, hsv: t.sv, bound: 2 * t.sv.slice(k).reduce((s, x) => s + x, 0) };
}
