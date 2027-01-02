// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The worst point of a box =================
   The largest values of measures of a system over the box of its parameters δ ∈ [−1, 1]ⁿ, searched also inside the
   box and not only at its vertices: the worst step response of a loop need not be at a vertex (a resonance tuned by
   two parameters, a settling time that jumps). The measures are evaluated once for each point:
   - the points to start from: those given (the vertices, a worst direction), the centre, the centres of the faces and
     a Halton sequence filling the box;
   - for each measure, a pattern search from the two largest of those: a step h along each coordinate both ways
     (held in the box), to the best point that raises the measure; h halved when none does, down to 1/64, within a
     budget of evaluations. An infinite value (an unstable loop) ends the search of that measure. */

/** The worst point found for one measure: its δ, its value, and whether it is a vertex of the box */
export interface BoxWorst {
  d: number[];
  value: number;
  vertex: boolean;
}

// the first primes, the bases of the Halton sequence
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37];
// the k-th number of the van der Corput sequence in base b, in [0, 1)
function corput(k: number, b: number): number {
  let x = 0,
    f = 1 / b;
  for (let i = k; i > 0; i = Math.floor(i / b), f /= b) x += f * (i % b);
  return x;
}

// the points to start from besides those given: the centre, the centres of the faces, and m points of a Halton
// sequence spread over the box
function startPoints(n: number, m: number): number[][] {
  const face = (i: number, s: number) => Array.from({ length: n }, (_, j) => (j === i ? s : 0)),
    halton = Array.from({ length: m }, (_, k) =>
      Array.from({ length: n }, (_, j) => 2 * corput(k + 1, PRIMES[j % PRIMES.length]) - 1),
    );
  return [new Array(n).fill(0), ...Array.from({ length: n }, (_, i) => [face(i, -1), face(i, 1)]).flat(), ...halton];
}

// a pattern search of the largest value of one measure from the point d0 (see the head of the file)
function climb(d0: number[], value: (d: number[]) => number, left: () => number): { d: number[]; value: number } {
  let d = d0,
    v = value(d);
  for (let h = 0.5; h >= 1 / 64 && Number.isFinite(v) && left() > 0;) {
    let best = { d, v };
    for (let i = 0; i < d.length; i++)
      for (const s of [-h, h]) {
        const x = Math.max(-1, Math.min(1, d[i] + s));
        if (x === d[i] || left() <= 0) continue;
        const e = d.map((y, j) => (j === i ? x : y)),
          w = value(e);
        if (w > best.v) best = { d: e, v: w };
      }
    if (best.v > v) ({ d, v } = best);
    else h /= 2;
  }
  return { d, value: v };
}

/** The largest value of each measure of evaluate(δ) over the box [−1, 1]ⁿ (see the head of the file): the points
 *  given in starts (as the vertices) are evaluated first; budget is the most evaluations in all */
export function boxWorst<T>(
  n: number,
  evaluate: (d: number[]) => T,
  measures: ((t: T) => number)[],
  starts: number[][],
  budget = 300,
): BoxWorst[] {
  const seen = new Map<string, T>(),
    at = (d: number[]): T => {
      const key = d.map(x => x.toFixed(9)).join();
      let t = seen.get(key);
      if (t === undefined) {
        t = evaluate(d);
        seen.set(key, t);
      }
      return t;
    },
    left = () => budget - seen.size,
    points = [...starts, ...startPoints(n, 4 * n + 8)];
  points.forEach(at);
  return measures.map(f => {
    const value = (d: number[]) => {
        const v = f(at(d));
        return Number.isNaN(v) ? -Infinity : v;
      },
      ranked = points.map(d => ({ d, v: value(d) })).sort((a, b) => b.v - a.v);
    let best = { d: ranked[0].d, value: ranked[0].v };
    for (const s of ranked.slice(0, 2)) {
      if (!Number.isFinite(best.value)) break;
      const c = climb(s.d, value, left);
      if (c.value > best.value) best = c;
    }
    return { d: best.d, value: best.value, vertex: best.d.every(x => Math.abs(x) === 1) };
  });
}
