// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= H∞ loop shaping (Glover and McFarlane) =================
   The shaped plant G_s = W₂ G W₁ is robustly stabilized against perturbations of its normalized coprime factors.
   With S = I + DᵀD, R = I + DDᵀ and A_r = A − B S⁻¹ DᵀC, X and Z are the stabilizing solutions of
     A_rᵀX + XA_r − X B S⁻¹ Bᵀ X + Cᵀ R⁻¹ C = 0,   A_r Z + Z A_rᵀ − Z Cᵀ R⁻¹ C Z + B S⁻¹ Bᵀ = 0;
   the least γ is γ_min = √(1 + ρ(XZ)) and the largest stability margin ε_max = 1/γ_min. For γ > γ_min the central
   controller (Skogestad and Postlethwaite, Multivariable Feedback Control, sec. 9.4) is
     A_K = A + BF + γ²(Lᵀ)⁻¹ZCᵀ(C + DF),  B_K = γ²(Lᵀ)⁻¹ZCᵀ,  C_K = BᵀX,  D_K = −Dᵀ,
     F = −S⁻¹(DᵀC + BᵀX),  L = (1 − γ²)I + XZ,
   for positive feedback u = K y; this module returns it for the negative feedback of the app (u = −K y gives the
   negated matrices C_K, D_K). The controller then applied to G is W₁ K W₂. */
import { eig, eye, type Mat, mul, scale, solve, sub, transpose, add } from './030-matrix.ts';
import { ric } from './033-riccati.ts';
import { type Plant, type SS, ss, series } from './034-ss.ts';

/** γ_min and ε_max of a shaped plant, with X and Z (null when the plant has no stabilizable and detectable
 *  realization) */
export function ncfMargin(Gs: SS): { gammaMin: number; epsMax: number; X: Mat; Z: Mat } | null {
  const { A, B, C, D, m, p } = Gs,
    Si = solve(add(eye(m), mul(transpose(D), D)), eye(m)),
    Ri = solve(add(eye(p), mul(D, transpose(D))), eye(p)),
    Ar = sub(A, mul(mul(B, Si), mul(transpose(D), C)));
  const X = ric(Ar, mul(mul(B, Si), transpose(B)), mul(mul(transpose(C), Ri), C)),
    Z = ric(transpose(Ar), mul(mul(transpose(C), Ri), C), mul(mul(B, Si), transpose(B)));
  if (!X || !Z) return null;
  const rho = Gs.n ? Math.max(...eig(mul(X, Z)).map(z => Math.hypot(z.re, z.im))) : 0,
    gammaMin = Math.sqrt(1 + rho);
  return { gammaMin, epsMax: 1 / gammaMin, X, Z };
}

/** The central controller of the shaped plant for γ > γ_min (by default 1.1 γ_min), for negative feedback
 *  u = −K y */
export function ncfController(Gs: SS, gammaGiven?: number): { K: SS; gamma: number; gammaMin: number } {
  const mg = ncfMargin(Gs);
  if (!mg) throw new Error('loop shaping: the shaped plant has no stabilizable and detectable realization');
  const gamma = gammaGiven ?? 1.1 * mg.gammaMin;
  if (gamma <= mg.gammaMin) throw new Error('loop shaping: γ must be larger than γ_min');
  const { A, B, C, D, m, n } = Gs,
    { X, Z } = mg,
    g2 = gamma * gamma,
    Si = solve(add(eye(m), mul(transpose(D), D)), eye(m)),
    F = scale(mul(Si, add(mul(transpose(D), C), mul(transpose(B), X))), -1),
    L = add(scale(eye(n), 1 - g2), mul(X, Z)),
    LtiZCt = scale(solve(transpose(L), mul(Z, transpose(C))), g2);
  const Ak = add(add(A, mul(B, F)), mul(LtiZCt, add(C, mul(D, F)))),
    Bk = LtiZCt,
    Ck = mul(transpose(B), X),
    Dk = scale(transpose(D), -1);
  // negative feedback: u = −K y with K = −(positive-feedback controller)
  return { K: ss(Ak, Bk, scale(Ck, -1), scale(Dk, -1)), gamma, gammaMin: mg.gammaMin };
}

/** The controller W₁ K W₂ applied to the plant (negative feedback) */
export const shapedController = (W1: SS, K: SS, W2: SS): SS => series(series(W2, K), W1);

/** The generalized plant whose closed loop with K (negative feedback u = −K y written as the app's u = K e, e = −y)
 *  is [I; K](I + GK)⁻¹[I G]: its H∞ norm is the γ that the controller achieves for G (inputs w₁ at the output, w₂ at
 *  the input; outputs y and u) */
export function ncfPlant(G: SS): Plant {
  const { A, B, C, D, n, m, p } = G,
    Ip = eye(p),
    Im = eye(m),
    Z = (r: number, c: number) => Array.from({ length: r }, () => new Array<number>(c).fill(0));
  // u_app = K e with e = −y: the measurement is −y
  const rowsY = { C, D: Ip.map((r, i) => [...r, ...D[i], ...D[i]]) },
    rowsU = { C: Z(m, n), D: Im.map(r => [...new Array<number>(p).fill(0), ...new Array<number>(m).fill(0), ...r]) };
  return {
    sys: {
      A,
      B: A.map((_, i) => [...new Array<number>(p).fill(0), ...B[i], ...B[i]]),
      C: [...rowsY.C, ...rowsU.C, ...scale(C, -1)],
      D: [...rowsY.D, ...rowsU.D, ...scale(rowsY.D, -1)],
      n,
      m: p + 2 * m,
      p: 2 * p + m,
    },
    nu: m,
    ny: p,
  };
}
