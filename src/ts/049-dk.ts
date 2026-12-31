// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= μ synthesis by D–K iteration =================
   The generalized plant P has the inputs [w_Δ; w_p; u] and the outputs [z_Δ; z_p; y]: the channels of the
   uncertainty blocks (in the order of the structure) and then those of performance, whose block is the last of
   the structure (a full complex block). Each iteration:
   - K step: the H∞ controller of the scaled plant diag(D(s), I) P diag(D(s)⁻¹, I) (D(s) = I at first): by the Riccati
     equations when D₁₁ = 0 and the rank conditions hold (036-hinf.ts), otherwise by LMIs (048-hinflmi.ts);
   - analysis: μ of the closed loop M = F_l(P, K) over the frequencies, for the structure as it is (real parameters
     real) and with every block complex;
   - D step: at each frequency the scalings d_i(ω) of the upper bound with every block complex and D = diag(d_i I)
     (045-mu.ts, muDScales; the block of performance scaled to 1), each fitted by a stable minimum-phase D_i(s) of the
     order asked (047-dfit.ts, weighted by μ at each frequency), so that D(s) and D(s)⁻¹ are stable.
   The iteration stops after maxIter iterations or when the peak of μ falls by less than 1 %; the best iteration
   (least peak of μ) is returned with the record of all. Treating the real parameters as complex in the D step makes
   the design conservative for them (D–K iteration is for complex uncertainty); their μ is still shown. */
import { eye } from './030-matrix.ts';
import { append, freq, gain, lft, type Plant, series, type SS } from './034-ss.ts';
import { isStable } from './035-norms.ts';
import { hinfsyn } from './036-hinf.ts';
import type { UBlock } from './043-ulft.ts';
import { muDScales, muFreq } from './045-mu.ts';
import { dfit, type DFit } from './047-dfit.ts';
import { hinfLmi } from './048-hinflmi.ts';

/** One iteration of D–K: the controller and its γ, the peaks of μ (structure as it is, and all complex), the bounds of
 *  μ over the frequencies, and the fits of the D step that follows (one for each uncertainty block) */
interface DKStep {
  iteration: number;
  K: SS;
  gamma: number;
  achieved: number;
  method: 'riccati' | 'lmi';
  muPeak: number;
  muPeakFreq: number;
  muComplexPeak: number;
  mu: { w: number[]; lower: number[]; upper: number[] };
  d: number[][];
  fits: DFit[];
}

/** The scaled plant diag(D_z(s), I) P diag(D_w(s)⁻¹, I) for the fits of the uncertainty blocks (null: D = I) */
function scaledPlant(P: Plant, blocks: UBlock[], fits: DFit[] | null): Plant {
  if (!fits) return P;
  const nu = P.nu,
    ny = P.ny,
    rep = (G: SS, k: number): SS | null => (k ? Array.from({ length: k }, () => G).reduce(append) : null),
    join = (parts: (SS | null)[]) => parts.filter((x): x is SS => !!x).reduce(append),
    perf = blocks[blocks.length - 1],
    unc = blocks.slice(0, -1),
    Dz = join([...unc.map((b, i) => rep(fits[i].sys, b.cols)), gain(eye(perf.cols)), gain(eye(ny))]),
    Dwi = join([...unc.map((b, i) => rep(fits[i].inv, b.rows)), gain(eye(perf.rows)), gain(eye(nu))]);
  return { sys: series(series(Dwi, P.sys), Dz), nu, ny };
}

/** The most a scaling may differ from its weighted geometric mean (each way) */
const D_RANGE = 30;
/** Scalings held within D_RANGE of their geometric mean weighted by v */
function held(d: number[], v: number[]): number[] {
  const vs = v.reduce((t, x) => t + x, 0),
    gm = Math.exp(d.reduce((t, x, i) => t + v[i] * Math.log(x), 0) / vs);
  return d.map(x => Math.min(gm * D_RANGE, Math.max(gm / D_RANGE, x)));
}

/** The H∞ controller of a plant: by the Riccati equations when they apply, else by LMIs */
function hinfController(P: Plant, factor: number) {
  const D11zero = P.sys.D.slice(0, P.sys.p - P.ny).every(r => r.slice(0, P.sys.m - P.nu).every(x => x === 0));
  if (D11zero)
    try {
      const r = hinfsyn(P, { factor });
      if (Number.isFinite(r.achieved))
        return { K: r.K, gamma: r.gamma, achieved: r.achieved, method: 'riccati' as const };
    } catch {
      // the rank conditions fail: LMIs
    }
  // near γ_opt the controller of the LMIs can be badly conditioned (its loop unstable): γ further from it then
  let r = hinfLmi(P, { factor });
  for (const f of [1.3, 2])
    if (!Number.isFinite(r.achieved) && f > factor) r = hinfLmi(P, { factor: f, gammaOpt: r.gammaOpt });
  return { K: r.K, gamma: r.gamma, achieved: r.achieved, method: 'lmi' as const };
}

/** The gains of the fit of the uncertainty block k of a step, log₁₀|D_k(jω)|, at the frequencies of its μ */
export const fitLog10 = (s: DKStep, k: number): number[] =>
  s.mu.w.map(om => {
    const F = freq(s.fits[k].sys, om);
    return Math.log10(Math.hypot(F.re[0][0], F.im[0][0]));
  });

/** The iterations of D–K one at a time (see the head of the file): each yields its step; the generator ends after
 *  maxIter iterations, when the peak of μ falls by less than 1 %, or when a controller does not stabilize the loop */
export function* dkSteps(
  P: Plant,
  blocks: UBlock[],
  opts: { w: number[]; order?: number; maxIter?: number; factor?: number },
): Generator<DKStep, void> {
  const order = opts.order ?? 1,
    maxIter = opts.maxIter ?? 5,
    factor = opts.factor ?? 1.05,
    cblocks = blocks.map(b => ({ ...b, kind: b.kind === 'real' ? ('complex' as const) : b.kind }));
  let fits: DFit[] | null = null,
    prev = Infinity;
  for (let it = 1; it <= maxIter; it++) {
    const c = hinfController(scaledPlant(P, blocks, fits), factor),
      M = lft(P, c.K);
    if (!isStable(M)) return;
    const real = muFreq(M, blocks, opts.w),
      complexPeak = blocks.some(b => b.kind === 'real')
        ? muFreq(M, cblocks, opts.w).peakUpper.value
        : real.peakUpper.value;
    // the D step: the scalings at each frequency, then their fits
    const d: number[][] = blocks.slice(0, -1).map(() => []),
      level: number[] = [];
    let start: ReturnType<typeof muDScales>['scal'] | undefined;
    for (const om of opts.w) {
      const r = muDScales(freq(M, om), blocks, start);
      start = r.scal;
      level.push(r.value);
      r.d.slice(0, -1).forEach((v, i) => d[i].push(v));
    }
    // each fit weighted by μ at the frequency (the scalings matter where μ is large), of the scalings held within a
    // factor of their weighted geometric mean: where a scaling runs far off, its block hardly changes μ, and a fit
    // over many decades makes the scaled plant too badly conditioned for the next K step
    fits = d.map(di => dfit(opts.w, held(di, level), order, level));
    yield {
      iteration: it,
      K: c.K,
      gamma: c.gamma,
      achieved: c.achieved,
      method: c.method,
      muPeak: real.peakUpper.value,
      muPeakFreq: real.peakUpper.freq,
      muComplexPeak: complexPeak,
      mu: { w: real.w, lower: real.lower, upper: real.upper },
      d,
      fits,
    };
    if (real.peakUpper.value > 0.99 * prev) return;
    prev = real.peakUpper.value;
  }
}
export type { DKStep };

/** D–K iteration (see the head of the file): every step and the best (least peak of μ) */
export function dkIteration(
  P: Plant,
  blocks: UBlock[],
  opts: { w: number[]; order?: number; maxIter?: number; factor?: number },
): { best: DKStep; steps: DKStep[] } {
  const steps = [...dkSteps(P, blocks, opts)];
  if (!steps.length) throw new Error('D–K iteration: the first controller does not stabilize the loop');
  const best = steps.reduce((a, b) => (b.muPeak < a.muPeak ? b : a));
  return { best, steps };
}
