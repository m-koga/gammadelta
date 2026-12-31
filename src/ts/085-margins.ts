// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Stability margins of a SISO loop =================
   For the loop transfer function L(jω) of a single loop (negative feedback):
   - gain margin: at each phase crossover (Im L = 0 with Re L < 0, where the Nyquist plot crosses the negative real
     axis), 1/|L|; the margin is the one closest to 1 in decibels (the smallest |20 log10(1/|L|)|), with its sign
     (negative: the gain may only be lowered by that much);
   - phase margin: at each gain crossover (|L| = 1), 180° − |∠L| (∠L the principal value in (−180°, 180°]); the
     smallest one;
   - vector margin (modulus margin): the distance of the Nyquist plot from −1, min |1 + L| = 1/‖S‖∞.
   Check DC separately. Positive-frequency crossings are refined by bisection on a logarithmic grid. */
import { solve } from './030-matrix.ts';
import { freq, type SS } from './034-ss.ts';

export interface Margins {
  /** gain margin as a factor (Infinity when the plot never crosses the negative real axis) and in dB, its frequency */
  gm: number;
  gmDb: number;
  wpc: number;
  /** phase margin in degrees (Infinity when |L| never crosses 1), its frequency */
  pm: number;
  wgc: number;
  /** vector margin min |1 + L| and its frequency */
  vm: number;
  wvm: number;
}

const value = (L: SS, w: number) => {
  const F = freq(L, w);
  return { re: F.re[0][0], im: F.im[0][0] };
};

// bisection of a sign change of f between a and b (log scale)
function refine(f: (w: number) => number, a: number, b: number): number {
  let fa = f(a);
  for (let k = 0; k < 60; k++) {
    const m = Math.sqrt(a * b),
      fm = f(m);
    if (fa * fm <= 0) b = m;
    else {
      a = m;
      fa = fm;
    }
    if (b / a - 1 < 1e-12) break;
  }
  return Math.sqrt(a * b);
}

type Point = { re: number; im: number };

// the gain margin: at each phase crossover (Im L changes sign on the negative real axis) 1/|L|, the one closest to 1
// in dB
function gainMargin(L: SS, ws: number[], vs: Point[]) {
  let gm = Infinity,
    gmDb = Infinity,
    wpc = NaN,
    low = 0,
    high = Infinity;
  function consider(g: number, w: number) {
    if (g < 1) low = Math.max(low, g);
    if (g > 1) high = Math.min(high, g);
    const db = 20 * Math.log10(g);
    if (Math.abs(db) < Math.abs(gmDb)) [gm, gmDb, wpc] = [g, db, w];
  }
  // At DC, 1 + k L(0) = 0 can put a closed-loop pole at the origin (Doyle's example).
  // An open-loop integrator makes the DC solve singular; keep scanning positive frequencies.
  try {
    const x = L.n ? solve(L.A, L.B) : [];
    let dc = L.D[0][0],
      scale = Math.abs(dc);
    for (let i = 0; i < L.n; i++) {
      const term = L.C[0][i] * x[i][0];
      dc -= term;
      scale += Math.abs(term);
    }
    // Ignore cancellation noise in D - C A⁻¹ B (e.g. Doyle's LQR), not small gains in general.
    if (dc < -1e-12 * scale) consider(-1 / dc, 0);
  } catch (err) {
    if (!(err instanceof Error && err.message === 'singular matrix')) throw err;
  }
  for (let i = 1; i < ws.length; i++) {
    const a = vs[i - 1],
      b = vs[i];
    if (!(a.im * b.im <= 0 && (a.re < 0 || b.re < 0) && !(a.im === 0 && b.im === 0))) continue;
    const w = refine(x => value(L, x).im, ws[i - 1], ws[i]),
      v = value(L, w);
    if (v.re < 0) consider(1 / Math.hypot(v.re, v.im), w);
  }
  return { gm, gmDb, wpc, low, high };
}

// the phase margin: at each gain crossover (|L| − 1 changes sign) 180° − |∠L|, the smallest
function phaseMargin(L: SS, ws: number[], vs: Point[]) {
  let pm = Infinity,
    wgc = NaN;
  const mag = (w: number) => {
    const v = value(L, w);
    return Math.hypot(v.re, v.im);
  };
  for (let i = 1; i < ws.length; i++) {
    const ma = Math.hypot(vs[i - 1].re, vs[i - 1].im) - 1,
      mb = Math.hypot(vs[i].re, vs[i].im) - 1;
    if (!(ma * mb <= 0 && !(ma === 0 && mb === 0))) continue;
    const w = refine(x => mag(x) - 1, ws[i - 1], ws[i]),
      v = value(L, w),
      p = 180 - Math.abs((Math.atan2(v.im, v.re) * 180) / Math.PI);
    if (p < pm) [pm, wgc] = [p, w];
  }
  return { pm, wgc };
}

// the vector margin min |1 + L|: the least on the grid (spaced by step in log₁₀ ω), refined around it by golden
// section on log ω
function vectorMargin(L: SS, ws: number[], vs: Point[], step: number) {
  let vm = Infinity,
    wvm = NaN;
  vs.forEach((v, i) => {
    const d = Math.hypot(1 + v.re, v.im);
    if (d < vm) [vm, wvm] = [d, ws[i]];
  });
  if (!Number.isFinite(wvm)) return { vm, wvm };
  const dist = (lw: number) => {
    const v = value(L, 10 ** lw);
    return Math.hypot(1 + v.re, v.im);
  };
  let a = Math.log10(wvm) - step,
    b = Math.log10(wvm) + step;
  const g = (Math.sqrt(5) - 1) / 2;
  for (let k = 0; k < 60; k++) {
    const c = b - g * (b - a),
      d = a + g * (b - a);
    if (dist(c) < dist(d)) b = d;
    else a = c;
  }
  const lw = (a + b) / 2;
  return dist(lw) < vm ? { vm: dist(lw), wvm: 10 ** lw } : { vm, wvm };
}

/** The margins of the loop L (SISO) over 10^lo … 10^hi, including DC for the gain margin */
export function margins(L: SS, lo = -4, hi = 6, n = 3000): Margins {
  return marginsWithInterval(L, lo, hi, n).margins;
}

/** Use the same critical gains for the nearest margin in dB and the interval around unit gain. */
export function marginsWithInterval(L: SS, lo: number, hi: number, n: number) {
  if (L.m !== 1 || L.p !== 1) throw new Error('margins: the loop must be SISO');
  const ws = Array.from({ length: n }, (_, i) => 10 ** (lo + ((hi - lo) * i) / (n - 1))),
    vs = ws.map(w => value(L, w));
  const { low, high, ...gain } = gainMargin(L, ws, vs);
  return {
    low,
    high,
    margins: { ...gain, ...phaseMargin(L, ws, vs), ...vectorMargin(L, ws, vs, (hi - lo) / (n - 1)) },
  };
}

/** The phase of L in degrees on the frequencies w, unwrapped (continuous from the first frequency) */
export function unwrappedPhase(L: SS, w: number[]): number[] {
  let prev = 0,
    off = 0;
  return w.map((x, i) => {
    const v = value(L, x),
      p = (Math.atan2(v.im, v.re) * 180) / Math.PI;
    if (i > 0) {
      while (p + off - prev > 180) off -= 360;
      while (p + off - prev < -180) off += 360;
    }
    prev = p + off;
    return prev;
  });
}
