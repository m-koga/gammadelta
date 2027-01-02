// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The comparison of the robust designs =================
   The second textbook, chapter 14: the designs of the two books for the loop of the uncertain parameters of the
   settings, measured the same way.
   - The designs: H∞ mixed sensitivity and H∞ loop shaping (with the weights and the shaping of the settings), LQG
     (W, V, ρ of the panel H2 control and the Kalman filter; no integral action), μ synthesis (D–K iteration as its
     panel, fits of order 1, two iterations) and the μ controller reduced to order 4 by the weights of the closed loop.
   - The measures: the order, the peak of μ of robust performance (the weights W_S and W_u, as D–K iteration, on its
     frequencies and those near the pole the worst parameters put on the axis, where μ peaks between them), the
     margin k_m of the uncertain parameters (robust stability: the box can grow k_m times), the overshoot and the
     settling time of the nominal step response and the worst over the box (searched inside it too, not only at its vertices), and the largest period of a
     digital implementation by Tustin whose loop at the samples is stable (a grid of periods). */
import { type SS } from './034-ss.ts';
import { loopFunctions } from './034-ss.ts';
import { dkIteration } from './049-dk.ts';
import { weightS } from './050-models.ts';
import type { State } from './060-state.ts';
import { c2d, spectralRadius } from './071-discrete.ts';
import { controllerOf, logspace } from './082-controller.ts';
import { loopStep } from './086-specs.ts';
import {
  marginGrid,
  muFreqs,
  rpAnalysis,
  rpOfSettings,
  ustructure,
  vertexSteps,
  type UStructure,
} from './099-structured.ts';
import { h2Control } from './102-h2-kalman.ts';
import { reduceController } from './105-reduction.ts';

/** The designs compared, in their order */
export const ROB_DESIGNS = ['mixsyn', 'hinfls', 'lqg', 'mu', 'mured'] as const;
export type RobDesign = (typeof ROB_DESIGNS)[number];
/** The order of the reduced μ controller */
export const ROB_REDUCED_ORDER = 4;

/** The frequencies of μ of the comparison (muFreqs of 099-structured.ts: 30 over the range of the results) */
export const robFreqs = muFreqs;

/** The controller of a design for the plant G of the settings (null when it cannot be made); the reduced μ controller
 *  needs the μ controller */
export function robustDesign(kind: RobDesign, st: State, G: SS, w: number[], muK?: SS | null): SS | null {
  try {
    if (kind === 'mixsyn' || kind === 'hinfls') {
      const c = controllerOf({ ...st, ctrl: kind, red: { order: 0 } }, G);
      return c.error ? null : c.K;
    }
    if (kind === 'lqg') return h2Control(G, st.h2kf.W, st.h2kf.V, st.h2kf.rho)?.ctrl ?? null;
    if (kind === 'mu') {
      const us = ustructure(st, controllerOf({ ...st, ctrl: 'mixsyn', red: { order: 0 } }, G).K);
      if ('why' in us) return null;
      const rp = rpOfSettings(us, st);
      return dkIteration(rp.P, rp.blocks, { w, order: 1, maxIter: 2 }).best.K;
    }
    return muK ? (reduceController(G, muK, 'weighted', ROB_REDUCED_ORDER)?.K ?? null) : null;
  } catch {
    return null;
  }
}

/** The largest period (of a grid from 10⁻⁴ s) up to which the loop of the controller discretized by Tustin is stable
 *  at the samples (0: not even the smallest) */
export function tustinLimit(G: SS, K: SS): number {
  let last = 0;
  for (const h of logspace(-4, 0, 41)) {
    const T = loopFunctions(c2d(G, h, 'zoh'), c2d(K, h, 'tustin')).T;
    if (!(spectralRadius(T) < 1)) break;
    last = h;
  }
  return last;
}

/** The measures of a controller (see the head of the file); us is the loop of the uncertain parameters (null: no
 *  uncertain parameters, μ and k_m are then NaN) */
export function designMetrics(st: State, G: SS, K: SS, us: UStructure | null, w: number[]) {
  const step = loopStep(G, K, null, st.tEnd, 600),
    nom = step.m,
    stable = Number.isFinite(nom.overshoot);
  let muRP = NaN,
    muCurve: number[] = [],
    muAdded: boolean[] = [],
    muFreqs = w,
    km = NaN,
    worst = { overshoot: NaN, settling: NaN };
  if (us && stable) {
    const uk = ustructure(st, K);
    if (!('why' in uk)) {
      // the frequencies of μ with those near the pole that the worst parameters put on the axis, where μ of real
      // parameters peaks sharply between the points of a grid (as muAnalysis, without its sweep of μ); rpAnalysis adds
      // more around the peaks of μ
      const ma = marginGrid(uk, w);
      km = ma.margin.margin;
      muFreqs = ma.w;
      // the worst responses over the box, searched inside it too (the vertices among the points searched)
      const v = vertexSteps(st, uk, K, null, 600, true).inside!;
      worst = { overshoot: v.overshoot.value, settling: v.settling.value };
    }
    try {
      const a = rpAnalysis(us, weightS(st.w), st.w.wu, K, muFreqs);
      muRP = a.peak.value;
      muCurve = a.upper;
      muFreqs = a.w;
      muAdded = a.added;
    } catch {
      muRP = NaN;
    }
  }
  return {
    order: K.n,
    stable,
    muRP,
    km,
    overshoot: nom.overshoot,
    settling: nom.settling,
    worstOvershoot: worst.overshoot,
    worstSettling: worst.settling,
    hmax: stable ? tustinLimit(G, K) : 0,
    step: { t: step.t, y: step.y },
    muCurve,
    muFreqs,
    muAdded,
  };
}
export type DesignMetrics = ReturnType<typeof designMetrics>;
