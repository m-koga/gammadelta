// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Fitting a magnitude with a rational function =================
   The D step of D–K iteration needs, for each block, a stable and minimum-phase transfer function D(s) whose
   magnitude |D(jω)| follows the scaling d(ω) found at each frequency (so that D(s) and D(s)⁻¹ are both stable).
   - The model of order n is D(s) = k ∏(s + z_i) / ∏(s + p_i) with real z_i, p_i > 0 (real zeros and poles: the
     scalings of μ are smooth functions of ω), so that log|D(jω)| = log k + Σ ½ log(ω² + z_i²) − Σ ½ log(ω² + p_i²).
   - The parameters log k, log z_i, log p_i (positive by construction) minimize Σ v_k (log|D(jω_k)| − log d_k)² (v_k
     the weights given, as the values of μ: the scalings matter where μ is large) by Levenberg–Marquardt with the
     exact Jacobian, from several starts (the zeros and poles spread over the range of the data in the orders that the
     data suggest); the best fit is kept. The zeros and poles stay within the range of the frequencies, so
     that a D(s) whose magnitude keeps falling (or rising) does not put a zero (or pole) far away, which would make
     D(s)⁻¹ needlessly fast. Order 0 is the constant exp(weighted mean of log d). */
import { solve } from './030-matrix.ts';
import { type SS, tf } from './034-ss.ts';

/** The fit: the gain, zeros and poles (D(s) = k ∏(s + z)/∏(s + p)), the root-mean-square error of log|D|, and D(s)
 *  and D(s)⁻¹ as systems */
export interface DFit {
  k: number;
  zeros: number[];
  poles: number[];
  rmsLog: number;
  sys: SS;
  inv: SS;
}

// the coefficients of ∏(s + r_i), highest power first
const polyOf = (roots: number[]): number[] =>
  roots.reduce((p, r) => [...p, 0].map((c, i) => c + (i > 0 ? r * p[i - 1] : 0)), [1]);

/** The rational function of the parameters [log k, log z…, log p…] */
function systems(k: number, z: number[], p: number[]): { sys: SS; inv: SS } {
  const num = polyOf(z).map(c => c * k),
    den = polyOf(p);
  return {
    sys: tf(num, den),
    inv: tf(
      den.map(c => c / k),
      polyOf(z),
    ),
  };
}

/** Fits |D(jω)| to d (positive) at the frequencies w (positive) with a function of the given order */
export function dfit(w: number[], d: number[], order: number, weights?: number[]): DFit {
  const L = d.map(Math.log),
    W2 = w.map(x => x * x),
    v = (weights ?? w.map(() => 1)).map(x => Math.sqrt(Math.max(x, 1e-12))),
    vsum = v.reduce((s, x) => s + x * x, 0);
  if (order <= 0) {
    const k = Math.exp(L.reduce((s, x, i) => s + v[i] * v[i] * x, 0) / vsum);
    return { k, zeros: [], poles: [], rmsLog: rms(L.map(x => x - Math.log(k))), ...systems(k, [], []) };
  }
  // the model and its residuals and Jacobian for θ = [log k, log z_1…n, log p_1…n]
  const model = (th: number[]) => {
    const z = th.slice(1, 1 + order).map(Math.exp),
      p = th.slice(1 + order).map(Math.exp),
      r: number[] = [],
      J: number[][] = [];
    W2.forEach((w2, i) => {
      let val = th[0];
      const row = [1];
      for (const zi of z) ((val += 0.5 * Math.log(w2 + zi * zi)), row.push((zi * zi) / (w2 + zi * zi)));
      for (const pi of p) ((val -= 0.5 * Math.log(w2 + pi * pi)), row.push(-(pi * pi) / (w2 + pi * pi)));
      r.push(wt[i] * (val - L[i]));
      J.push(row.map(x => x * wt[i]));
    });
    return { r, J };
  };
  const wt = v,
    lo = Math.log(Math.min(...w)),
    hi = Math.log(Math.max(...w)),
    box = [lo, hi],
    spread = (i: number, m: number) => lo + ((hi - lo) * (i + 1)) / (m + 1),
    // starts: each zero and pole at points of the range, zeros below the poles (D rising) or above (D falling)
    starts: number[][] = [];
  for (const rising of [true, false]) {
    const pts = Array.from({ length: 2 * order }, (_, i) => spread(i, 2 * order)),
      zs = rising ? pts.filter((_, i) => i % 2 === 0) : pts.filter((_, i) => i % 2 === 1),
      ps = rising ? pts.filter((_, i) => i % 2 === 1) : pts.filter((_, i) => i % 2 === 0);
    starts.push([L.reduce((s, x, i) => s + v[i] * v[i] * x, 0) / vsum, ...zs, ...ps]);
  }
  let best: { th: number[]; cost: number } | null = null;
  for (const th0 of starts) {
    const th = levenbergMarquardt(model, th0, box);
    const cost = model(th).r.reduce((s, x) => s + x * x, 0);
    if (!best || cost < best.cost) best = { th, cost };
  }
  const th = best!.th,
    k = Math.exp(th[0]),
    zeros = th.slice(1, 1 + order).map(Math.exp),
    poles = th.slice(1 + order).map(Math.exp);
  const res = L.map(
    (x, i) =>
      W2[i] &&
      x -
        (th[0] +
          zeros.reduce((s, z) => s + 0.5 * Math.log(W2[i] + z * z), 0) -
          poles.reduce((s, q) => s + 0.5 * Math.log(W2[i] + q * q), 0)),
  );
  return { k, zeros, poles, rmsLog: rms(res), ...systems(k, zeros, poles) };
}

const rms = (r: number[]) => Math.sqrt(r.reduce((s, x) => s + x * x, 0) / Math.max(1, r.length));

/** Levenberg–Marquardt on a least-squares problem given by its residuals and Jacobian */
function levenbergMarquardt(
  model: (th: number[]) => { r: number[]; J: number[][] },
  th0: number[],
  box: number[],
): number[] {
  let th = th0.slice(),
    lambda = 1e-3,
    cur = model(th),
    cost = cur.r.reduce((s, x) => s + x * x, 0);
  const m = th.length;
  for (let it = 0; it < 200; it++) {
    // (JᵀJ + λ diag(JᵀJ)) δ = −Jᵀr
    const JtJ = Array.from({ length: m }, (_, a) =>
        Array.from({ length: m }, (_, b) => cur.J.reduce((s, row) => s + row[a] * row[b], 0)),
      ),
      g = Array.from({ length: m }, (_, a) => cur.J.reduce((s, row, i) => s + row[a] * cur.r[i], 0));
    if (Math.max(...g.map(Math.abs)) < 1e-13) break;
    let improved = false;
    for (let tries = 0; tries < 20 && !improved; tries++) {
      const A = JtJ.map((row, a) => row.map((v, b) => v + (a === b ? lambda * (v + 1e-12) : 0)));
      let step: number[];
      try {
        step = solve(
          A,
          g.map(v => [-v]),
        ).map(r => r[0]);
      } catch {
        lambda *= 10;
        continue;
      }
      // the zeros and poles kept within the box of frequencies
      const next = th.map((v, i) => (i === 0 ? v + step[i] : Math.max(box[0], Math.min(box[1], v + step[i])))),
        nm = model(next),
        nc = nm.r.reduce((s, x) => s + x * x, 0);
      if (nc < cost) {
        const rel = (cost - nc) / Math.max(cost, 1e-300);
        th = next;
        cur = nm;
        cost = nc;
        lambda = Math.max(lambda / 3, 1e-12);
        improved = true;
        if (rel < 1e-14) return th;
      } else lambda *= 4;
    }
    if (!improved) break;
  }
  return th;
}
