// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Models of uncertainty: a set of plants and the weight that covers it =================
   The set: the nominal plant G with up to two parameters, each multiplied by factors on a grid from lo to hi (the
   ends included), and an optional dead time e^{−θs} with θ from 0 to θ_max. The relative (multiplicative) error of
   a plant G_k of the set is ℓ_k(ω) = |G_k(jω) − G(jω)| / |G(jω)|, the additive one |G_k(jω) − G(jω)|; the smallest
   bound of the set at each frequency is the largest over k. A first-order weight
     W_I(s) = (τ s + r₀) / ((τ / r_∞) s + 1)
   (relative uncertainty r₀ at low frequencies, r_∞ at high frequencies, 100 % near ω = 1/τ) covers the set when
   |W_I(jω)| ≥ ℓ(ω) at every frequency; for the additive error the weight is W_A = W_I G. Single input and output. */
import { freq, ss, tf, type SS } from './034-ss.ts';

/** The weight W_I and its gain */
export interface WeightI {
  r0: number;
  rinf: number;
  tau: number;
}
/** |W_I(jω)| */
export const weightIGain = (w: WeightI, x: number): number =>
  Math.hypot(w.r0, w.tau * x) / Math.hypot(1, (w.tau / w.rinf) * x);

/** A range of factors of a parameter */
export interface Range {
  key: string;
  lo: number;
  hi: number;
}

/** The points of a set: the factors of each range on a grid of n points (geometric when lo > 0) and the dead times */
export function setPoints(
  ranges: Range[],
  n: number,
  delay: number,
): { factors: Record<string, number>; theta: number }[] {
  const grid = (lo: number, hi: number) =>
    n < 2 || lo === hi ? [lo] : Array.from({ length: n }, (_, i) => lo * (hi / lo) ** (i / (n - 1)));
  let pts: { factors: Record<string, number>; theta: number }[] = [{ factors: {}, theta: 0 }];
  for (const r of ranges)
    pts = pts.flatMap(p => grid(r.lo, r.hi).map(f => ({ factors: { ...p.factors, [r.key]: f }, theta: 0 })));
  if (delay > 0) {
    const ths = Array.from({ length: Math.max(2, n) }, (_, i) => (delay * i) / (Math.max(2, n) - 1));
    pts = pts.flatMap(p => ths.map(theta => ({ ...p, theta })));
  }
  return pts;
}

export interface UncertaintyResult {
  /** the number of plants of the set */
  count: number;
  /** |G_k(jω)| of every plant of the set, and of the nominal one */
  gains: number[][];
  nominal: number[];
  /** the error of every plant (relative or additive) and its largest value at each frequency */
  errors: number[][];
  envelope: number[];
  /** the bound of the weight: |W_I| (relative) or |W_I G| (additive) */
  weight: number[];
  /** whether the weight covers the set on the frequencies, and the largest ratio envelope / weight */
  covers: boolean;
  ratio: number;
}

/** The set of plants, its errors and the weight, on the frequencies w */
export function uncertainty(
  G: SS,
  plantOf: (factors: Record<string, number>) => SS,
  ranges: Range[],
  n: number,
  delay: number,
  mode: 'mult' | 'add',
  wI: WeightI,
  w: number[],
): UncertaintyResult {
  const val = (H: SS, x: number) => {
      const F = freq(H, x);
      return { re: F.re[0][0], im: F.im[0][0] };
    },
    g0 = w.map(x => val(G, x)),
    pts = setPoints(ranges, n, delay),
    gains: number[][] = [],
    errors: number[][] = [];
  for (const p of pts) {
    const Gk = Object.keys(p.factors).length ? plantOf(p.factors) : G,
      gk = w.map((x, i) => {
        const v = val(Gk, x),
          c = Math.cos(-x * p.theta),
          s = Math.sin(-x * p.theta);
        return { re: v.re * c - v.im * s, im: v.re * s + v.im * c, i };
      });
    gains.push(gk.map(v => Math.hypot(v.re, v.im)));
    errors.push(
      gk.map(v => {
        const d = Math.hypot(v.re - g0[v.i].re, v.im - g0[v.i].im);
        return mode === 'mult' ? d / Math.hypot(g0[v.i].re, g0[v.i].im) : d;
      }),
    );
  }
  const envelope = w.map((_, i) => Math.max(...errors.map(e => e[i]))),
    weight = w.map((x, i) => weightIGain(wI, x) * (mode === 'mult' ? 1 : Math.hypot(g0[i].re, g0[i].im))),
    ratio = Math.max(...envelope.map((e, i) => e / weight[i]));
  return {
    count: pts.length,
    gains,
    nominal: g0.map(v => Math.hypot(v.re, v.im)),
    errors,
    envelope,
    weight,
    covers: ratio <= 1 + 1e-9,
    ratio,
  };
}

/** A weight W_I that covers a relative envelope on the frequencies w: r₀ a little above the envelope at the lowest
 *  frequency, r_∞ a little above its largest value (at least 2), and the
 *  smallest τ (the latest rise) that still covers it */
export function fitWeightI(envelope: number[], w: number[], margin = 1.05): WeightI {
  const r0 = Math.max(1e-6, envelope[0] * margin),
    rinf = Math.max(2, Math.max(...envelope) * margin);
  const covers = (tau: number) => envelope.every((e, i) => weightIGain({ r0, rinf, tau }, w[i]) >= e * (1 - 1e-12));
  // covering grows with τ (the rise moves to lower frequencies): the smallest τ that covers, by bisection
  let lo = 1e-9,
    hi = 1e9;
  if (covers(lo)) return { r0, rinf, tau: lo };
  if (!covers(hi)) return { r0, rinf, tau: hi };
  for (let k = 0; k < 200 && hi / lo > 1 + 1e-6; k++) {
    const mid = Math.sqrt(lo * hi);
    if (covers(mid)) hi = mid;
    else lo = mid;
  }
  return { r0, rinf, tau: hi };
}

/** W_I(s) = (τ s + r₀)/((τ/r_∞) s + 1) = r_∞ + (r₀ − r_∞)(r_∞/τ)/(s + r_∞/τ) as a state-space system */
export function weightISS(w: WeightI): SS {
  const a = w.rinf / w.tau;
  return ss([[-a]], [[1]], [[(w.r0 - w.rinf) * a]], [[w.rinf]]);
}

/** The Padé approximation of order 2 of e^{−θs}: (1 − θs/2 + θ²s²/12)/(1 + θs/2 + θ²s²/12) */
export const pade2 = (theta: number): SS =>
  tf([(theta * theta) / 12, -theta / 2, 1], [(theta * theta) / 12, theta / 2, 1]);
