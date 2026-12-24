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
