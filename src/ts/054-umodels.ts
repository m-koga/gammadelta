// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The example plants with uncertain real parameters (LFTs) =================
   Each example plant that can have uncertain parameters writes its state-space model [[A, B], [C, D]] as an uncertain
   matrix (043-ulft.ts) from its physics, with each parameter p = p₀ + wδ (δ ∈ [−1, 1], w = p₀·pct/100) appearing once
   where it can, so that each parameter is one channel of Δ (a parameter in a denominator through uinv). A parameter
   whose percentage is 0 is the constant p₀. The structure of Δ follows from ublocks (in the order of the blocks). */
import type { SS } from './034-ss.ts';
import { type UMat, uadd, uconst, ugrid, uinv, umul, ureal, uscale, uss } from './043-ulft.ts';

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

/** The plant with its uncertain parameters as an LFT: the system with inputs [w; u] and outputs [z; y] (w = Δz) and
 *  the structure of Δ, or null when the plant has no uncertain model or no parameter is uncertain */
export function uplant(plant: string, p: Record<string, number>, pct: Pct) {
  if (!hasUModel(plant)) return null;
  const m = UMODELS[plant],
    r = uss(m.U(p, pct), m.n);
  return r.blocks.length ? (r as { sys: SS; blocks: typeof r.blocks; nw: number; nz: number }) : null;
}
