// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The evaluation of a mixed-sensitivity design =================
   The gains of the three weighted functions |W_S S|, |W_u KS|, |W_T T| (largest singular values, the weights being
   the same on every channel), the gains of S, T and KS with the bounds γ/|W| they meet, which term is largest at
   each frequency, the bandwidths of S and T, the roll-off of K at high frequencies and the orders that make the
   order of the H∞ controller. */
import { csigmaMax } from './032-svd.ts';
import { freq, type SS } from './034-ss.ts';

export type MixTerm = 'S' | 'u' | 'T';
export interface MixResult {
  /** |W_S S|, |W_u KS| and |W_T T| on the grid */
  wss: number[];
  wuks: number[];
  wtt: number[];
  /** |KS| and 1/|W_u|, 1/|W_S|, 1/|W_T| on the grid */
  ks: number[];
  invWu: number[];
  /** the largest term at each frequency */
  active: MixTerm[];
  /** the peaks of the three terms, with their frequencies */
  peak: Record<MixTerm, { value: number; w: number }>;
  /** the peak over the grid of √(|W_S S|² + |W_u KS|² + |W_T T|²): ‖[W_S S; W_u KS; W_T T]‖∞ of a single loop (an
   *  upper bound for several loops) */
  stacked: number;
  /** the term with the largest peak */
  top: MixTerm;
  /** the lowest frequency where |S| reaches 1/√2 from below, and the highest where |T| falls to 1/√2 (null when the
   *  gain never crosses it on the grid) */
  wbS: number | null;
  wbT: number | null;
  /** the slope of |K| over the last decade of the grid (dB/decade) */
  rolloff: number;
  /** the orders of G and of the weights (the same weight on every channel: W_S and W_T on each output, W_u on
   *  each input) */
  orders: { G: number; WS: number; WT: number; Wu: number };
}

/** The frequency where a gain crosses a level, interpolated on log scales between the two points around it */
function crossing(w: number[], y: number[], level: number, i: number): number {
  const a = Math.log(y[i - 1] / level),
    b = Math.log(y[i] / level),
    f = a === b ? 0 : a / (a - b);
  return Math.exp(Math.log(w[i - 1]) + f * (Math.log(w[i]) - Math.log(w[i - 1])));
}

/** The evaluation of the weighted functions of a design on the grid w. The gains of S, T and K are those the caller
 *  has already computed on the same grid. */
export function mixedSensitivity(
  gains: { S: number[]; T: number[]; K: number[] },
  KS: SS,
  WS: SS,
  WT: SS,
  Wu: SS,
  G: SS,
  w: number[],
): MixResult {
  const g = (H: SS) => w.map(x => csigmaMax(freq(H, x))),
    ws = g(WS),
    wt = g(WT),
    wu = g(Wu),
    ks = g(KS);
  const wss = gains.S.map((s, i) => s * ws[i]),
    wuks = ks.map((k, i) => k * wu[i]),
    wtt = gains.T.map((t, i) => t * wt[i]);
  const active = w.map((_, i): MixTerm => {
    const m = Math.max(wss[i], wuks[i], wtt[i]);
    return m === wss[i] ? 'S' : m === wuks[i] ? 'u' : 'T';
  });
  const peakOf = (y: number[]) => {
    let k = 0;
    y.forEach((v, i) => {
      if (v > y[k]) k = i;
    });
    return { value: y[k], w: w[k] };
  };
  const peak = { S: peakOf(wss), u: peakOf(wuks), T: peakOf(wtt) },
    top = (['S', 'u', 'T'] as MixTerm[]).reduce((a, b) => (peak[b].value > peak[a].value ? b : a));
  const lv = Math.SQRT1_2,
    iS = gains.S.findIndex((s, i) => i > 0 && gains.S[i - 1] < lv && s >= lv);
  let iT = -1;
  for (let i = gains.T.length - 1; i > 0; i--)
    if (gains.T[i - 1] >= lv && gains.T[i] < lv) {
      iT = i;
      break;
    }
  // the last decade of the grid
  const n = w.length - 1,
    j = w.findIndex(x => x >= w[n] / 10),
    rolloff = (20 * Math.log10(gains.K[n] / gains.K[j])) / Math.log10(w[n] / w[j]);
  return {
    wss,
    wuks,
    wtt,
    ks,
    invWu: wu.map(x => 1 / x),
    active,
    peak,
    top,
    stacked: Math.max(...wss.map((v, i) => Math.hypot(v, wuks[i], wtt[i]))),
    wbS: iS > 0 ? crossing(w, gains.S, lv, iS) : null,
    wbT: iT > 0 ? crossing(w, gains.T, lv, iT) : null,
    rolloff,
    orders: { G: G.n, WS: WS.n * G.p, WT: WT.n * G.p, Wu: Wu.n * G.m },
  };
}
