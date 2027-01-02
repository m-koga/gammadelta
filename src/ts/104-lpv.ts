// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Gain scheduling and LPV =================
   The second textbook, chapter 11. One parameter p of an example system (the scheduling parameter θ, as the load
   inertia of the two-inertia system) varies over [p₀(1 − r), p₀(1 + r)]. The plants at the two ends are the vertices
   of a polytope, A(l) = λA₁ + (1 − λ)A₂ with l = 2λ − 1 in [−1, 1] (λ by least squares, exact when A is affine in θ or
   in 1/θ, as for an inertia); B and C must not change. The disturbance w enters with u or as the derivative of one
   state (B_w a unit column); the performance output is z = [y; ρu]. Two H∞ state feedbacks u = Kx:
   - the fixed robust gain: one K and one Lyapunov matrix X for both vertices (101-lmi-design.ts), which holds however
     fast θ varies (quadratic stability). For the example systems (B constant), a gain scheduled on the same X
     did no better;
   - the LPV gain of a parameter-dependent Lyapunov matrix for a bound ν on the rate |dl/dt| (Wu; Apkarian and Adams):
     Q(l) = Q₀ + lQ₁, Y(l) = Y₀ + lY₁, He(A(l)Q(l) + BY(l)) − (dl/dt)Q₁ in the H∞ LMI on a grid of l and both signs of
     the rate, Q(l) ≻ 0, and K(l) = Y(l)Q(l)⁻¹. ν = 0 gives the limit with θ frozen; a large ν the quadratic design.
   ν is the largest rate of the variation θ(t) = p₀(1 + r sin(2πt/T)) of the simulation, which compares the responses
   of the two gains to a unit step of w while θ varies; the panel also gives their norms with θ frozen. */
import { add, eig, inv, type Mat, mul, scale, sub } from './030-matrix.ts';
import { lmi, sdp, symVar } from './044-sdp.ts';
import { MODELS, isModel, type Param } from './050-models.ts';
import type { State } from './060-state.ts';
import { sfClosedLoop, sfDesign } from './101-lmi-design.ts';

/** The settings of the panel: the parameter that varies, its relative range r (%), the weight ρ of u, where w enters
 *  (−1 with u, else the index of a state) and the period T of the variation */
interface LpvSpec {
  key: string;
  r: number;
  rho: number;
  w: number;
  period: number;
}
interface LpvPlant {
  A: Mat;
  B: Mat;
  C: Mat;
}

const fro = (P: Mat) => Math.sqrt(P.reduce((s, r) => s + r.reduce((t, v) => t + v * v, 0), 0));
const nsym = (n: number) => (n * (n + 1)) / 2;
const tr = (M: Mat): Mat => M[0].map((_, j) => M.map(r => r[j]));
const he = (M: Mat) => add(M, tr(M));
const blk = (rowsOf: Mat[][]): Mat => rowsOf.flatMap(r => r[0].map((_, i) => r.flatMap(M => M[i])));
const zerosM = (r: number, c: number): Mat => Array.from({ length: r }, () => new Array<number>(c).fill(0));
const eyeM = (n: number): Mat =>
  Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
const shift = (M: Mat, s: number) => M.map((r, i) => r.map((v, j) => (i === j ? v - s : v)));

/** The polytope of the LPV system of a state: the nominal value and the ends of the range, the plant at a value of
 *  the parameter and its l in [−1, 1], whether B and C stay the same, and the column B_w; null when the plant is not
 *  an example system with that parameter */
export function lpvPolytope(st: State, spec: LpvSpec) {
  if (!isModel(st.plant)) return null;
  const model = MODELS[st.plant],
    p0 = st.p[st.plant];
  if (!(spec.key in p0) || !(spec.r > 0 && spec.r < 100)) return null;
  const at = (v: number): LpvPlant => {
      const G = model.sys({ ...p0, [spec.key]: v });
      return { A: G.A, B: G.B, C: G.C };
    },
    lo = p0[spec.key] * (1 - spec.r / 100),
    hi = p0[spec.key] * (1 + spec.r / 100),
    P1 = at(lo),
    P2 = at(hi),
    n = P1.A.length,
    D = sub(P1.A, P2.A),
    dd = fro(D) ** 2,
    // l of a value: 2λ − 1 with λ the weight of the lower end by least squares
    lOf = (v: number) => {
      const E = sub(at(v).A, P2.A),
        lambda = dd ? E.reduce((s, r, i) => s + r.reduce((t, x, j) => t + x * D[i][j], 0), 0) / dd : 0.5;
      return 2 * Math.min(1, Math.max(0, lambda)) - 1;
    },
    same = fro(sub(P1.B, P2.B)) + fro(sub(P1.C, P2.C)) <= 1e-12 * (1 + fro(P1.B) + fro(P1.C)),
    Bw = spec.w >= 0 && spec.w < n ? Array.from({ length: n }, (_, i) => [i === spec.w ? 1 : 0]) : P1.B;
  return { p0: p0[spec.key], lo, hi, at, vertices: [P1, P2], lOf, same, Bw, params: model.params as Param[] };
}
type Polytope = NonNullable<ReturnType<typeof lpvPolytope>>;

/** The LPV H∞ state feedback of a parameter-dependent Lyapunov matrix for the rate bound ν (see the head of the
 *  file): its bound γ and the gain K(l); null when the LMIs cannot be solved */
export function pdlfDesign(poly: Polytope, rho: number, nu: number, grid = [-1, -0.5, 0, 0.5, 1]) {
  const [V1, V2] = poly.vertices,
    { B, C } = V1,
    Bw = poly.Bw,
    n = V1.A.length,
    m = B[0].length,
    mw = Bw[0].length,
    p = C.length + m,
    kq = nsym(n),
    ky = m * n,
    nv = 2 * kq + 2 * ky + 1,
    Aof = (l: number) => add(scale(V1.A, (1 + l) / 2), scale(V2.A, (1 - l) / 2)),
    Q = (x: number[], l: number) => add(symVar(x, 0, n), scale(symVar(x, kq, n), l)),
    Ym = (x: number[], o: number) => Array.from({ length: m }, (_, i) => x.slice(o + i * n, o + (i + 1) * n)),
    Y = (x: number[], l: number) => add(Ym(x, 2 * kq), scale(Ym(x, 2 * kq + ky), l)),
    g = (x: number[]) => x[nv - 1],
    blocks: ((x: number[], s: number) => Mat)[] = [];
  for (const l of grid) {
    const A = Aof(l);
    blocks.push((x, s) => shift(Q(x, l), s));
    for (const rate of nu > 0 ? [-nu, nu] : [0])
      blocks.push((x, s) => {
        const Qx = Q(x, l),
          Yx = Y(x, l),
          M = add(mul(A, Qx), mul(B, Yx)),
          Z = [...mul(C, Qx), ...scale(Yx, rho)];
        return shift(
          scale(
            blk([
              [add(he(M), scale(symVar(x, kq, n), -rate)), Bw, tr(Z)],
              [tr(Bw), scale(eyeM(mw), -g(x)), zerosM(mw, p)],
              [Z, zerosM(p, mw), scale(eyeM(p), -g(x))],
            ]),
            -1,
          ),
          s,
        );
      });
  }
  const cap = (x: number[]) => [[1e4 * n - symVar(x, 0, n).reduce((t, r, i) => t + r[i], 0)]],
    c1 = new Array<number>(nv).fill(0);
  c1[nv - 1] = 1;
  const r1 = sdp(lmi(c1, [...blocks.map(f => (x: number[]) => f(x, 0)), cap]));
  if (r1.status === 'failed' && r1.residual > 1e-6) return null;
  // Q, Y well inside the LMIs at 1.05 γ (their least margin maximized), so that K(l) is not on the edge
  const level = 1.05 * g(r1.x),
    c2 = new Array<number>(nv + 1).fill(0);
  c2[nv] = -1;
  const r2 = sdp(lmi(c2, [...blocks.map(f => (x: number[]) => f(x, x[nv])), cap, x => [[level - g(x)]]]));
  return { bound: g(r1.x), gainAt: (l: number) => mul(Y(r2.x, l), inv(Q(r2.x, l))) };
}

// the parameter of the simulation at time t
const thetaAt = (poly: Polytope, spec: LpvSpec, t: number) =>
  poly.p0 * (1 + (spec.r / 100) * Math.sin((2 * Math.PI * t) / spec.period));

/** The largest rate |dl/dt| of the variation of the simulation over a period */
export function rateOf(poly: Polytope, spec: LpvSpec, n = 400): number {
  const h = spec.period / n,
    l = (k: number) => poly.lOf(thetaAt(poly, spec, k * h));
  let best = 0;
  for (let k = 0; k < n; k++) best = Math.max(best, Math.abs(l(k + 1) - l(k)) / h);
  return best;
}

/** The two designs of the panel for a state: the fixed robust gain (one X), the LPV gain for the rate of the
 *  simulation and the bound with θ frozen, the norms of the closed loops with θ frozen on a grid of the range, and
 *  how far the plants in between are from the polytope (the largest relative distance of A); null when the polytope
 *  cannot be made, and the designs null when B or C change or their LMIs fail */
export function lpvDesign(st: State, spec: LpvSpec, nGrid = 21) {
  const poly = lpvPolytope(st, spec);
  if (!poly) return null;
  const nu = rateOf(poly, spec);
  if (!poly.same) return { poly, nu, fixed: null, lpv: null, frozen: null, grid: [], residual: 0 };
  const base = { obj: 'hinf' as const, rho: spec.rho, alpha: 0, zeta: 0, robust: true },
    withW = (P: LpvPlant) => ({ ...P, Bw: poly.Bw }),
    fixed = sfDesign(poly.vertices.map(withW), base),
    lpv = pdlfDesign(poly, spec.rho, nu),
    frozen = pdlfDesign(poly, spec.rho, 0),
    norm = (P: LpvPlant, K: Mat | null) => (K ? sfClosedLoop(withW(P), K, base).norm : NaN);
  let residual = 0;
  const grid = Array.from({ length: nGrid }, (_, i) => {
    const v = poly.lo + ((poly.hi - poly.lo) * i) / (nGrid - 1),
      P = poly.at(v),
      l = poly.lOf(v),
      Aint = add(scale(poly.vertices[0].A, (1 + l) / 2), scale(poly.vertices[1].A, (1 - l) / 2));
    residual = Math.max(residual, fro(sub(P.A, Aint)) / Math.max(1e-300, fro(P.A)));
    return { v, fixed: norm(P, fixed?.K ?? null), lpv: norm(P, lpv ? lpv.gainAt(l) : null) };
  });
  return { poly, nu, fixed, lpv, frozen, grid, residual };
}

// the largest modulus of the closed-loop poles of a gain at a value of the parameter
const speedOf = (poly: Polytope, gain: (l: number) => Mat, v: number) => {
  const P = poly.at(v);
  return Math.max(...eig(add(P.A, mul(P.B, gain(poly.lOf(v))))).map(z => Math.hypot(z.re, z.im)));
};

/** The responses y to a unit step of the disturbance w while the parameter varies as θ(t) = p₀(1 + r sin(2πt/T)), for
 *  each gain given as a function of l, by the fourth-order Runge–Kutta method with a step small enough for the
 *  fastest closed-loop pole at the ends (kept at N + 1 points): the times, θ and the outputs */
export function lpvRun(poly: Polytope, spec: LpvSpec, gains: ((l: number) => Mat)[], tEnd: number, N = 2000) {
  const fastest = Math.max(1, ...gains.flatMap(gn => [poly.lo, poly.hi].map(v => speedOf(poly, gn, v)))),
    // h·|s| ≤ 2 for the fastest pole (inside the region of stability of the method, |hs| < 2.78)
    steps = N * Math.max(1, Math.min(100, Math.ceil((tEnd * fastest) / (2 * N)))),
    h = tEnd / steps,
    every = steps / N,
    C = poly.vertices[0].C,
    bw = poly.Bw.map(r => r[0]),
    ys = gains.map(gn => {
      const f = (tt: number, x: number[]) => {
        const v = thetaAt(poly, spec, tt),
          P = poly.at(v),
          Acl = add(P.A, mul(P.B, gn(poly.lOf(v))));
        return Acl.map((r, i) => r.reduce((s, a, j) => s + a * x[j], 0) + bw[i]);
      };
      let x = new Array<number>(C[0].length).fill(0);
      const y = [0];
      for (let k = 0; k < steps; k++) {
        const tk = k * h,
          k1 = f(tk, x),
          k2 = f(
            tk + h / 2,
            x.map((v, i) => v + (h / 2) * k1[i]),
          ),
          k3 = f(
            tk + h / 2,
            x.map((v, i) => v + (h / 2) * k2[i]),
          ),
          k4 = f(
            tk + h,
            x.map((v, i) => v + h * k3[i]),
          );
        x = x.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
        if ((k + 1) % every === 0) y.push(C[0].reduce((s, c, i) => s + c * x[i], 0));
      }
      return y;
    }),
    t = Array.from({ length: N + 1 }, (_, k) => (k * tEnd) / N);
  return { t, theta: t.map(tt => thetaAt(poly, spec, tt)), ys };
}

/** What the panel Gain scheduling and LPV shows, as data (no functions, so that a worker can compute it): the design
 *  with the polytope (its parameter, range and the fixed B and C) and the bounds, the simulation of the two gains
 *  while θ varies over two periods, and the LPV gain at the ends of the range; null for a plant with no parameter */
export function lpvPanel(st: State, spec: LpvSpec) {
  const d = lpvDesign(st, spec);
  if (!d) return null;
  const { at: _at, lOf, ...poly } = d.poly,
    base = {
      poly,
      nu: d.nu,
      grid: d.grid,
      residual: d.residual,
      fixed: d.fixed,
      frozen: d.frozen && { bound: d.frozen.bound },
    };
  if (!d.fixed || !d.lpv || !d.frozen) return { ...base, lpv: null, run: null, ends: null };
  const K = d.fixed.K,
    gainAt = d.lpv.gainAt;
  return {
    ...base,
    lpv: { bound: d.lpv.bound },
    run: lpvRun(d.poly, spec, [() => K, gainAt], 2 * spec.period),
    ends: [gainAt(lOf(d.poly.lo)), gainAt(lOf(d.poly.hi))],
  };
}
