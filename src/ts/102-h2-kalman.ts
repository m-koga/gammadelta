// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= H2 control and the Kalman filter =================
   The second textbook, chapter 9. The plant ẋ = Ax + B(u + w), y = Cx + Du with white process noise w of intensity W
   (W·I, entering with u) and white measurement noise v of intensity V (V·I) added to y:
   - the Kalman filter x̂' = Ax̂ + Bu + L(y + v − Cx̂ − Du), L = PCᵀ/V, P the stabilizing solution of the filter
     Riccati equation AP + PAᵀ − PCᵀCP/V + W BBᵀ = 0 (P the covariance of the error x − x̂ in the steady state);
   - the LQR u = −Kx of J = E[yᵀy + ρ²uᵀu] (Q = CᵀC, R = ρ²I; ρ as in z = [y; ρu] of 101-lmi-design.ts), K = BᵀX/ρ²,
     AᵀX + XA − XBBᵀX/ρ² + CᵀC = 0;
   - the H2 (LQG) controller u = −Kx̂ (separation): K(s) = K(sI − A + BK + LC)⁻¹L in negative feedback (D = 0), the
     closed loop from the normalized noises [ŵ; v̂] (w = √W ŵ, v = √V v̂) to z = [y; ρu], whose H2 norm squared is
     tr(CᵀC P) + tr(X LVLᵀ), and whose poles are those of A − BK and of A − LC;
   - a simulation with the noises held over each step (variances W/h and V/h, pseudo-random with a seed): the
     estimation of the states with a known unit step u, or the regulation of the LQG loop against the noises. */
import { type Complex, eig, eye, type Mat, mul, scale, sub, transpose, zeros } from './030-matrix.ts';
import { care } from './033-riccati.ts';
import { type SS, ss } from './034-ss.ts';
import { h2norm } from './035-norms.ts';
import { heldResponse, normalSequence } from './072-signals.ts';

const trace = (M: Mat) => M.reduce((s, r, i) => s + r[i], 0);

/** The Kalman filter of G for the intensities W (process noise with u) and V (measurement noise): P, L and the poles
 *  of A − LC; null when the Riccati equation has no stabilizing solution */
export function kalmanFilter(G: SS, W: number, V: number) {
  const P = care(transpose(G.A), transpose(G.C), scale(mul(G.B, transpose(G.B)), W), scale(eye(G.p), V));
  if (!P) return null;
  const L = scale(mul(P, transpose(G.C)), 1 / V);
  return { P, L, poles: eig(sub(G.A, mul(L, G.C))) };
}

/** The LQR of G for J = E[yᵀy + ρ²uᵀu]: X, K (u = −Kx) and the poles of A − BK; null when there is no stabilizing
 *  solution */
export function lqrGain(G: SS, rho: number) {
  const X = care(G.A, G.B, mul(transpose(G.C), G.C), scale(eye(G.m), rho * rho));
  if (!X) return null;
  const K = scale(mul(transpose(G.B), X), 1 / (rho * rho));
  return { X, K, poles: eig(sub(G.A, mul(G.B, K))) };
}

/** The H2 (LQG) controller of G for W, V and ρ (D = 0): the filter, the regulator, the controller K(s) (negative
 *  feedback), the closed loop from [ŵ; v̂] to [y; ρu] with its H2 norm and the two parts of its square, and its
 *  poles; null when D ≠ 0 or a Riccati equation fails */
export function h2Control(G: SS, W: number, V: number, rho: number) {
  if (G.D.some(r => r.some(x => x !== 0))) return null;
  const kal = kalmanFilter(G, W, V),
    reg = lqrGain(G, rho);
  if (!kal || !reg) return null;
  const { A, B, C } = G,
    { L } = kal,
    { K } = reg,
    n = G.n,
    m = G.m,
    p = G.p,
    Ak = sub(sub(A, mul(B, K)), mul(L, C)),
    ctrl = ss(Ak, L, K, zeros(m, p)),
    // the closed loop [x; x̂]
    Acl = [...A.map((r, i) => [...r, ...mul(B, K)[i].map(x => -x)]), ...mul(L, C).map((r, i) => [...r, ...Ak[i]])],
    Bcl = [
      ...B.map(r => [...r.map(x => x * Math.sqrt(W)), ...new Array<number>(p).fill(0)]),
      ...L.map(r => [...new Array<number>(m).fill(0), ...r.map(x => x * Math.sqrt(V))]),
    ],
    Ccl = [
      ...C.map(r => [...r, ...new Array<number>(n).fill(0)]),
      ...K.map(r => [...new Array<number>(n).fill(0), ...r.map(x => -x * rho)]),
    ],
    CL = ss(Acl, Bcl, Ccl, zeros(p + m, m + p)),
    est = trace(mul(mul(transpose(C), C), kal.P)),
    con = trace(mul(mul(reg.X, mul(L, transpose(L))), scale(eye(n), V)));
  return { kal, reg, ctrl, CL, h2: h2norm(CL), est, con, poles: eig(Acl) };
}

/** Whether the poles zs are the poles as and bs together (separation), to a relative 10⁻⁶ */
export function samePoles(zs: Complex[], as: Complex[], bs: Complex[]): boolean {
  const left = [...as, ...bs];
  if (left.length !== zs.length) return false;
  return zs.every(z => {
    const k = left.findIndex(q => Math.hypot(q.re - z.re, q.im - z.im) <= 1e-6 * (1 + Math.hypot(z.re, z.im)));
    if (k < 0) return false;
    left.splice(k, 1);
    return true;
  });
}

/** The settings of a simulation: the intensities, the seed of the noises, and the loop (estimation with a unit step
 *  of every input, or the LQG loop regulating against the noises) */
interface NoisyRun {
  W: number;
  V: number;
  seed: number;
  loop: 'est' | 'lqg';
}

/** The time of a simulation: five times the slowest time constant of the plant (0.5 to 50 s) */
export const noisyEnd = (G: SS): number => {
  const decay = Math.min(...eig(G.A).map(z => Math.max(1e-3, -z.re)));
  return Math.min(50, Math.max(0.5, 5 / (G.n ? decay : 1)));
};

/** A simulation of the plant, the filter and (for 'lqg') the regulator with the noises held over N steps: the times,
 *  the states x and their estimates x̂, the output y, the measured y + v and the input u (each a row per channel),
 *  and, for 'lqg', the output of the plant without control under the same w */
export function noisyRun(G: SS, L: Mat, K: Mat | null, o: NoisyRun, tEnd: number, N: number) {
  const { A, B, C, D } = G,
    n = G.n,
    m = G.m,
    p = G.p,
    h = tEnd / N,
    lqg = o.loop === 'lqg' && K !== null,
    w = Array.from({ length: m }, (_, j) => normalSequence(o.seed + j, N + 1).map(x => x * Math.sqrt(o.W / h))),
    v = Array.from({ length: p }, (_, j) => normalSequence(o.seed + 1000 + j, N + 1).map(x => x * Math.sqrt(o.V / h))),
    u0 = Array.from({ length: m }, () => new Array<number>(N + 1).fill(lqg ? 0 : 1)),
    LC = mul(L, C),
    BK = lqg ? mul(B, K!) : zeros(n, n),
    DK = lqg ? mul(D, K!) : zeros(p, n),
    // [x; x̂] with the inputs [u₀; w; v] (u = u₀ − Kx̂), outputs [x; x̂; y; y + v; u]
    Az = [...A.map((r, i) => [...r, ...BK[i].map(x => -x)]), ...LC.map((r, i) => [...r, ...sub(sub(A, BK), LC)[i]])],
    Bz = [
      ...B.map(r => [...r, ...r, ...new Array<number>(p).fill(0)]),
      ...B.map((r, i) => [...r, ...new Array<number>(m).fill(0), ...L[i]]),
    ],
    I = eye(n),
    Cz = [
      ...I.map(r => [...r, ...new Array<number>(n).fill(0)]),
      ...I.map(r => [...new Array<number>(n).fill(0), ...r]),
      ...C.map((r, i) => [...r, ...DK[i].map(x => -x)]),
      ...C.map((r, i) => [...r, ...DK[i].map(x => -x)]),
      ...(lqg ? K!.map(r => [...new Array<number>(n).fill(0), ...r.map(x => -x)]) : zeros(m, 2 * n)),
    ],
    Dz = [
      ...zeros(2 * n, 2 * m + p),
      ...D.map(r => [...r, ...new Array<number>(m + p).fill(0)]),
      ...D.map((r, i) => [...r, ...new Array<number>(m).fill(0), ...eye(p)[i]]),
      ...(lqg ? zeros(m, 2 * m + p) : eye(m).map(r => [...r, ...new Array<number>(m + p).fill(0)])),
    ],
    out = heldResponse(ss(Az, Bz, Cz, Dz), [...u0, ...w, ...v], tEnd, N),
    t = Array.from({ length: N + 1 }, (_, k) => k * h);
  return {
    t,
    x: out.slice(0, n),
    xh: out.slice(n, 2 * n),
    y: out.slice(2 * n, 2 * n + p),
    ym: out.slice(2 * n + p, 2 * n + 2 * p),
    u: out.slice(2 * n + 2 * p),
    // the plant without control under the same process noise
    yOpen: lqg ? heldResponse(ss(A, B, C, D), w, tEnd, N) : null,
  };
}

/** The root mean square of the estimation error of each state over the second half of a simulation (the filter in its
 *  steady state) */
export function errorRms(run: { x: number[][]; xh: number[][] }): number[] {
  return run.x.map((r, i) => {
    const k0 = Math.floor(r.length / 2),
      e = r.slice(k0).map((x, k) => x - run.xh[i][k0 + k]);
    return Math.sqrt(e.reduce((s, d) => s + d * d, 0) / e.length);
  });
}

/** The settings of the panel H2 control and the Kalman filter */
interface H2Spec extends NoisyRun {
  rho: number;
  state: number;
}

/** Everything the panel shows for a plant: the H2 controller (or the filter alone when D ≠ 0), the simulation and the
 *  RMS of the errors; null when the filter cannot be made */
export function h2Panel(G: SS, spec: H2Spec, N = 2000) {
  const h2 = h2Control(G, spec.W, spec.V, spec.rho),
    kal = h2?.kal ?? kalmanFilter(G, spec.W, spec.V);
  if (!kal) return null;
  const tEnd = noisyEnd(G),
    run = noisyRun(G, kal.L, h2?.reg.K ?? null, spec, tEnd, N);
  return { h2, kal, run, rms: errorRms(run), sd: kal.P.map((r, i) => Math.sqrt(Math.max(0, r[i]))), tEnd };
}
