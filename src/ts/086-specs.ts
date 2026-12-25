// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Design specifications =================
   The measures of a step response (overshoot relative to the final value, settling time to ±2 % of it, the largest
   |u|) and the specifications of a design: limits on these measures, and the verdicts of nominal performance,
   robust stability and robust performance (089). With a set of plants (087, built in 090) the measures of the response are also
   taken for every plant of the set with the same controller, and the worst is checked. */
import { loopFunctions, type SS } from './034-ss.ts';
import { isStable } from './035-norms.ts';
import { stepResponse } from './070-response.ts';

/** The measures of a step response y (and of the input u) on the times t */
export interface StepMeasures {
  /** the overshoot relative to the final value (%), the settling time to ±2 % of the final value (s), the largest
   *  |u|; Infinity for an unstable loop */
  overshoot: number;
  settling: number;
  umax: number;
}

/** The measures of the response y with the input u on the times t (the final value: the last sample) */
export function stepMeasures(t: number[], y: number[], u: number[]): StepMeasures {
  const f = y[y.length - 1],
    peak = Math.max(...y),
    band = 0.02 * Math.abs(f);
  let k = y.length - 1;
  while (k > 0 && Math.abs(y[k - 1] - f) <= band) k--;
  return {
    overshoot: f > 0 ? Math.max(0, ((peak - f) / f) * 100) : Infinity,
    settling: t[k],
    umax: Math.max(...u.map(Math.abs)),
  };
}

/** The measures of the step response from r₁ to y₁ of the loop of G and K (Infinity when it is unstable) */
export function loopMeasures(G: SS, K: SS, tEnd: number, N: number): StepMeasures {
  const { T, KS } = loopFunctions(G, K);
  if (!isStable(T)) return { overshoot: Infinity, settling: Infinity, umax: Infinity };
  const y = stepResponse(T, tEnd, N),
    u = stepResponse(KS, tEnd, N);
  return stepMeasures(y.t, y.y[0], u.y[0]);
}

/** The worst measures over the plants of a set (each with the controller K), and how many of their loops are
 *  stable */
export function setMeasures(
  plants: SS[],
  K: SS,
  tEnd: number,
  N: number,
): StepMeasures & { stable: number; count: number } {
  const ms = plants.map(Gk => loopMeasures(Gk, K, tEnd, N));
  return {
    overshoot: Math.max(...ms.map(m => m.overshoot)),
    settling: Math.max(...ms.map(m => m.settling)),
    umax: Math.max(...ms.map(m => m.umax)),
    stable: ms.filter(m => Number.isFinite(m.overshoot)).length,
    count: plants.length,
  };
}

/** The specifications of the settings (060): a limit of 0 is not required */
export interface Specs {
  os: number;
  ts: number;
  umax: number;
  np: boolean;
  rs: boolean;
  rp: boolean;
  set: boolean;
}

export interface SpecRow {
  /** the key of the specification, its limit (≤; 1 for the norms), the value of the nominal loop and the worst
   *  over the set (null without it), and whether it is met */
  key: 'os' | 'ts' | 'umax' | 'np' | 'rs' | 'rp' | 'setStable';
  limit: number;
  nominal: number;
  set: number | null;
  ok: boolean;
}

/** The verdicts of the specifications */
export function checkSpecs(
  sp: Specs,
  nominal: StepMeasures,
  set: (StepMeasures & { stable: number; count: number }) | null,
  norms: { np: number; rs: number; rp: number } | null,
): { rows: SpecRow[]; all: boolean } {
  const rows: SpecRow[] = [];
  const time = (key: 'os' | 'ts' | 'umax', m: keyof StepMeasures) => {
    const lim = sp[key];
    if (!(lim > 0)) return;
    const s = sp.set && set ? set[m] : null;
    rows.push({ key, limit: lim, nominal: nominal[m], set: s, ok: nominal[m] <= lim && (s === null || s <= lim) });
  };
  time('os', 'overshoot');
  time('ts', 'settling');
  time('umax', 'umax');
  if (sp.set && set)
    rows.push({
      key: 'setStable',
      limit: set.count,
      nominal: set.count,
      set: set.stable,
      ok: set.stable === set.count,
    });
  if (norms)
    for (const k of ['np', 'rs', 'rp'] as const)
      if (sp[k]) rows.push({ key: k, limit: 1, nominal: norms[k], set: null, ok: norms[k] < 1 });
  return { rows, all: rows.length > 0 && rows.every(r => r.ok) };
}
