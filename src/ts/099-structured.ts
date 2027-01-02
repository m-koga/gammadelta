// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Structured uncertainty: the loop M–Δ of the uncertain real parameters =================
   The plant with its uncertain parameters (054-umodels.ts) closed by the controller u = −K y gives M(s), from the
   inputs w of Δ to its outputs z. From it:
   - the structure of Δ and a check of the LFT: the plant F_u at the vertices of the box against the model itself;
   - μ of M(jω) over the frequencies (045-mu.ts), the margin k_m of the real parameters and their worst combination
     (046-param-margin.ts), and the bound of the small-gain theorem with one full block, 1/‖M‖∞;
   - the parameter plane: the stability of the loop on a grid of two parameters, the others nominal;
   - the step responses of the plants at the vertices of the box, with the vertex in the worst direction.
   μ takes a few seconds: the panels compute it only when shown (and keep it while the inputs stay the same). */
import { add, eig, eye, type Mat, mul, solve, sub } from './030-matrix.ts';
import { csigmaMax } from './032-svd.ts';
import { freq, lft, type Plant, scaled, type SS } from './034-ss.ts';
import { hinfnorm, isStable } from './035-norms.ts';
import type { UBlock } from './043-ulft.ts';
import { muFreq } from './045-mu.ts';
import { paramMargin } from './046-param-margin.ts';
import { MODELS, weightS } from './050-models.ts';
import { hasUModel, uplant } from './054-umodels.ts';
import type { State } from './060-state.ts';
import { boxWorst, type BoxWorst } from './081-box-search.ts';
import { logspace } from './082-controller.ts';
import { loopStep } from './086-specs.ts';
import { weightISS } from './087-uncertainty.ts';

/** The loop M–Δ of the uncertain parameters of a state with the controller K */
export interface UStructure {
  /** the plant with inputs [w; u] and outputs [z; y] */
  P: SS;
  blocks: UBlock[];
  /** the closed loop from w to z */
  M: SS;
  /** the nominal closed loop is stable */
  stable: boolean;
}

/** The loop M–Δ, or why there is none: 'plant' (no uncertain model), 'none' (no parameter uncertain), 'mimo' */
export function ustructure(st: State, K: SS): UStructure | { why: 'plant' | 'none' } {
  if (!hasUModel(st.plant)) return { why: 'plant' };
  const u = uplant(st.plant, st.p[st.plant], st.upar.pct[st.plant] ?? {}, st.upar.unmod ? weightISS(st.unc.wI) : null);
  if (!u) return { why: 'none' };
  const M = lft({ sys: u.sys, nu: K.p, ny: K.m }, scaled(K, -1));
  return { P: u.sys, blocks: u.blocks, M, stable: isStable(M) };
}

/** The values of the parameters for values δ of the blocks (p = p₀ + wδ; the others nominal) */
export function paramsAt(st: State, blocks: UBlock[], d: Record<string, number>): Record<string, number> {
  const p = { ...st.p[st.plant] };
  for (const b of blocks) if (b.kind === 'real') p[b.name] = b.nominal! + b.weight! * (d[b.name] ?? 0);
  return p;
}

// the vertices of the box: every combination of δ_i = ±1
const vertices = (all: UBlock[]): Record<string, number>[] => {
  const blocks = all.filter(b => b.kind === 'real');
  return Array.from({ length: 1 << blocks.length }, (_, mask) =>
    Object.fromEntries(blocks.map((b, i) => [b.name, mask & (1 << i) ? 1 : -1])),
  );
};
/** The loop M–Δ of the real parameters only (their channels come first; the full block, if any, is left out), or null
 *  when there is none */
export function realPart(us: UStructure): { M: SS; blocks: UBlock[] } | null {
  const blocks = us.blocks.filter(b => b.kind === 'real'),
    q = blocks.reduce((t, b) => t + b.rows, 0),
    qa = us.blocks.reduce((t, b) => t + b.rows, 0);
  if (!blocks.length) return null;
  if (q === qa) return { M: us.M, blocks };
  const M = us.M;
  return {
    M: {
      ...M,
      B: M.B.map(r => r.slice(0, q)),
      C: M.C.slice(0, q),
      D: M.D.slice(0, q).map(r => r.slice(0, q)),
      m: q,
      p: q,
    },
    blocks,
  };
}
/** The margin of the real parameters (the full block nominal), or none */
function realMargin(us: UStructure) {
  const rp = realPart(us);
  return rp
    ? paramMargin(rp.M, rp.blocks)
    : { margin: Infinity, muLower: 0, values: {} as Record<string, number>, freq: 0 };
}

/** The check of the LFT: the largest relative difference of the frequency responses of F_u(P, Δ) and of the model at
 *  the vertices of the box, at a few frequencies */
export function lftCheck(st: State, us: UStructure, w: number[]): number {
  const q = us.blocks.reduce((s, b) => s + b.rows, 0);
  let worst = 0;
  for (const d of vertices(us.blocks)) {
    const G = MODELS[st.plant as keyof typeof MODELS].sys(paramsAt(st, us.blocks, d)),
      D = deltaMat(us.blocks, d),
      // F_u(P, Δ) with Δ constant: the plant from u to y with w = Δz
      Gu = closeDelta(us.P, D, q);
    if (!Gu) continue;
    for (const om of w) {
      const a = freq(G, om),
        b = freq(Gu, om),
        diff = Math.hypot(a.re[0][0] - b.re[0][0], a.im[0][0] - b.im[0][0]),
        size = Math.hypot(a.re[0][0], a.im[0][0]);
      worst = Math.max(worst, diff / Math.max(size, 1e-300));
    }
  }
  return worst;
}

// Δ = diag(δ_i I) of the blocks (each repeated as often as its channels)
function deltaMat(blocks: UBlock[], d: Record<string, number>): Mat {
  const v = blocks.flatMap(b => new Array<number>(b.rows).fill(d[b.name] ?? 0));
  return v.map((x, i) => v.map((_, j) => (i === j ? x : 0)));
}
// the system with its first q inputs and outputs closed by w = Δz (constant Δ), or null when not well posed
function closeDelta(P: SS, D: Mat, q: number): SS | null {
  const cut = (M: Mat, r0: number, r1: number, c0: number, c1: number) => M.slice(r0, r1).map(r => r.slice(c0, c1)),
    { A, B, C, n, m, p } = P,
    Bw = cut(B, 0, n, 0, q),
    Bu = cut(B, 0, n, q, m),
    Cz = C.slice(0, q),
    Cy = C.slice(q),
    Dzw = cut(P.D, 0, q, 0, q),
    Dzu = cut(P.D, 0, q, q, m),
    Dyw = cut(P.D, q, p, 0, q),
    Dyu = cut(P.D, q, p, q, m);
  let X: Mat;
  try {
    // w = Δ (I − D_zw Δ)⁻¹ (C_z x + D_zu u) = X [C_z D_zu] [x; u]
    X = mul(D, solve(sub(eye(q), mul(Dzw, D)), eye(q)));
  } catch {
    return null;
  }
  const XC = mul(X, Cz),
    XD = mul(X, Dzu);
  return {
    A: add(A, mul(Bw, XC)),
    B: add(Bu, mul(Bw, XD)),
    C: add(Cy, mul(Dyw, XC)),
    D: add(Dyu, mul(Dyw, XD)),
    n,
    m: m - q,
    p: p - q,
  };
}

/** The system P with the channels of the blocks (its first inputs and outputs) closed by constant values δ of the
 *  blocks, w = Δz with Δ = diag(δ_i I); null when not well posed */
export const closeAt = (P: SS, blocks: UBlock[], d: Record<string, number>): SS | null =>
  closeDelta(
    P,
    deltaMat(blocks, d),
    blocks.reduce((s, b) => s + b.rows, 0),
  );

/** The largest real part of the poles of the loop M–Δ for values δ of the blocks (Infinity when not well posed) */
function loopAbscissa(us: UStructure, d: Record<string, number>): number {
  const cl = closeAt(us.M, us.blocks, d);
  if (!cl) return Infinity;
  return cl.n ? Math.max(...eig(cl.A).map(z => z.re)) : -Infinity;
}

/** The margin of the real parameters, and the frequencies w with those near the pole that the worst parameters put
 *  on the axis, where μ of real parameters peaks sharply, between the points of a grid (what muAnalysis computes
 *  first: the panels that need no more than these take them without the sweep of μ) */
export function marginGrid(us: UStructure, w: number[]) {
  const margin = realMargin(us),
    wc = margin.freq,
    w1 =
      Number.isFinite(margin.margin) && wc > 0 && Number.isFinite(wc)
        ? [...w, ...[0.9, 0.97, 0.99, 1, 1.01, 1.03, 1.1].map(f => f * wc)].sort((a, b) => a - b)
        : w;
  return { margin, w: w1 };
}

/** μ of the loop M–Δ over the frequencies w (with those near the critical frequency of the real parameters, and, unless
 *  refine is false, those added around the peaks of μ), the margin of the real parameters, and the small-gain bound */
export function muAnalysis(us: UStructure, w: number[], opts: { refine?: boolean } = {}) {
  const { margin, w: w0 } = marginGrid(us, w),
    mu = muFreq(us.M, us.blocks, w0, { refine: opts.refine ?? true }),
    w1 = mu.w,
    hn = hinfnorm(us.M);
  return {
    w: w1,
    upper: mu.upper,
    lower: mu.lower,
    added: mu.added,
    peakUpper: mu.peakUpper,
    peakLower: mu.peakLower.value,
    sigma: w1.map(om => csigmaMax(freq(us.M, om))),
    sigmaPeak: hn.norm,
    sigmaFreq: hn.freq,
    /** k_m, 1/k_m, the worst δ (|δ_i| ≤ k_m) and the frequency of the pole on the axis */
    margin,
  };
}

/** The stability of the loop on a grid of two parameters (n × n points over δ ∈ [−r, r] each, the others nominal):
 *  stable[i][j] for δ_x = the i-th value and δ_y = the j-th */
export function paramPlane(us: UStructure, x: string, y: string, n: number, r: number) {
  const vals = Array.from({ length: n }, (_, i) => -r + (2 * r * i) / (n - 1)),
    stable = vals.map(dx => vals.map(dy => loopAbscissa(us, { [x]: dx, [y]: dy }) < 0));
  return { vals, stable };
}

/** The scalings of the box that keep every loop stable: the margin k_m of the real parameters (exact for the box), and
 *  the bound 1/‖M‖∞ of the small-gain theorem with one full block (0 when the nominal loop is unstable) */
export function boxBounds(us: UStructure) {
  if (!us.stable) return { km: 0, sg: 0 };
  const hn = hinfnorm(us.M).norm;
  return { km: realMargin(us).margin, sg: Number.isFinite(hn) && hn > 0 ? 1 / hn : 0 };
}

/** The step responses of the loop at the vertices of the box (stable loops only) and at the vertex in the direction of
 *  the worst combination (signs of the worst δ, or the vertex of the largest real part of the poles). With search, also
 *  the worst overshoot and the longest settling time over the whole box, searched inside it too (081-box-search.ts,
 *  from the vertices and the worst direction): for each, the values of δ and of the parameters, the value, whether it
 *  is at a vertex, and its step response */
export function vertexSteps(
  st: State,
  us: UStructure,
  K: SS,
  worst: Record<string, number> | null,
  N: number,
  search = false,
) {
  const vs = vertices(us.blocks),
    abs = vs.map(d => loopAbscissa(us, d)),
    sign = (d: Record<string, number>) =>
      Object.keys(d)
        .map(k => Math.sign(d[k]) || 1)
        .join(),
    k =
      worst && Object.values(worst).some(v => v !== 0)
        ? vs.findIndex(d => sign(d) === sign(worst))
        : abs.indexOf(Math.max(...abs)),
    step = (d: Record<string, number>) =>
      loopStep(MODELS[st.plant as keyof typeof MODELS].sys(paramsAt(st, us.blocks, d)), K, null, st.tEnd, N);
  return {
    steps: vs.map((d, i) => (abs[i] < 0 ? { d, ...step(d) } : { d, t: [], y: [], u: [] })),
    worst: k,
    nominal: step({}),
    unstable: abs.filter(a => !(a < 0)).length,
    inside: search ? worstInBox(st, us, worst, step) : null,
  };
}

// the worst overshoot and the longest settling time over the box, searched inside it too (see vertexSteps)
function worstInBox(
  st: State,
  us: UStructure,
  worst: Record<string, number> | null,
  step: (d: Record<string, number>) => ReturnType<typeof loopStep>,
) {
  const names = us.blocks.filter(b => b.kind === 'real').map(b => b.name),
    rec = (d: number[]) => Object.fromEntries(names.map((n, i) => [n, d[i]])),
    corners = vertices(us.blocks).map(v => names.map(n => v[n])),
    // the direction of the worst combination for stability, on the border of the box
    top = worst ? Math.max(...names.map(n => Math.abs(worst[n] ?? 0))) : 0,
    dir = top > 0 ? [names.map(n => (worst![n] ?? 0) / top)] : [],
    found = boxWorst(names.length, d => step(rec(d)).m, [m => m.overshoot, m => m.settling], [...corners, ...dir]);
  const of = (w: BoxWorst) => ({
    d: rec(w.d),
    params: paramsAt(st, us.blocks, rec(w.d)),
    value: w.value,
    vertex: w.vertex,
    ...step(rec(w.d)),
  });
  return { overshoot: of(found[0]), settling: of(found[1]) };
}

/** What the panel Structured singular value μ shows for the loop us of the controller K: μ on 40 frequencies over
 *  [lo, hi], the step responses at the vertices of the box (with the worst combination of the parameters), and μ of
 *  robust performance with the weights of the settings when st.upar.rp is on */
export function muPanel(st: State, us: UStructure, K: SS, lo: number, hi: number) {
  const mu = muAnalysis(us, logspace(Math.log10(lo), Math.log10(hi), 40)),
    worst = Number.isFinite(mu.margin.margin) ? mu.margin.values : null;
  return {
    us,
    mu,
    steps: vertexSteps(st, us, K, worst, 600, true),
    rp: st.upar.rp ? rpAnalysis(us, weightS(st.w), st.w.wu, K, mu.w) : null,
    /** the worst combination of the parameters, as their values */
    worst: paramsAt(st, us.blocks, mu.margin.values),
  };
}

/** The frequencies of μ in the panels of μ synthesis, reduction and comparison: 30 over [lo, hi] (μ takes seconds) */
export const muFreqs = (lo: number, hi: number) => logspace(Math.log10(lo), Math.log10(hi), 30);

/** The block of performance: a full complex block from the two outputs of performance (W_S e, W_u u) to the reference */
const PERF: UBlock = { name: 'perf', kind: 'full', rows: 1, cols: 2 };

/** The generalized plant of robust performance: inputs [w; r; u], outputs [z; W_S e; W_u u; e] with e = r − y (the
 *  controller u = K e), for the uncertain plant (inputs [w; u], outputs [z; y]), the weight W_S and the constant W_u;
 *  and the structure of Δ with the block of performance last (the main loop theorem). Single loops only. */
export function rpPlant(us: UStructure, WS: SS, wu: number): { P: Plant; blocks: UBlock[] } {
  const P = us.P,
    q = us.blocks.reduce((t, b) => t + b.rows, 0),
    n = P.n,
    ns = WS.n,
    N = n + ns,
    Bs = WS.B.map(r => r[0]),
    Ds = WS.D[0][0],
    Cy = P.C[q],
    Dy = P.D[q],
    A = Array.from({ length: N }, () => new Array<number>(N).fill(0)),
    B = Array.from({ length: N }, () => new Array<number>(q + 2).fill(0)),
    C = Array.from({ length: q + 3 }, () => new Array<number>(N).fill(0)),
    D = Array.from({ length: q + 3 }, () => new Array<number>(q + 2).fill(0));
  // the input columns of P: w (0…q−1) and u (q); of the generalized plant: w, r (q) and u (q + 1)
  const col = (j: number) => (j < q ? j : q + 1);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) A[i][j] = P.A[i][j];
    for (let j = 0; j <= q; j++) B[i][col(j)] = P.B[i][j];
  }
  // x_s' = A_s x_s + B_s e, e = r − C_y x − D_y [w; u]
  for (let i = 0; i < ns; i++) {
    for (let j = 0; j < ns; j++) A[n + i][n + j] = WS.A[i][j];
    for (let j = 0; j < n; j++) A[n + i][j] = -Bs[i] * Cy[j];
    for (let j = 0; j <= q; j++) B[n + i][col(j)] = -Bs[i] * Dy[j];
    B[n + i][q] = Bs[i];
  }
  for (let i = 0; i < q; i++) {
    for (let j = 0; j < n; j++) C[i][j] = P.C[i][j];
    for (let j = 0; j <= q; j++) D[i][col(j)] = P.D[i][j];
  }
  // W_S e = C_s x_s + D_s e; W_u u; e
  const rowE = (r: number, k: number) => {
    for (let j = 0; j < n; j++) C[r][j] = -k * Cy[j];
    for (let j = 0; j <= q; j++) D[r][col(j)] = -k * Dy[j];
    D[r][q] = k;
  };
  rowE(q, Ds);
  for (let j = 0; j < ns; j++) C[q][n + j] = WS.C[0][j];
  D[q + 1][q + 1] = wu;
  rowE(q + 2, 1);
  return { P: { sys: { A, B, C, D, n: N, m: q + 2, p: q + 3 }, nu: 1, ny: 1 }, blocks: [...us.blocks, PERF] };
}

/** The generalized plant of robust performance with the weights W_S and W_u of the settings */
export const rpOfSettings = (us: UStructure, st: State) => rpPlant(us, weightS(st.w), st.w.wu);

/** μ of robust performance of the controller K (u = K e) over the frequencies w (and, unless refine is false, those
 *  added around the peaks of μ): the frequencies, its bounds and peak, and the nominal performance ‖[W_S S; W_u KS]‖∞ */
export function rpAnalysis(us: UStructure, WS: SS, wu: number, K: SS, w: number[], opts: { refine?: boolean } = {}) {
  const rp = rpPlant(us, WS, wu),
    M = lft(rp.P, K),
    q = M.p - 2,
    Mp: SS = { ...M, B: M.B.map(r => r.slice(q)), C: M.C.slice(q), D: M.D.slice(q).map(r => r.slice(q)), m: 1, p: 2 },
    mu = muFreq(M, rp.blocks, w, { refine: opts.refine ?? true });
  return { w: mu.w, added: mu.added, upper: mu.upper, lower: mu.lower, peak: mu.peakUpper, nominal: hinfnorm(Mp).norm };
}
