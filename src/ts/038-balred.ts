// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Balanced truncation =================
   For a stable system the controllability and observability Gramians P and Q give the Hankel singular values
   σᵢ = √λᵢ(PQ). The square-root method: P = LₚLₚᵀ, Q = L_qL_qᵀ (Cholesky), L_qᵀLₚ = U Σ Vᵀ; T = LₚVΣ^{-1/2} and
   T⁻¹ = Σ^{-1/2}UᵀL_qᵀ balance the realization. Keeping the first r states gives a stable model whose error is at
   most 2(σ_{r+1} + … + σ_n) in the H∞ norm. An unstable system is reduced in its stable part only (the unstable
   modes are kept). */
import { type Mat, mul, transpose, zeros, eig } from './030-matrix.ts';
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

/** The Hankel singular values of a stable system, decreasing */
export function hankelSV(G: SS): number[] {
  if (!isStable(G)) throw new Error('Hankel singular values: the system must be stable');
  if (!G.n) return [];
  const P = ctrbGramian(G.A, G.B),
    Q = obsvGramian(G.A, G.C);
  return eig(mul(P, Q))
    .map(z => Math.sqrt(Math.max(0, z.re)))
    .sort((a, b) => b - a);
}

/** The balanced truncation of a stable system to r states, with the Hankel singular values and the bound
 *  2 Σ_{i>r} σᵢ of the H∞ norm of the error */
export function balred(G: SS, r: number): { sys: SS; hsv: number[]; bound: number } {
  if (!isStable(G)) throw new Error('balanced truncation: the system must be stable');
  const n = G.n;
  if (r >= n) return { sys: G, hsv: hankelSV(G), bound: 0 };
  const Lp = cholPsd(ctrbGramian(G.A, G.B)),
    Lq = cholPsd(obsvGramian(G.A, G.C)),
    d = svd(mul(transpose(Lq), Lp)),
    k = Math.max(0, r);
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
  const Ar = mul(mul(Ti, G.A), T),
    Br = mul(Ti, G.B),
    Cr = mul(G.C, T);
  const bound = 2 * d.s.slice(k).reduce((s, x) => s + x, 0);
  return {
    sys: k ? ss(Ar, Br, Cr, G.D) : ss([], [], zeros(G.p, 0), G.D),
    hsv: d.s,
    bound,
  };
}
