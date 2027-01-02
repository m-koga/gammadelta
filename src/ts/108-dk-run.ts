// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= D–K iteration of the settings =================
   The iterations of μ synthesis (049-dk.ts) that the panel D–K iteration runs one at a time: on the generalized plant
   of robust performance of the uncertain parameters with the weights W_S and W_u of the settings (099-structured.ts),
   at the frequencies of μ over the range of the results, with the order of the fits and the most iterations of the
   settings; and the gains of the fits of a step, which the panel draws over the scalings. */
import { dkSteps, type DKStep } from './049-dk.ts';
import { freq } from './034-ss.ts';
import type { State } from './060-state.ts';
import { muFreqs, rpOfSettings, type UStructure } from './099-structured.ts';

/** The iterations of D–K iteration for the loop us of the settings, over the frequencies of μ from lo to hi */
export function dkRun(st: State, us: UStructure, lo: number, hi: number): Generator<DKStep, void> {
  const rp = rpOfSettings(us, st);
  return dkSteps(rp.P, rp.blocks, { w: muFreqs(lo, hi), order: st.upar.dk.order, maxIter: st.upar.dk.iter });
}

/** The gains of the fit of the uncertainty block k of a step, log₁₀|D_k(jω)|, at the frequencies of its D step */
export const fitLog10 = (s: DKStep, k: number): number[] =>
  s.dw.map(om => {
    const F = freq(s.fits[k].sys, om);
    return Math.log10(Math.hypot(F.re[0][0], F.im[0][0]));
  });
