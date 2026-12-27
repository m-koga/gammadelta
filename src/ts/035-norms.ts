// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Norms of systems =================
   - The H2 norm of a stable, strictly proper system: ‖G‖₂ = √tr(C W Cᵀ), W the controllability Gramian.
   - The H∞ norm ‖G‖∞ = sup_ω σ̄(G(jω)) by the algorithm of Bruinsma and Steinbuch (1990), a faster form of that of
     Boyd, Balakrishnan and Kabamba: for a level γ above a lower bound, the frequencies where σ̄(G(jω)) = γ are the
     imaginary eigenvalues jω of the Hamiltonian matrix
       H(γ) = [A − B R⁻¹ Dᵀ C,  −γ B R⁻¹ Bᵀ;  γ Cᵀ S⁻¹ C,  −Aᵀ + Cᵀ D R⁻¹ Bᵀ],  R = DᵀD − γ²I, S = DDᵀ − γ²I;
     the largest σ̄ at the middles of the intervals they bound is the next lower bound. It stops when H(γ) has no
     imaginary eigenvalue for γ = (1 + 2·tol)·(lower bound), so the norm is known to the relative accuracy tol.
     For an unstable system without poles on the imaginary axis the same gives the L∞ norm. */
import { eig, eye, type Mat, mul, scale, solve, sub, transpose, add } from './030-matrix.ts';
import { freqFn } from './031-complex.ts';
import { csigmaMax, singularValues } from './032-svd.ts';
import { ctrbGramian, spectralAbscissa } from './033-riccati.ts';
import { freq, type SS } from './034-ss.ts';

/** Whether every pole has a negative real part */
export const isStable = (G: SS): boolean => !G.n || spectralAbscissa(G.A) < 0;

/** The H2 norm of a stable system (Infinity when D ≠ 0 or it is unstable) */
export function h2norm(G: SS): number {
  if (G.D.some(r => r.some(x => x !== 0)) || !isStable(G)) return Infinity;
  if (!G.n) return 0;
  const W = ctrbGramian(G.A, G.B),
    M = mul(mul(G.C, W), transpose(G.C));
  return Math.sqrt(
    Math.max(
      0,
      M.reduce((s, r, i) => s + r[i], 0),
    ),
  );
}

/** The largest singular value of G(jω) */
const sigmaMax = (G: SS, w: number): number => csigmaMax(freq(G, w));

/** The H∞ norm (the L∞ norm of an unstable system) and the frequency where it is reached (Infinity when it is
 *  reached as ω → ∞; then the norm is σ̄(D)); Infinity as the norm when a pole is on the imaginary axis */
export function hinfnorm(G: SS, tol = 1e-9): { norm: number; freq: number } {
  const sD = G.m && G.p ? singularValues(G.D)[0] : 0;
  if (!G.n) return { norm: sD, freq: Infinity };
  const poles = eig(G.A),
    big = Math.max(1, ...poles.map(z => Math.hypot(z.re, z.im)));
  if (poles.some(z => Math.abs(z.re) < 1e-12 * big)) return { norm: Infinity, freq: 0 };
  // the first lower bound: ω = 0, ∞ and the frequencies of the poles
  let best = sD,
    wBest = Infinity;
  const tryW = (w: number) => {
    const s = sigmaMax(G, w);
    if (s > best) {
      best = s;
      wBest = w;
    }
  };
  tryW(0);
  for (const z of poles) {
    tryW(Math.abs(z.im));
    tryW(Math.hypot(z.re, z.im));
  }
  if (best === 0) return { norm: 0, freq: 0 };
  const { A, B, C, D } = G;
  for (let it = 0; it < 60; it++) {
    const g = (1 + 2 * tol) * best,
      R = sub(mul(transpose(D), D), scale(eye(G.m), g * g)),
      S = sub(mul(D, transpose(D)), scale(eye(G.p), g * g)),
      Ri = solve(R, eye(G.m)),
      Si = solve(S, eye(G.p)),
      A11 = sub(A, mul(mul(B, Ri), mul(transpose(D), C))),
      A12 = scale(mul(mul(B, Ri), transpose(B)), -g),
      A21 = scale(mul(mul(transpose(C), Si), C), g),
      A22 = add(scale(transpose(A), -1), mul(mul(transpose(C), D), mul(Ri, transpose(B)))),
      H: Mat = [...A11.map((r, i) => [...r, ...A12[i]]), ...A21.map((r, i) => [...r, ...A22[i]])];
    const ev = eig(H),
      hs = Math.max(1, ...ev.map(z => Math.hypot(z.re, z.im))),
      ws = ev
        .filter(z => z.im >= 0 && Math.abs(z.re) < 1e-7 * hs)
        .map(z => z.im)
        .sort((a, b) => a - b);
    if (!ws.length) break;
    const before = best;
    // the middles of the intervals (and the single frequency when there is one)
    if (ws.length === 1) tryW(ws[0]);
    for (let i = 0; i + 1 < ws.length; i++) tryW((ws[i] + ws[i + 1]) / 2);
    if (best <= before * (1 + tol)) {
      // no progress: the crossings are tangent, the norm is reached there
      for (const w of ws) tryW(w);
      break;
    }
  }
  return { norm: best, freq: wBest };
}

/** The gain |H(jw)| of a system of one input and one output */
export const gainAt = (H: SS, w: number) => gainFn(H)(w);
/** The gain |H(jω)| of a system of one input and one output as a function of ω (for many frequencies) */
export function gainFn(H: SS): (w: number) => number {
  const f = freqFn(H.A, H.B, H.C, H.D);
  return w => {
    const F = f(w);
    return Math.hypot(F.re[0][0], F.im[0][0]);
  };
}
