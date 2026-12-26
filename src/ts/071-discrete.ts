// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Discrete-time systems =================
   The discretization of a continuous system with the sampling period Ts: the zero-order hold (exact for an input held
   over each period: exp([[A, B], [0, 0]] Ts) = [[Φ, Γ], [0, I]]) or the bilinear (Tustin) transformation
   s = (2/Ts)(z − 1)/(z + 1). A discrete system is written with the same matrices (A, B, C, D) as a continuous one:
   x[k+1] = A x[k] + B u[k], y[k] = C x[k] + D u[k]; the feedback formulas of 034 (loopFunctions) hold for it too.
   Its frequency response is G(e^{jωTs}), its stability |λ(A)| < 1. The sampled loop of a plant and a controller (the
   digital implementation) is made of these. */
import { add, expm, eye, inv, type Mat, mul, scale, sub, eig } from './030-matrix.ts';
import { cmat, cmul, csolve, type CMat } from './031-complex.ts';
import { loopFunctions, series, ss, type SS } from './034-ss.ts';

type DiscMethod = 'zoh' | 'tustin';

/** The discretization of G with the period Ts */
export function c2d(G: SS, Ts: number, method: DiscMethod): SS {
  const { n, m } = G;
  if (!n) return G;
  if (method === 'zoh') {
    const M: Mat = Array.from({ length: n + m }, (_, i) =>
        Array.from({ length: n + m }, (_, k) => (i < n ? (k < n ? G.A[i][k] : G.B[i][k - n]) * Ts : 0)),
      ),
      E = expm(M);
    return ss(
      E.slice(0, n).map(r => r.slice(0, n)),
      E.slice(0, n).map(r => r.slice(n)),
      G.C,
      G.D,
    );
  }
  // Tustin: with W = (I − A Ts/2)⁻¹, A_d = W (I + A Ts/2), B_d = W B Ts, C_d = C W, D_d = D + C W B Ts/2
  const W = inv(sub(eye(n), scale(G.A, Ts / 2)));
  return ss(
    mul(W, add(eye(n), scale(G.A, Ts / 2))),
    scale(mul(W, G.B), Ts),
    mul(G.C, W),
    add(G.D, scale(mul(mul(G.C, W), G.B), Ts / 2)),
  );
}

/** The frequency response of a discrete system, G(e^{jωTs}) */
export function dfreq(G: SS, w: number, Ts: number): CMat {
  if (!G.n) return cmat(G.D);
  const c = Math.cos(w * Ts),
    s = Math.sin(w * Ts);
  // (zI − A) X = B with z = c + js
  const X = csolve({ re: sub(scale(eye(G.n), c), G.A), im: scale(eye(G.n), s) }, cmat(G.B)),
    Y = cmul(cmat(G.C), X);
  return { re: add(Y.re, G.D), im: Y.im };
}

/** The spectral radius of a discrete system (stable when below 1) */
export const spectralRadius = (G: SS): number => (G.n ? Math.max(...eig(G.A).map(z => Math.hypot(z.re, z.im))) : 0);

/** The response of every output of a discrete system to a unit step at input j, at the samples 0 … N */
export function dstep(G: SS, N: number, j = 0): number[][] {
  let x = new Array<number>(G.n).fill(0);
  const y = Array.from({ length: G.p }, () => new Array<number>(N + 1).fill(0));
  for (let k = 0; k <= N; k++) {
    for (let i = 0; i < G.p; i++) y[i][k] = G.D[i][j] + G.C[i].reduce((a, c, l) => a + c * x[l], 0);
    x = G.A.map((r, i) => r.reduce((a, v, l) => a + v * x[l], 0) + G.B[i][j]);
  }
  return y;
}

/** The phase margin (degrees), gain margin (dB) and vector margin of a discrete single loop L(e^{jωTs}) on a
 *  logarithmic grid up to the Nyquist frequency π/Ts */
export function dmargins(L: SS, Ts: number, n = 4000): { pm: number; gmDb: number; vm: number } {
  const wN = Math.PI / Ts,
    ws = Array.from({ length: n }, (_, i) => wN * 10 ** (-5 + (5 * i) / (n - 1))),
    v = ws.map(w => {
      const F = dfreq(L, w, Ts);
      return { re: F.re[0][0], im: F.im[0][0] };
    });
  let pm = Infinity,
    gmDb = Infinity,
    vm = Infinity;
  for (let i = 0; i < n; i++) {
    vm = Math.min(vm, Math.hypot(1 + v[i].re, v[i].im));
    if (i === 0) continue;
    const a = v[i - 1],
      b = v[i],
      ma = Math.hypot(a.re, a.im),
      mb = Math.hypot(b.re, b.im);
    // a gain crossover between the two points: the phase there, interpolated linearly
    if ((ma - 1) * (mb - 1) <= 0 && ma !== mb) {
      const t = (1 - ma) / (mb - ma),
        re = a.re + t * (b.re - a.re),
        im = a.im + t * (b.im - a.im),
        ph = (Math.atan2(im, re) * 180) / Math.PI;
      pm = Math.min(pm, 180 - Math.abs(ph));
    }
    // a crossing of the negative real axis
    if (a.im * b.im <= 0 && a.im !== b.im) {
      const t = a.im / (a.im - b.im),
        re = a.re + t * (b.re - a.re);
      if (re < 0) {
        const g = -20 * Math.log10(-re);
        if (Math.abs(g) < Math.abs(gmDb)) gmDb = g;
      }
    }
  }
  return { pm, gmDb, vm };
}

/** The sampled loop of a controller: the discretized controller, the spectral radius of the sampled closed loop, its
 *  step response at the samples (y₁ and u₁ from r₁), the margins of the sampled single loop, and the plants of a set
 *  with a stable sampled loop */
export interface SampledLoop {
  Ts: number;
  Kd: SS;
  rho: number;
  stable: boolean;
  t: number[];
  y: number[];
  u: number[];
  margins: { pm: number; gmDb: number; vm: number } | null;
  setStable: number | null;
  setCount: number | null;
}
/** The sampled loop of the plant G and the controller K with the sampling period Ts (null: Ts = 0, no sampling): the
 *  plant held over each period (zero-order hold), the controller discretized by the method; its responses to tEnd,
 *  and the plants of the set that the sampled loop stabilizes */
export function sampledLoop(
  G: SS,
  K: SS,
  plants: SS[] | null,
  disc: { Ts: number; method: 'zoh' | 'tustin' },
  tEnd: number,
): SampledLoop | null {
  const Ts = disc.Ts;
  if (!(Ts > 0)) return null;
  const Kd = c2d(K, Ts, disc.method),
    { T, KS } = loopFunctions(c2d(G, Ts, 'zoh'), Kd),
    rho = spectralRadius(T),
    stable = rho < 1,
    N = Math.min(5000, Math.max(1, Math.round(tEnd / Ts))),
    t = Array.from({ length: N + 1 }, (_, k) => k * Ts),
    siso = G.m === 1 && G.p === 1,
    sampledStable = (Gk: SS) => spectralRadius(loopFunctions(c2d(Gk, Ts, 'zoh'), Kd).T) < 1;
  return {
    Ts,
    Kd,
    rho,
    stable,
    t,
    y: stable ? dstep(T, N)[0] : t.map(() => NaN),
    u: stable ? dstep(KS, N)[0] : t.map(() => NaN),
    margins: siso && stable ? dmargins(series(Kd, c2d(G, Ts, 'zoh')), Ts) : null,
    setStable: plants ? plants.filter(sampledStable).length : null,
    setCount: plants ? plants.length : null,
  };
}
