// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Sampled-data systems =================
   The second textbook, chapter 13: a continuous plant with a digital controller, its input held over each period h
   (zero-order hold) and its output sampled every h.
   - The response between the samples: the plant is advanced over each period in M steps with the held input.
   - Lifting by fast sampling (fast-sample, fast-hold): the continuous signals w and z of a generalized plant P are
     replaced by their values at N instants of each period (w held over h/N), u is held over the whole period and y
     sampled at its start. One period of P is then a discrete system of the slow rate, P_N, with the inputs
     [w₀ … w_{N−1}; u] and the outputs [z₀ … z_{N−1}; y] (δ = h/N, Φ = e^{Aδ}, Γᵢ = ∫₀^δ e^{Aτ}dτ Bᵢ):
       x_{j+1} = Φx_j + Γ₁w_j + Γ₂u,  z_j = C₁x_j + D₁₁w_j + D₁₂u,  y = C₂x₀ + D₂₁w₀.
     The H∞ norm of the closed loop of P_N (the energies of w and z both scaled by δ) tends to the sampled-data H∞
     norm, the L₂ gain of the hybrid loop, as N grows; N = 1 sees the signals at the samples only.
   - The discrete H∞ norm and the discrete H∞ design through the bilinear map z = (α + s)/(α − s), α = 2/h, which keeps
     the H∞ norm; the continuous problem (with its D₁₁ ≠ 0) is solved by the LMIs of 048-hinflmi.ts (its D₂₂ shifted
     out and put back), and the controller mapped back to discrete time.
   The continuous design discretized by Tustin, the discrete design at the samples (N = 1) and the sampled-data
   design (N) are compared by the sampled-data norm (a large N), their responses between the samples and their
   norms over a range of periods. */
import { add, expm, eye, inv, type Mat, mul, scale, solve, sub, zeros } from './030-matrix.ts';
import { append, gain, lft, type Plant, series, type SS, ss, tf } from './034-ss.ts';
import { hinfnorm } from './035-norms.ts';
import { mixsynPlant } from './036-hinf.ts';
import { hinfLmi } from './048-hinflmi.ts';
import { weightS, weightT, weightU } from './050-models.ts';
import { c2d, spectralRadius } from './071-discrete.ts';
import { loopStep } from './086-specs.ts';

/** The generalized plant of mixed sensitivity (one input and output) whose reference r = W_r w comes through the
 *  low-pass W_r(s) = (ω_r/(s + ω_r))²: the exogenous input then reaches the sampler only through strictly proper
 *  systems (D₂₁ = 0), as a sampled-data problem needs; a w that reaches the sampler directly is aliased (a component
 *  at the sampling frequency looks constant at the samples) */
export function sdPlant(G: SS, WS: SS, Wu: SS, WT: SS, wr: number): Plant {
  const P = mixsynPlant(G, WS, Wu, WT),
    Wr = tf([wr * wr], [1, 2 * wr, wr * wr]);
  return { ...P, sys: series(append(Wr, gain([[1]])), P.sys) };
}

/** Φ = e^{Aδ} and Γ = ∫₀^δ e^{Aτ}dτ B */
function zohParts(A: Mat, B: Mat, delta: number): { Phi: Mat; Gam: Mat } {
  const n = A.length,
    m = B[0]?.length ?? 0,
    M: Mat = Array.from({ length: n + m }, (_, i) =>
      Array.from({ length: n + m }, (_, k) => (i < n ? (k < n ? A[i][k] : B[i][k - n]) * delta : 0)),
    ),
    E = expm(M);
  return { Phi: E.slice(0, n).map(r => r.slice(0, n)), Gam: E.slice(0, n).map(r => r.slice(n)) };
}

/** The lifted discrete plant P_N of one period h with N fast samples (see the head of the file); D₂₂ of P must be 0 */
export function liftPlant(P: Plant, h: number, N: number): Plant {
  const { A, B, C, D, n, m, p } = P.sys,
    nw = m - P.nu,
    nz = p - P.ny,
    B1 = B.map(r => r.slice(0, nw)),
    B2 = B.map(r => r.slice(nw)),
    C1 = C.slice(0, nz),
    C2 = C.slice(nz),
    D11 = D.slice(0, nz).map(r => r.slice(0, nw)),
    D12 = D.slice(0, nz).map(r => r.slice(nw)),
    D21 = D.slice(nz).map(r => r.slice(0, nw)),
    { Phi, Gam: G1 } = zohParts(A, B1, h / N),
    G2 = zohParts(A, B2, h / N).Gam;
  // the state after j fast steps: x_j = Phi^j x₀ + Σ_{i<j} Phi^{j−1−i}(G1 w_i + G2 u); powers[j] = Phi^j
  const powers: Mat[] = [eye(n)];
  for (let j = 1; j <= N; j++) powers.push(mul(Phi, powers[j - 1]));
  // S[j] = Σ_{i<j} Phi^{j−1−i} G2 (the effect of the held u after j steps)
  const Su: Mat[] = [zeros(n, P.nu)];
  for (let j = 1; j <= N; j++) Su.push(add(mul(Phi, Su[j - 1]), G2));
  const NW = N * nw,
    NZ = N * nz,
    Bl = zeros(n, NW + P.nu),
    Cl = zeros(NZ + P.ny, n),
    Dl = zeros(NZ + P.ny, NW + P.nu),
    put = (M: Mat, r0: number, c0: number, S: Mat) =>
      S.forEach((row, i) => row.forEach((x, k) => (M[r0 + i][c0 + k] = x)));
  for (let i = 0; i < N; i++) put(Bl, 0, i * nw, mul(powers[N - 1 - i], G1));
  put(Bl, 0, NW, Su[N]);
  for (let j = 0; j < N; j++) {
    put(Cl, j * nz, 0, mul(C1, powers[j]));
    for (let i = 0; i < j; i++) put(Dl, j * nz, i * nw, mul(mul(C1, powers[j - 1 - i]), G1));
    put(Dl, j * nz, j * nw, D11);
    put(Dl, j * nz, NW, add(mul(C1, Su[j]), D12));
  }
  put(Cl, NZ, 0, C2);
  put(Dl, NZ, 0, D21);
  return { sys: ss(powers[N], Bl, Cl, Dl), nu: P.nu, ny: P.ny };
}

/** The continuous system of a discrete one by z = (α + s)/(α − s), which keeps the H∞ norm */
export function toContinuous(G: SS, alpha: number): SS {
  if (!G.n) return G;
  const W = inv(add(G.A, eye(G.n))),
    k = Math.sqrt(2 * alpha);
  return ss(
    scale(mul(W, sub(G.A, eye(G.n))), alpha),
    scale(mul(W, G.B), k),
    scale(mul(G.C, W), k),
    sub(G.D, mul(mul(G.C, W), G.B)),
  );
}
/** The discrete system of a continuous one by s = α(z − 1)/(z + 1), the inverse of toContinuous */
export function toDiscrete(G: SS, alpha: number): SS {
  if (!G.n) return G;
  const W = inv(sub(scale(eye(G.n), alpha), G.A)),
    k = Math.sqrt(2 * alpha);
  return ss(
    mul(add(scale(eye(G.n), alpha), G.A), W),
    scale(mul(W, G.B), k),
    scale(mul(G.C, W), k),
    add(G.D, mul(mul(G.C, W), G.B)),
  );
}

/** The H∞ norm of a discrete system, max over θ of σ̄(G(e^{jθ})) (Infinity when unstable) */
export function dhinfnorm(G: SS, h: number): number {
  if (G.n && !(spectralRadius(G) < 1)) return Infinity;
  return hinfnorm(toContinuous(G, 2 / h)).norm;
}

/** The sampled-data H∞ norm of the loop of P and the discrete controller Kd, approximated by lifting with N fast
 *  samples (N = 1: the norm at the samples) */
export function sdNorm(P: Plant, Kd: SS, h: number, N: number): number {
  return dhinfnorm(lft(liftPlant(P, h, N), Kd), h);
}

// the controller of the plant with D₂₂ ≠ 0 from the controller K0 of the plant with D₂₂ = 0: u = K0(y − D₂₂u)
function shiftBack(K0: SS, D22: Mat): SS {
  const Mi = solve(add(eye(K0.p), mul(K0.D, D22)), eye(K0.p)),
    BD = mul(K0.B, D22);
  return ss(sub(K0.A, mul(mul(BD, Mi), K0.C)), sub(K0.B, mul(mul(BD, Mi), K0.D)), mul(Mi, K0.C), mul(Mi, K0.D));
}

/** The discrete H∞ design for the lifted plant P_N (N = 1: at the samples): the discrete controller, its γ and the
 *  norm it achieves (Infinity when the design fails) */
export function sdDesign(P: Plant, h: number, N: number, factor = 1.1): { K: SS; gamma: number; achieved: number } {
  const alpha = 2 / h,
    Pd = liftPlant(P, h, N),
    c = toContinuous(Pd.sys, alpha),
    nz = c.p - P.ny,
    nw = c.m - P.nu,
    D22 = c.D.slice(nz).map(r => r.slice(nw)),
    P0: Plant = {
      sys: { ...c, D: c.D.map((r, i) => (i < nz ? r : r.map((x, k) => (k < nw ? x : 0)))) },
      nu: P.nu,
      ny: P.ny,
    },
    r = hinfLmi(P0, { factor });
  const K = toDiscrete(shiftBack(r.K, D22), alpha);
  let achieved = Infinity;
  try {
    achieved = dhinfnorm(lft(Pd, K), h);
  } catch {
    achieved = Infinity;
  }
  return { K, gamma: r.gamma, achieved };
}

/** The step response of the sampled-data loop of the continuous plant G (one input and output) and the discrete
 *  controller Kd (u = Kd e, e = r − y sampled every h, u held), with M points in each period, to the time tEnd: the
 *  continuous y and u, and y at the samples */
export function sdStep(G: SS, Kd: SS, h: number, tEnd: number, M = 20, r = 1) {
  const { Phi, Gam } = zohParts(G.A, G.B, h / M),
    periods = Math.max(1, Math.min(4000, Math.round(tEnd / h))),
    dG = G.D[0][0],
    dK = Kd.D[0][0];
  let x = new Array<number>(G.n).fill(0),
    xk = new Array<number>(Kd.n).fill(0);
  const t: number[] = [],
    y: number[] = [],
    u: number[] = [],
    tk: number[] = [],
    yk: number[] = [],
    dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
  for (let k = 0; k < periods; k++) {
    const yc = dot(G.C[0], x),
      // u = C_K x_K + D_K (r − y_c − D_G u)
      uk = (dot(Kd.C[0], xk) + dK * (r - yc)) / (1 + dK * dG),
      ek = r - yc - dG * uk;
    tk.push(k * h);
    yk.push(yc + dG * uk);
    for (let j = 0; j < M; j++) {
      t.push(k * h + (j * h) / M);
      y.push(dot(G.C[0], x) + dG * uk);
      u.push(uk);
      x = Phi.map((row, i) => dot(row, x) + Gam[i][0] * uk);
    }
    xk = Kd.A.map((row, i) => dot(row, xk) + Kd.B[i][0] * ek);
  }
  return { t, y, u, tk, yk };
}

/** The lifting used to evaluate the sampled-data norm */
export const SD_EVAL_N = 32;

/** The sampled-data problem of the settings: sdPlant with the weights of mixed sensitivity and the bandwidth ω_r */
export const sdProblem = (G: SS, w: Record<string, number>, wr: number): Plant =>
  sdPlant(G, weightS(w), weightU(w), weightT(w), wr);

/** A discrete controller in the sampled-data loop: its norm at the samples (N = 1), its sampled-data norm, the
 *  spectral radius of the loop at the samples, and its step response with the peaks between and at the samples */
export function sdEvaluate(P: Plant, G: SS, Kd: SS, h: number, tEnd: number) {
  const rho = spectralRadius(lft(liftPlant(P, h, 1), Kd)),
    stable = rho < 1,
    safe = (f: () => number) => {
      try {
        return stable ? f() : Infinity;
      } catch {
        return NaN;
      }
    },
    step = sdStep(G, Kd, h, tEnd, 20);
  return {
    n1: safe(() => sdNorm(P, Kd, h, 1)),
    sd: safe(() => sdNorm(P, Kd, h, SD_EVAL_N)),
    rho,
    stable,
    step,
    peak: stable ? Math.max(...step.y) : NaN,
    peakSamples: stable ? Math.max(...step.yk) : NaN,
  };
}

/** The norm of the continuous loop of the same problem (no sampling) and its step response */
export function sdContinuous(P: Plant, G: SS, K: SS, tEnd: number) {
  const s = loopStep(G, K, null, tEnd, 800);
  let norm = Infinity;
  try {
    norm = hinfnorm(lft(P, K)).norm;
  } catch {
    norm = NaN;
  }
  return { norm, t: s.t, y: s.y };
}

/** The periods of the sweep about h */
/** The discrete controllers the panel compares at the period h: the continuous K discretized by Tustin ('tustin'),
 *  the H∞ design at the samples ('discrete', N = 1) and the sampled-data design with N fast samples ('sampled');
 *  null when a design fails */
export function sdController(
  P: Plant,
  K: SS,
  h: number,
  kind: 'tustin' | 'discrete' | 'sampled',
  N: number,
): SS | null {
  if (kind === 'tustin') return c2d(K, h, 'tustin');
  try {
    const d = sdDesign(P, h, kind === 'discrete' ? 1 : N);
    return Number.isFinite(d.achieved) ? d.K : null;
  } catch {
    return null;
  }
}
export const sdPeriods = (h: number): number[] => [0.5, 0.75, 1, 1.5, 2, 3].map(f => f * h);
