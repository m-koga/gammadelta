// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Time response =================
   The step response of a continuous system, exact at the sample times: with a zero-order hold of the (constant)
   input, x[k+1] = Φ x[k] + Γ u, where exp([[A, B], [0, 0]] h) = [[Φ, Γ], [0, I]]. */
import { expm, type Mat } from './030-matrix.ts';
import type { SS } from './034-ss.ts';

/** The response of every output to a unit step at input j, at N + 1 times from 0 to tEnd */
export function stepResponse(G: SS, tEnd: number, N = 500, j = 0): { t: number[]; y: number[][] } {
  const { n, p } = G,
    h = tEnd / N,
    t = Array.from({ length: N + 1 }, (_, k) => k * h);
  if (!n) return { t, y: Array.from({ length: p }, (_, i) => t.map(() => G.D[i][j])) };
  const M: Mat = Array.from({ length: n + 1 }, (_, i) =>
      Array.from({ length: n + 1 }, (_, k) => (i < n ? (k < n ? G.A[i][k] : G.B[i][j]) * h : 0)),
    ),
    E = expm(M);
  let x = new Array<number>(n).fill(0);
  const y = Array.from({ length: p }, () => new Array<number>(N + 1).fill(0));
  for (let k = 0; k <= N; k++) {
    for (let i = 0; i < p; i++) {
      let s = G.D[i][j];
      for (let l = 0; l < n; l++) s += G.C[i][l] * x[l];
      y[i][k] = s;
    }
    x = x.map((_, i) => {
      let s = E[i][n];
      for (let l = 0; l < n; l++) s += E[i][l] * x[l];
      return s;
    });
  }
  return { t, y };
}

/** The zero-order-hold discretization of a system for the step h: x[k+1] = Φ x[k] + Γ u[k] */
export function zoh(G: SS, h: number): { Phi: Mat; Gam: Mat } {
  const { n, m } = G,
    M: Mat = Array.from({ length: n + m }, (_, i) =>
      Array.from({ length: n + m }, (_, k) => (i < n ? (k < n ? G.A[i][k] : G.B[i][k - n]) * h : 0)),
    ),
    E = expm(M);
  return { Phi: E.slice(0, n).map(r => r.slice(0, n)), Gam: E.slice(0, n).map(r => r.slice(n)) };
}
const mv = (M: Mat, x: number[]) => M.map(r => r.reduce((s, a, i) => s + a * x[i], 0));

/** The step response of the loop of a single-input single-output plant G and controller K (u = K e, e = r − y) with
 *  the reference r through the prefilter F (null: none) and the control input limited to |u| ≤ umax: the plant and
 *  the controller are held over each step h = tEnd/N (the controller with the error at the start of the step, the
 *  plant with the limited input). A response that grows beyond 10⁶ is stopped there (diverged: true). */
export function saturatedStep(
  G: SS,
  K: SS,
  F: SS | null,
  tEnd: number,
  N: number,
  umax: number,
): { t: number[]; y: number[]; u: number[]; diverged: boolean } {
  const h = tEnd / N,
    t = Array.from({ length: N + 1 }, (_, k) => k * h),
    dg = zoh(G, h),
    dk = zoh(K, h),
    df = F ? zoh(F, h) : null;
  let xg = new Array<number>(G.n).fill(0),
    xk = new Array<number>(K.n).fill(0),
    xf = new Array<number>(F ? F.n : 0).fill(0),
    uPrev = 0,
    diverged = false;
  const y = new Array<number>(N + 1).fill(NaN),
    u = new Array<number>(N + 1).fill(NaN);
  for (let k = 0; k <= N; k++) {
    const r = F ? mv(F.C, xf)[0] + F.D[0][0] : 1,
      // a plant with a direct term takes the input of the previous step (no algebraic loop)
      yk = (G.n ? mv(G.C, xg)[0] : 0) + G.D[0][0] * uPrev,
      e = r - yk,
      v = (K.n ? mv(K.C, xk)[0] : 0) + K.D[0][0] * e,
      uk = Math.max(-umax, Math.min(umax, v));
    if (!Number.isFinite(yk) || Math.abs(yk) > 1e6) {
      diverged = true;
      break;
    }
    y[k] = yk;
    u[k] = uk;
    uPrev = uk;
    xg = mv(dg.Phi, xg).map((x, i) => x + dg.Gam[i][0] * uk);
    xk = mv(dk.Phi, xk).map((x, i) => x + dk.Gam[i][0] * e);
    if (df && F) xf = mv(df.Phi, xf).map((x, i) => x + df.Gam[i][0]);
  }
  return { t, y, u, diverged };
}
