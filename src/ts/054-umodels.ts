// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The example plants with uncertain real parameters (LFTs) =================
   Each example plant that can have uncertain parameters writes its state-space model [[A, B], [C, D]] as an uncertain
   matrix (043-ulft.ts) from its physics, with each parameter p = p₀ + wδ (δ ∈ [−1, 1], w = p₀·pct/100) appearing once
   where it can, so that each parameter is one channel of Δ (a parameter in a denominator through uinv). A parameter
   whose percentage is 0 is the constant p₀. The structure of Δ follows from ublocks (in the order of the blocks). */
import type { SS } from './034-ss.ts';
import { type UBlock, type UMat, uadd, uconst, ugrid, uinv, umul, ureal, uscale, uss } from './043-ulft.ts';

/** The relative ranges of the parameters (%, 0: certain), by key */
type Pct = Record<string, number>;
/** A parameter as an uncertain number: p₀ + wδ with w = |p₀|·pct/100, or the constant p₀ */
const upar = (key: string, p: Record<string, number>, pct: Pct): UMat => {
  const w = (Math.abs(p[key]) * (pct[key] ?? 0)) / 100;
  return w > 0 ? ureal(key, p[key], w) : uconst([[p[key]]]);
};

// the two-inertia system as its physics: the torque of the shaft τ = c(ω_M − ω_L) + kθ written once,
// J_M ω̇_M = u − τ − d_M ω_M, J_L ω̇_L = τ − d_L ω_L, θ̇ = ω_M − ω_L; states (ω_M, ω_L, θ), the row of the output
function twoInertia(p: Record<string, number>, pct: Pct, out: 'motor' | 'load'): UMat {
  const [JM, JL, k, c, dM, dL] = ['JM', 'JL', 'k', 'c', 'dM', 'dL'].map(key => upar(key, p, pct)),
    tau = uadd(umul(c, uconst([[1, -1, 0, 0]])), umul(k, uconst([[0, 0, 1, 0]]))),
    // J_M ω̇_M = u − τ − d_M ω_M
    row1 = umul(uinv(JM), uadd(uadd(uconst([[0, 0, 0, 1]]), uscale(tau, -1)), umul(dM, uconst([[-1, 0, 0, 0]])))),
    // J_L ω̇_L = τ − d_L ω_L
    row2 = umul(uinv(JL), uadd(tau, umul(dL, uconst([[0, -1, 0, 0]])))),
    y = out === 'motor' ? [1, 0, 0, 0] : [0, 1, 0, 0];
  return ugrid([[row1], [row2], [uconst([[1, -1, 0, 0]])], [uconst([y])]]);
}

// the mass-spring-damper: m ÿ = u − c ẏ − k y; states (y, ẏ)
function msd(p: Record<string, number>, pct: Pct): UMat {
  const [m, c, k] = ['m', 'c', 'k'].map(key => upar(key, p, pct)),
    force = uadd(uadd(uconst([[0, 0, 1]]), umul(k, uconst([[-1, 0, 0]]))), umul(c, uconst([[0, -1, 0]])));
  return ugrid([[uconst([[0, 1, 0]])], [umul(uinv(m), force)], [uconst([[1, 0, 0]])]]);
}

// the first-order lag K/(Ts + 1): T ẋ = −x + u, y = K x
function lag(p: Record<string, number>, pct: Pct): UMat {
  const [K, Tc] = ['K', 'T'].map(key => upar(key, p, pct));
  return ugrid([[umul(uinv(Tc), uconst([[-1, 1]]))], [umul(K, uconst([[1, 0]]))]]);
}

/** The example plants that can have uncertain parameters: their uncertain [[A, B], [C, D]] and the number of states */
const UMODELS: Record<string, { n: number; U: (p: Record<string, number>, pct: Pct) => UMat }> = {
  twoMotor: { n: 3, U: (p, pct) => twoInertia(p, pct, 'motor') },
  twoLoad: { n: 3, U: (p, pct) => twoInertia(p, pct, 'load') },
  msd: { n: 2, U: msd },
  lag: { n: 1, U: lag },
};

/** Whether an example plant can have uncertain parameters */
export const hasUModel = (plant: string) => Object.hasOwn(UMODELS, plant);

/** The block of the dynamics left out of the model at the input of the plant, G(I + W_I Δ_I) with ‖Δ_I‖∞ ≤ 1: a full
 *  complex block, after the real parameters */
const UNMODELLED: UBlock = { name: 'WI', kind: 'full', rows: 1, cols: 1 };

/** The plant of uncertain parameters (inputs [w; u], outputs [z; y], q channels of Δ) with the uncertainty W_I Δ_I
 *  at its input: the input of the plant u + w_I, and z_I = W_I u (single loops) */
function withInputUncertainty(P: SS, q: number, WI: SS): SS {
  const n = P.n,
    nw = WI.n,
    N = n + nw,
    A = Array.from({ length: N }, () => new Array<number>(N).fill(0)),
    B = Array.from({ length: N }, () => new Array<number>(q + 2).fill(0)),
    C = Array.from({ length: q + 2 }, () => new Array<number>(N).fill(0)),
    D = Array.from({ length: q + 2 }, () => new Array<number>(q + 2).fill(0));
  // the columns of the new inputs [w; w_I; u] in P's inputs [w; u]: w_I and u both enter through u (column q)
  const from = (j: number) => (j < q ? j : q),
    rowOf = (i: number) => (i < q ? i : i + 1);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) A[i][j] = P.A[i][j];
    for (let j = 0; j < q + 2; j++) B[i][j] = P.B[i][from(j)];
  }
  for (let i = 0; i < nw; i++) {
    for (let j = 0; j < nw; j++) A[n + i][n + j] = WI.A[i][j];
    B[n + i][q + 1] = WI.B[i][0];
  }
  for (let i = 0; i < q + 1; i++) {
    for (let j = 0; j < n; j++) C[rowOf(i)][j] = P.C[i][j];
    for (let j = 0; j < q + 2; j++) D[rowOf(i)][j] = P.D[i][from(j)];
  }
  // z_I = W_I u
  for (let j = 0; j < nw; j++) C[q][n + j] = WI.C[0][j];
  D[q][q + 1] = WI.D[0][0];
  return { A, B, C, D, n: N, m: q + 2, p: q + 2 };
}

/** The plant with its uncertain parameters as an LFT, with the uncertainty W_I Δ_I at its input when WI is given:
 *  the system with inputs [w; u] and outputs [z; y] (w = Δz) and the structure of Δ (the real parameters, then the
 *  full block), or null when the plant has no uncertain model or there is no uncertainty */
export function uplant(plant: string, p: Record<string, number>, pct: Pct, WI: SS | null = null) {
  if (!hasUModel(plant)) return null;
  const m = UMODELS[plant],
    r = uss(m.U(p, pct), m.n),
    q = r.blocks.reduce((t, b) => t + b.rows, 0);
  if (WI) return { sys: withInputUncertainty(r.sys, q, WI), blocks: [...r.blocks, UNMODELLED] };
  return r.blocks.length ? { sys: r.sys, blocks: r.blocks } : null;
}
