// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The stability margin of real parameters =================
   For a structure of real scalar blocks only, μ of M(jω) is zero at almost every frequency: it is not zero only at
   the frequencies where some parameters within the box put a closed-loop pole on the imaginary axis. The lower bound
   of μ on a grid of frequencies therefore misses the peak, and the peak is found in the time domain instead:
   - For a direction d of the parameters (the largest |d_i| = 1), the closed loop of M(s) and Δ = t·diag(d),
         A(t) = A + B_w Δ (I − D_zw Δ)⁻¹ C_z,
     is stable for small t (M is stable). The least t at which it stops being stable (a pole reaches the axis, or
     I − D_zw Δ becomes singular, a pole leaving through infinity) is found by a scan and bisection.
   - The least t over the directions (the vertices of the box when there are at most 10 parameters, then sweeps of
     each parameter over a grid) gives the margin k_m = t_min and the lower bound 1/k_m of the peak of μ: the
     parameters t_min·d are a worst combination, with a closed-loop pole at ±jω_c (ω_c the crossing frequency). */
import { add, eig, eye, type Mat, mul, solve, sub } from './030-matrix.ts';
import type { SS } from './034-ss.ts';
import type { UBlock } from './043-ulft.ts';

/** Δ of a structure of real scalar blocks for a value of each block */
const deltaOfValues = (blocks: UBlock[], v: number[]): Mat => {
  const d = blocks.flatMap((b, i) => new Array<number>(b.rows).fill(v[i]));
  return d.map((x, i) => d.map((_, j) => (i === j ? x : 0)));
};

/** The closed loop of M(s) (inputs [w; …], outputs [z; …]; nw = nz = the size of Δ) and a constant Δ: its A, or
 *  null when I − D_zw Δ is singular */
function closedA(M: SS, D: Mat): Mat | null {
  const q = D.length,
    Bw = M.B.map(r => r.slice(0, q)),
    Cz = M.C.slice(0, q),
    Dzw = M.D.slice(0, q).map(r => r.slice(0, q));
  try {
    return add(M.A, mul(Bw, mul(D, solve(sub(eye(q), mul(Dzw, D)), Cz))));
  } catch {
    return null;
  }
}

/** The largest real part of the poles of the closed loop for parameters v (Infinity when it is not well posed),
 *  and the imaginary part of that pole */
function abscissa(M: SS, blocks: UBlock[], v: number[]): { re: number; im: number } {
  const A = closedA(M, deltaOfValues(blocks, v));
  if (!A) return { re: Infinity, im: Infinity };
  if (!A.length) return { re: -Infinity, im: 0 };
  try {
    return eig(A).reduce((p, z) => (z.re > p.re ? z : p), { re: -Infinity, im: 0 });
  } catch {
    return { re: Infinity, im: 0 };
  }
}

/** The least t ≤ tMax with the closed loop not stable for parameters t·d, or Infinity, and the crossing frequency */
function leastT(M: SS, blocks: UBlock[], d: number[], tMax: number): { t: number; freq: number } {
  const at = (t: number) =>
    abscissa(
      M,
      blocks,
      d.map(x => x * t),
    );
  // a geometric scan from 10⁻³ to tMax, then bisection in the first interval where the loop stops being stable
  let lo = 0;
  for (let k = 0; k <= 60; k++) {
    const t = 1e-3 * (tMax / 1e-3) ** (k / 60);
    if (at(t).re >= 0) {
      let hi = t;
      for (let i = 0; i < 60 && hi - lo > 1e-12 * hi; i++) {
        const m = (lo + hi) / 2;
        if (at(m).re >= 0) hi = m;
        else lo = m;
      }
      const z = at(hi);
      return { t: hi, freq: Number.isFinite(z.im) ? Math.abs(z.im) : Infinity };
    }
    lo = t;
  }
  return { t: Infinity, freq: 0 };
}

/** The stability margin of the real parameters of a stable M(s) (blocks all real scalars): the least scaling k_m of
 *  the box that holds a destabilizing combination (Infinity when none up to tMax), 1/k_m (a lower bound of the peak
 *  of μ), the worst values of the parameters δ_i (|δ_i| ≤ k_m), and the frequency of the pole on the axis */
export function paramMargin(M: SS, blocks: UBlock[], tMax = 1e3) {
  if (blocks.some(b => b.kind !== 'real')) throw new Error('paramMargin: the blocks must be real scalars');
  const nb = blocks.length;
  let best = { t: Infinity, freq: 0, d: new Array<number>(nb).fill(0) };
  const tryD = (d: number[]) => {
    const r = leastT(M, blocks, d, Math.min(tMax, best.t));
    if (r.t < best.t) best = { t: r.t, freq: r.freq, d: d.slice() };
  };
  if (nb <= 10) for (let mask = 0; mask < 1 << nb; mask++) tryD(blocks.map((_, i) => (mask & (1 << i) ? 1 : -1)));
  else blocks.forEach((_, i) => [1, -1].forEach(s => tryD(blocks.map((__, j) => (i === j ? s : 0)))));
  // sweeps of each parameter over a grid, the others kept (the worst combination need not be a vertex)
  for (let sweep = 0; sweep < 2 && Number.isFinite(best.t); sweep++)
    for (let i = 0; i < nb; i++) {
      const base = best.d.slice();
      for (let g = 0; g <= 20; g++) {
        const d = base.slice();
        d[i] = -1 + g / 10;
        if (d.some(x => Math.abs(x) === 1)) tryD(d);
      }
    }
  return {
    margin: best.t,
    muLower: Number.isFinite(best.t) ? 1 / best.t : 0,
    values: Object.fromEntries(blocks.map((b, i) => [b.name, best.d[i] * best.t])),
    freq: best.freq,
  };
}
