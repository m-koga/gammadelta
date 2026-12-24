// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= H∞ control =================
   The standard problem: for a generalized plant P (inputs w, u; outputs z, y) find a controller u = K y that
   stabilizes the loop and makes ‖F_l(P, K)‖∞ < γ.
   - Assumptions (checked): D₁₁ = 0 (a plant with D₁₁ ≠ 0 is not yet handled), D₁₂ of full column rank, D₂₁ of full
     row rank. u and y are first scaled so that D₁₂ᵀD₁₂ = I and D₂₁D₂₁ᵀ = I (Cholesky factors); D₂₂ is put back at
     the end (u = K₀ (y − D₂₂ u)).
   - For a level γ, with the scaled matrices (Zhou, Doyle and Glover, Robust and Optimal Control, ch. 17, relaxing
     the assumption D₁₂ᵀC₁ = 0, B₁D₂₁ᵀ = 0), X∞ is the stabilizing solution of
       (A − B₂D₁₂ᵀC₁)ᵀX + X(A − B₂D₁₂ᵀC₁) − X(B₂B₂ᵀ − γ⁻²B₁B₁ᵀ)X + C₁ᵀ(I − D₁₂D₁₂ᵀ)C₁ = 0
     and Y∞ of the dual equation; a controller exists exactly when both exist, X∞ ⪰ 0, Y∞ ⪰ 0 and ρ(X∞Y∞) < γ².
     The central controller is
       Â = A + γ⁻²B₁B₁ᵀX∞ + B₂F + Z L (C₂ + γ⁻²D₂₁B₁ᵀX∞),  B_K = −Z L,  C_K = F,  D_K = 0,
     F = −(B₂ᵀX∞ + D₁₂ᵀC₁), L = −(Y∞C₂ᵀ + B₁D₂₁ᵀ), Z = (I − γ⁻²Y∞X∞)⁻¹.
   - The least γ (γ_opt) is found by bisection; the controller is made for a γ a little above it (by default 1.1
     γ_opt), where the equations are well conditioned. */
import { eig, eye, type Mat, mul, rows, scale, solve, sub, transpose, add, zeros } from './030-matrix.ts';
import { minEig, ric, normF } from './033-riccati.ts';
import { blocks, lft, type Plant, type SS, ss } from './034-ss.ts';
import { hinfnorm, isStable } from './035-norms.ts';

/** The lower Cholesky factor L of a symmetric positive definite matrix (M = L Lᵀ), or null */
export function chol(M: Mat): Mat | null {
  const n = rows(M),
    L = zeros(n, n);
  for (let j = 0; j < n; j++) {
    let d = M[j][j];
    for (let k = 0; k < j; k++) d -= L[j][k] * L[j][k];
    if (!(d > 1e-14 * Math.max(1, Math.abs(M[j][j])))) return null;
    L[j][j] = Math.sqrt(d);
    for (let i = j + 1; i < n; i++) {
      let s = M[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      L[i][j] = s / L[j][j];
    }
  }
  return L;
}

/** What the test of a level γ found */
export interface Level {
  gamma: number;
  ok: boolean;
  /** why it failed: no X∞, no Y∞, X∞ or Y∞ not positive semidefinite, ρ(X∞Y∞) ≥ γ² */
  reason?: 'X' | 'Y' | 'Xpsd' | 'Ypsd' | 'coupling';
  X?: Mat;
  Y?: Mat;
  rho?: number;
}

// the scaled problem of a plant
function scaledProblem(P: Plant) {
  const b = blocks(P),
    big = Math.max(1, normF(b.D12), normF(b.D21));
  if (b.D11.some(r => r.some(x => Math.abs(x) > 1e-12 * big)))
    throw new Error('H∞ synthesis: D11 must be zero (a plant with D11 ≠ 0 is not handled yet)');
  const Lu = chol(mul(transpose(b.D12), b.D12));
  if (!Lu) throw new Error('H∞ synthesis: D12 must have full column rank');
  const Ly = chol(mul(b.D21, transpose(b.D21)));
  if (!Ly) throw new Error('H∞ synthesis: D21 must have full row rank');
  const Tu = transpose(solve(Lu, eye(b.nu))),
    Ty = solve(Ly, eye(b.ny));
  return {
    ...b,
    Tu,
    Ty,
    B2: mul(b.B2, Tu),
    D12: mul(b.D12, Tu),
    C2: mul(Ty, b.C2),
    D21: mul(Ty, b.D21),
  };
}

type Scaled = ReturnType<typeof scaledProblem>;

// the test of a level, on the scaled problem
function level(q: Scaled, gamma: number): Level {
  const g2 = gamma * gamma,
    { A, B1, B2, C1, C2, D12, D21, n } = q,
    tB = (M: Mat) => transpose(M);
  const Ax = sub(A, mul(mul(B2, tB(D12)), C1)),
    Rx = sub(mul(B2, tB(B2)), scale(mul(B1, tB(B1)), 1 / g2)),
    Qx = mul(mul(tB(C1), sub(eye(rows(D12)), mul(D12, tB(D12)))), C1);
  const X = ric(Ax, Rx, Qx);
  if (!X) return { gamma, ok: false, reason: 'X' };
  const Ay = sub(A, mul(mul(B1, tB(D21)), C2)),
    Ry = sub(mul(tB(C2), C2), scale(mul(tB(C1), C1), 1 / g2)),
    Qy = mul(mul(B1, sub(eye(q.nw), mul(tB(D21), D21))), tB(B1));
  const Y = ric(tB(Ay), Ry, Qy);
  if (!Y) return { gamma, ok: false, reason: 'Y', X };
  const tol = 1e-9 * Math.max(1, normF(X), normF(Y));
  if (n && minEig(X) < -tol) return { gamma, ok: false, reason: 'Xpsd', X, Y };
  if (n && minEig(Y) < -tol) return { gamma, ok: false, reason: 'Ypsd', X, Y };
  const rho = n ? Math.max(...eig(mul(X, Y)).map(z => Math.hypot(z.re, z.im))) : 0;
  if (rho >= g2 * (1 - 1e-9)) return { gamma, ok: false, reason: 'coupling', X, Y, rho };
  return { gamma, ok: true, X, Y, rho };
}

/** Whether a controller with ‖F_l(P, K)‖∞ < γ exists, with X∞ and Y∞ */
export const hinfLevel = (P: Plant, gamma: number): Level => level(scaledProblem(P), gamma);

/** The central controller for a level γ that passes the test (throws otherwise) */
export function hinfController(P: Plant, gamma: number): SS {
  const q = scaledProblem(P),
    t = level(q, gamma);
  if (!t.ok || !t.X || !t.Y) throw new Error(`H∞ synthesis: no controller for γ = ${gamma}`);
  const g2 = gamma * gamma,
    { A, B1, B2, C1, C2, D12, D21, n } = q,
    X = t.X,
    Y = t.Y,
    tB = (M: Mat) => transpose(M);
  const F = scale(add(mul(tB(B2), X), mul(tB(D12), C1)), -1),
    L = scale(add(mul(Y, tB(C2)), mul(B1, tB(D21))), -1),
    Z = solve(sub(eye(n), scale(mul(Y, X), 1 / g2)), eye(n)),
    ZL = mul(Z, L);
  let Ak = add(
    add(add(A, scale(mul(mul(B1, tB(B1)), X), 1 / g2)), mul(B2, F)),
    mul(ZL, add(C2, scale(mul(mul(D21, tB(B1)), X), 1 / g2))),
  );
  // back to the unscaled u and y: u = Tu ũ, ỹ = Ty y
  const Bk = mul(scale(ZL, -1), q.Ty),
    Ck = mul(q.Tu, F);
  // D₂₂: u = K₀ (y − D₂₂ u), with D_K = 0
  if (q.D22.some(r => r.some(x => x !== 0))) Ak = sub(Ak, mul(mul(Bk, q.D22), Ck));
  return ss(Ak, Bk, Ck, zeros(q.nu, q.ny));
}

/** The result of the H∞ synthesis */
export interface HinfResult {
  /** the least γ, to the relative accuracy of the bisection */
  gammaOpt: number;
  /** the γ of the controller */
  gamma: number;
  K: SS;
  /** ‖F_l(P, K)‖∞ of the controller */
  achieved: number;
  /** the levels tested in the bisection */
  steps: Level[];
}

/** The H∞ synthesis: γ_opt by bisection (relative accuracy tol), then the central controller for factor·γ_opt (or
 *  the given γ) */
export function hinfsyn(P: Plant, opts: { factor?: number; gamma?: number; tol?: number } = {}): HinfResult {
  const q = scaledProblem(P),
    tol = opts.tol ?? 1e-4,
    steps: Level[] = [];
  const test = (g: number) => {
    const t = level(q, g);
    steps.push({ gamma: g, ok: t.ok, reason: t.reason, rho: t.rho });
    return t.ok;
  };
  let hi = 1;
  while (!test(hi)) {
    hi *= 2;
    if (hi > 1e9) throw new Error('H∞ synthesis: no stabilizing controller (check stabilizability and detectability)');
  }
  let lo = hi / 2;
  while (lo > 1e-9 && test(lo)) {
    hi = lo;
    lo /= 2;
  }
  while ((hi - lo) / hi > tol) {
    const mid = (lo + hi) / 2;
    if (test(mid)) hi = mid;
    else lo = mid;
  }
  let gamma = opts.gamma ?? (opts.factor ?? 1.1) * hi;
  if (gamma < hi) gamma = hi;
  const K = hinfController(P, gamma),
    CL = lft(P, K);
  if (!isStable(CL)) throw new Error('H∞ synthesis: the closed loop is not stable');
  return { gammaOpt: hi, gamma, K, achieved: hinfnorm(CL).norm, steps };
}

/** The generalized plant of the mixed-sensitivity problem: w the reference, e = w − G u the controller's input, and
 *  z = [W_S e; W_u u; W_T G u] (each weight optional) */
export function mixsynPlant(G: SS, WS: SS | null, Wu: SS | null, WT: SS | null): Plant {
  const p = G.p,
    m = G.m;
  // the signals as rows over [x_G; x_S; x_u; x_T | w; u]
  const parts = [G, WS, Wu, WT].map(s => (s ? s.n : 0)),
    nTot = parts.reduce((s, x) => s + x, 0),
    off = parts.map((_, i) => parts.slice(0, i).reduce((s, x) => s + x, 0)),
    A = zeros(nTot, nTot),
    B = zeros(nTot, p + m),
    put = (M: Mat, r0: number, c0: number, src: Mat, k = 1) =>
      src.forEach((row, i) => row.forEach((x, j) => (M[r0 + i][c0 + j] += k * x)));
  // e = w − C_G x_G − D_G u ; y_G = C_G x_G + D_G u
  const eRow = { C: zeros(p, nTot), D: zeros(p, p + m) };
  put(eRow.C, 0, off[0], G.C, -1);
  put(eRow.D, 0, 0, eye(p));
  put(eRow.D, 0, p, G.D, -1);
  const yRow = { C: zeros(p, nTot), D: zeros(p, p + m) };
  put(yRow.C, 0, off[0], G.C);
  put(yRow.D, 0, p, G.D);
  const uRow = { C: zeros(m, nTot), D: zeros(m, p + m) };
  put(uRow.D, 0, p, eye(m));
  put(A, off[0], off[0], G.A);
  put(B, off[0], p, G.B);
  const C: Mat = [],
    D: Mat = [];
  const weight = (W: SS | null, k: number, input: { C: Mat; D: Mat }) => {
    if (!W) return;
    if (W.m !== input.C.length) throw new Error('mixsyn: a weight does not fit the plant');
    put(A, off[k], off[k], W.A);
    put(A, off[k], 0, mul0(W.B, input.C, W.n));
    put(B, off[k], 0, mul0(W.B, input.D, W.n));
    const Cz = zeros(W.p, nTot);
    put(Cz, 0, off[k], W.C);
    put(Cz, 0, 0, mul(W.D, input.C));
    C.push(...Cz);
    D.push(...mul(W.D, input.D));
  };
  weight(WS, 1, eRow);
  weight(Wu, 2, uRow);
  weight(WT, 3, yRow);
  C.push(...eRow.C);
  D.push(...eRow.D);
  return { sys: { A, B, C, D, n: nTot, m: p + m, p: D.length }, nu: m, ny: p };
}

// a product whose result has r rows (also when r = 0)
const mul0 = (X: Mat, Y: Mat, r: number): Mat => (r ? mul(X, Y) : []);
