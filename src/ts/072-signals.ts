// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The reference, the disturbance and the measurement noise, and the time response =================
   As LambdaPhi: a kind of reference or of disturbance is one entry of a table of names (059-kinds.ts) and has a
   generator, a
   linear system dg/dt = Γ g (g(0) = g₀) whose first state is the signal (a step 1, a ramp t, a sine sin ωt); the
   response of a system to amp · (the signal), from the time t₀ (on the grid of the samples), is then exact at the
   samples: the system and the generator together are propagated by exp(A h). The measurement noise is a normal
   pseudo-random sequence of a given standard deviation (the same seed, the same noise), held over each step.
   loopResponse() is the response of a closed loop (y and u) to the reference r₁ through the prefilter, to the
   disturbance at the input or at the output of the plant, and to the noise added to every measured output:
     y = T F r + S G d_i + S d_o − T n,   u = K S F r − K S G d_i − K S d_o − K S n
   (u = K e, e = F r − (y + n)). A step reference alone is the step response of 070 scaled by its amplitude. With a
   saturation of the input (|u_i| ≤ u_max), the loop is not linear: it is simulated step by step (saturatedLoop). */
import { expm, type Mat } from './030-matrix.ts';
import { series, type SS } from './034-ss.ts';
import type { DistKind, RefKind, Signals } from './056-signal-kinds.ts';
import { stepResponse, zoh } from './070-response.ts';

// the generators of the signals: (1), (t, 1), (sin ωt, cos ωt)
const GENERATORS: Record<'step' | 'ramp' | 'sine', (w: number) => { G: Mat; g0: number[] }> = {
  step: () => ({ G: [[0]], g0: [1] }),
  ramp: () => ({
    G: [
      [0, 1],
      [0, 0],
    ],
    g0: [0, 1],
  }),
  sine: w => ({
    G: [
      [0, w],
      [-w, 0],
    ],
    g0: [0, 1],
  }),
};
/** The value of a signal at the time t (0 before t0) */
export function signalAt(kind: RefKind | DistKind, amp: number, freq: number, t: number, t0 = 0): number {
  if (kind === 'none' || t < t0 - 1e-12) return 0;
  const s = t - t0;
  return amp * (kind === 'step' ? 1 : kind === 'ramp' ? s : Math.sin(freq * s));
}

/** The response of every output of H to amp · (a signal) at its input j, from the sample k0 = t0/h rounded (zero
 *  before), at N + 1 times from 0 to tEnd; exact at the samples */
export function forcedResponse(
  H: SS,
  j: number,
  kind: 'step' | 'ramp' | 'sine' | 'none',
  amp: number,
  freq: number,
  t0: number,
  tEnd: number,
  N: number,
): number[][] {
  const h = tEnd / N,
    k0 = Math.min(N + 1, Math.max(0, Math.round(t0 / h))),
    y = Array.from({ length: H.p }, () => new Array<number>(N + 1).fill(0));
  if (kind === 'none' || amp === 0 || k0 > N) return y;
  // a step: the step response of 070 (the same numbers), shifted
  if (kind === 'step') {
    // (from 0: the same call as the step response of the results without signals, so the same numbers)
    const s = (k0 === 0 ? stepResponse(H, tEnd, N, j) : stepResponse(H, h * (N - k0) || h, Math.max(1, N - k0), j)).y;
    for (let i = 0; i < H.p; i++) for (let k = k0; k <= N; k++) y[i][k] = amp * s[i][k - k0];
    return y;
  }
  const g = GENERATORS[kind](freq),
    n = H.n,
    q = g.g0.length,
    // [x; z]' = [A, B_j c; 0, Γ] [x; z], the output C x + D_j c z with c = (1, 0, …)
    M: Mat = Array.from({ length: n + q }, (_, r) =>
      Array.from({ length: n + q }, (_, c) =>
        r < n ? (c < n ? H.A[r][c] : c === n ? H.B[r][j] : 0) * h : c >= n ? g.G[r - n][c - n] * h : 0,
      ),
    ),
    E = expm(M);
  let X = [...new Array<number>(n).fill(0), ...g.g0];
  for (let k = k0; k <= N; k++) {
    for (let i = 0; i < H.p; i++) {
      let v = H.D[i][j] * X[n];
      for (let l = 0; l < n; l++) v += H.C[i][l] * X[l];
      y[i][k] = amp * v;
    }
    X = E.map(r => r.reduce((s, a, c) => s + a * X[c], 0));
  }
  return y;
}

/** A uniform pseudo-random sequence in [0, 1) with a fixed seed (mulberry32) */
export function uniformOf(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A normal pseudo-random sequence (mean 0, standard deviation 1) of length count from a seed: the same seed, the same
 *  numbers (mulberry32 and the Box–Muller transform) */
export function normalSequence(seed: number, count: number): number[] {
  const uniform = uniformOf(seed);
  return Array.from(
    { length: count },
    () => Math.sqrt(-2 * Math.log(1 - uniform())) * Math.cos(2 * Math.PI * uniform()),
  );
}
/** The response of every output of H to inputs held over each step (v[j][k] on [t_k, t_k+1)), exact at the samples */
export function heldResponse(H: SS, v: number[][], tEnd: number, N: number): number[][] {
  const h = tEnd / N,
    { n, m } = H,
    M: Mat = Array.from({ length: n + m }, (_, r) =>
      Array.from({ length: n + m }, (_, c) => (r < n ? (c < n ? H.A[r][c] : H.B[r][c - n]) * h : 0)),
    ),
    E = expm(M);
  let x = new Array<number>(n).fill(0);
  const y = Array.from({ length: H.p }, () => new Array<number>(N + 1).fill(0));
  for (let k = 0; k <= N; k++) {
    const u = v.map(r => r[k] ?? 0);
    for (let i = 0; i < H.p; i++) {
      let s = 0;
      for (let l = 0; l < n; l++) s += H.C[i][l] * x[l];
      for (let l = 0; l < m; l++) s += H.D[i][l] * u[l];
      y[i][k] = s;
    }
    const xu = [...x, ...u];
    x = E.slice(0, n).map(r => r.reduce((s, a, c) => s + a * xu[c], 0));
  }
  return y;
}

// the sum of responses of the same size (each scaled by its sign)
const addInto = (to: number[][], from: number[][], k = 1) =>
  to.forEach((r, i) => r.forEach((_, j) => (r[j] += k * from[i][j])));
/** The seed of the measurement noise (fixed: the same noise for every setting) */
const NOISE_SEED = 20261226;

// the noise of every output, its sample k at v[i][k]
function noiseOf(p: number, sd: number, N: number): number[][] {
  const w = normalSequence(NOISE_SEED, p * (N + 1));
  return Array.from({ length: p }, (_, i) => w.slice(i * (N + 1), (i + 1) * (N + 1)).map(x => sd * x));
}
/** A response of the loop: the times, every output and every input at them, and the reference r₁ */
type LoopResponse = { t: number[]; ys: number[][]; us: number[][]; r: number[] };
const mv = (M: Mat, x: number[]) => M.map(r => r.reduce((s, a, i) => s + a * x[i], 0));
/** The response of the loop of the plant G and the controller K (u = K e, e = F r − (y + n)) with every input of the
 *  plant limited to |u_i| ≤ umax (its saturation): the plant, the controller and the prefilter are held over each
 *  step h = tEnd/N, the controller with the error at the start of the step, the plant with the limited input (and the
 *  disturbance at its input), a plant with a direct term with the input of the previous step (no algebraic loop). A
 *  response that grows beyond 10⁶ is cut there (NaN after it). */
function saturatedLoop(G: SS, K: SS, F: SS | null, sig: Signals, tEnd: number, N: number): LoopResponse {
  const h = tEnd / N,
    t = Array.from({ length: N + 1 }, (_, k) => k * h),
    { ref: rs, dist: d } = sig,
    dg = zoh(G, h),
    dk = zoh(K, h),
    df = F ? zoh(F, h) : null,
    n = sig.noise > 0 ? noiseOf(G.p, sig.noise, N) : null,
    dch = Math.min(d.ch, (d.where === 'input' ? G.m : G.p) - 1),
    ys = Array.from({ length: G.p }, () => new Array<number>(N + 1).fill(NaN)),
    us = Array.from({ length: G.m }, () => new Array<number>(N + 1).fill(NaN)),
    r = t.map(x => signalAt(rs.kind, rs.amp, rs.freq, x));
  let xg = Array.from({ length: G.n }, (_, i) => sig.x0?.[i] ?? 0),
    xk = new Array<number>(K.n).fill(0),
    xf = new Array<number>(F ? F.n : 0).fill(0),
    w = new Array<number>(G.m).fill(0);
  for (let k = 0; k <= N; k++) {
    // the reference (r₁ only) through the prefilter, the disturbance now, the output and the error
    const rv = Array.from({ length: G.p }, (_, i) => (i ? 0 : r[k])),
      rf = F ? mv(F.C, xf).map((v, i) => v + mv(F.D, rv)[i]) : rv,
      dk0 = signalAt(d.kind, d.amp, d.freq, t[k], d.t0),
      y = mv(G.C, xg).map((v, i) => v + mv(G.D, w)[i] + (d.where === 'output' && i === dch ? dk0 : 0)),
      e = y.map((v, i) => rf[i] - v - (n ? n[i][k] : 0)),
      u = mv(K.C, xk).map((v, i) => Math.max(-sig.sat, Math.min(sig.sat, v + mv(K.D, e)[i])));
    if (y.some(v => !Number.isFinite(v) || Math.abs(v) > 1e6)) break;
    y.forEach((v, i) => (ys[i][k] = v));
    u.forEach((v, i) => (us[i][k] = v));
    w = u.map((v, i) => v + (d.where === 'input' && i === dch ? dk0 : 0));
    xg = mv(dg.Phi, xg).map((x, i) => x + mv(dg.Gam, w)[i]);
    xk = mv(dk.Phi, xk).map((x, i) => x + mv(dk.Gam, e)[i]);
    if (df) xf = mv(df.Phi, xf).map((x, i) => x + mv(df.Gam, rv)[i]);
  }
  return { t, ys, us, r };
}

/** The response of a closed loop (its loop functions with the plant G and the controller K; F the prefilter, null:
 *  none) to the signals: every output y, every input u and the reference r₁, at N + 1 times from 0 to tEnd; with a
 *  saturation of the input, the simulation of saturatedLoop */
export function loopResponse(
  G: SS,
  K: SS,
  lf: { S: SS; T: SS; KS: SS },
  F: SS | null,
  sig: Signals,
  tEnd: number,
  N: number,
): LoopResponse {
  if (sig.sat > 0) return saturatedLoop(G, K, F, sig, tEnd, N);
  const h = tEnd / N,
    // (as 070: k h)
    t = Array.from({ length: N + 1 }, (_, k) => k * h),
    ref = (H: SS) => (F ? series(F, H) : H),
    { ref: rs, dist: d } = sig,
    ys = forcedResponse(ref(lf.T), 0, rs.kind, rs.amp, rs.freq, 0, tEnd, N),
    us = forcedResponse(ref(lf.KS), 0, rs.kind, rs.amp, rs.freq, 0, tEnd, N);
  if (d.kind !== 'none') {
    // at the input: S G and K S G (= T_I); at the output: S and K S
    const input = d.where === 'input',
      ch = Math.min(d.ch, (input ? G.m : G.p) - 1),
      toY = input ? series(G, lf.S) : lf.S,
      toU = input ? series(G, lf.KS) : lf.KS;
    addInto(ys, forcedResponse(toY, ch, d.kind, d.amp, d.freq, d.t0, tEnd, N));
    addInto(us, forcedResponse(toU, ch, d.kind, d.amp, d.freq, d.t0, tEnd, N), -1);
  }
  if (sig.noise > 0) {
    const v = noiseOf(G.p, sig.noise, N);
    addInto(ys, heldResponse(lf.T, v, tEnd, N), -1);
    addInto(us, heldResponse(lf.KS, v, tEnd, N), -1);
  }
  if (sig.x0?.some(x => x !== 0)) {
    const free = freeResponse(G, K, sig.x0, tEnd, N);
    addInto(ys, free.ys);
    addInto(us, free.us);
  }
  return { t, ys, us, r: t.map(x => signalAt(rs.kind, rs.amp, rs.freq, x)) };
}

/** The response of the loop of G and K (u = K e, e = −y) with no signal from the initial state x0 of the plant (the
 *  controller at 0), at N + 1 times from 0 to tEnd: every output and every input. The closed loop is
 *  [x; x_K]' = [A − B D_K C, B C_K; −B_K C, A_K] [x; x_K], y = C x, u = C_K x_K − D_K C x (a plant with no direct
 *  term: the physical models) */
function freeResponse(G: SS, K: SS, x0: number[], tEnd: number, N: number): { ys: number[][]; us: number[][] } {
  const h = tEnd / N,
    n = G.n,
    nk = K.n,
    // D_K C
    DKC = K.D.map(r => Array.from({ length: n }, (_, l) => r.reduce((s, d, i) => s + d * G.C[i][l], 0))),
    A: Mat = Array.from({ length: n + nk }, (_, r) =>
      Array.from({ length: n + nk }, (_, c) => {
        if (r < n && c < n) return G.A[r][c] - G.B[r].reduce((s, b, j) => s + b * DKC[j][c], 0);
        if (r < n) return G.B[r].reduce((s, b, j) => s + b * K.C[j][c - n], 0);
        if (c < n) return -K.B[r - n].reduce((s, b, i) => s + b * G.C[i][c], 0);
        return K.A[r - n][c - n];
      }),
    ),
    E = expm(A.map(r => r.map(a => a * h)));
  let x = [...x0.slice(0, n), ...new Array<number>(n - Math.min(n, x0.length) + nk).fill(0)];
  const ys = Array.from({ length: G.p }, () => new Array<number>(N + 1).fill(0)),
    us = Array.from({ length: G.m }, () => new Array<number>(N + 1).fill(0));
  for (let k = 0; k <= N; k++) {
    const xg = x.slice(0, n),
      xk = x.slice(n);
    for (let i = 0; i < G.p; i++) ys[i][k] = G.C[i].reduce((s, c, l) => s + c * xg[l], 0);
    for (let j = 0; j < G.m; j++)
      us[j][k] = K.C[j].reduce((s, c, l) => s + c * xk[l], 0) - DKC[j].reduce((s, d, l) => s + d * xg[l], 0);
    x = mv(E, x);
  }
  return { ys, us };
}
