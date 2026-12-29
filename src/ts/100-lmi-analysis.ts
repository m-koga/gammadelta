// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Analysis with LMIs =================
   The second textbook, chapter 7: the H∞ norm by the bounded real lemma and the H2 norm by its LMI (against the
   Hamiltonian bisection and the Gramian of 035-norms.ts), and the stability of the closed loop over the box of the
   uncertain parameters by LMIs at the vertices of the box: quadratic stability (one X for every vertex) and a
   parameter-dependent X (one X_i for each vertex, with common slack matrices F and G), each as the largest scaling of
   the box for which the LMI holds, against the exact margin of the real parameters (046-param-margin.ts).
   The closed-loop matrix A is multi-affine in the reciprocals of the inertias, masses and time constants and in the
   other parameters (each entry is affine in each of them), so over the box it lies in the convex hull of its values at
   the vertices, and an LMI that holds at the vertices holds over the whole box. */
import { add, eig, eigenvector, eye, inv, type Mat, mul, mulVec, rows, scale, sub, transpose } from './030-matrix.ts';
import { lyap, spectralAbscissa } from './033-riccati.ts';
import { loopFunctions, type SS, ss } from './034-ss.ts';
import { h2norm, hinfnorm } from './035-norms.ts';
import { chol } from './036-hinf.ts';
import { balanceDiag, balred } from './038-balred.ts';
import { lmi, sdp, symEigs, symVar } from './044-sdp.ts';
import { paramMargin } from './046-param-margin.ts';
import type { State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { closeDelta, deltaMat, realPart, ustructure, type UStructure } from './099-structured.ts';

const block = (rowsOf: Mat[][]): Mat => rowsOf.flatMap(r => r[0].map((_, i) => r.flatMap(M => M[i])));
const neg = (M: Mat) => scale(M, -1);
const sym = (M: Mat) => add(M, transpose(M));
const nsym = (n: number) => (n * (n + 1)) / 2;
/** A solution to rely on: converged, or the best iterate of a run that stopped with the constraints met and a small
 *  gap (a run near the edge of feasibility can stop short of its tolerances while its point is feasible) */
const solved = (r: { status: string; residual: number; gap: number; cost: number }) =>
  r.status === 'optimal' || r.residual < 1e-8 || (r.gap <= 1e-6 * (1 + Math.abs(r.cost)) && r.residual <= 1e-4);
/** The bound of the Lyapunov matrices (I ⪯ X ⪯ CAP·I), which keeps the problems bounded */
const CAP = 1e4;
/** The verdict on a solution, checked on its matrices rather than taken from the solver's status: the largest
 *  eigenvalue of the matrices N that must be negative definite, relative to the size of the positive definite
 *  matrices X (Infinity when one of those is not positive definite). Negative proves stability. */
function verified(Ns: Mat[], Xs: Mat[]): number {
  const size = Math.max(...Xs.map(X => Math.max(...symEigs(X)))),
    least = Math.min(...Xs.map(X => Math.min(...symEigs(X))));
  if (!(least > 1e-9 * size)) return Infinity;
  return Math.max(...Ns.map(N => Math.max(...symEigs(N)))) / size;
}

/** Quadratic stability of the matrices A_i: the least t with A_iᵀX + XA_i ⪯ tI for every i and I ⪯ X ⪯ CAP·I;
 *  t < 0 proves that every matrix of their convex hull is stable with the one Lyapunov function xᵀXx */
export function quadStab(As: Mat[]) {
  const n = rows(As[0]),
    k = nsym(n),
    P = lmi(
      [...new Array<number>(k).fill(0), 1],
      [
        ...As.map(A => (x: number[]) => sub(scale(eye(n), x[k]), sym(mul(transpose(A), symVar(x, 0, n))))),
        x => sub(symVar(x, 0, n), eye(n)),
        x => sub(scale(eye(n), CAP), symVar(x, 0, n)),
      ],
    ),
    r = sdp(P),
    X = symVar(r.x, 0, n);
  return {
    t: verified(
      As.map(A => sym(mul(transpose(A), X))),
      [X],
    ),
    status: r.status,
    iterations: r.iterations,
  };
}

/** The controller with its real modes faster than wmax replaced by their static gains (residualization: the mode
 *  η̇ = λη + wᵀBu, of the right and left eigenvectors v, w with wᵀv = 1, becomes −C v wᵀB/λ in D, and the other modes
 *  are kept on the invariant subspace wᵀx = 0), and the number of modes replaced. The very fast modes that H∞ designs
 *  leave (10⁶ rad/s) make the LMIs too badly conditioned to be solved. */
export function residualize(K0: SS, wmax: number): { K: SS; removed: number } {
  let K = K0,
    removed = 0;
  for (;;) {
    const fast = K.n ? eig(K.A).filter(z => Math.abs(z.im) < 1e-9 * Math.abs(z.re) && z.re < -wmax) : [];
    if (!fast.length) return { K, removed };
    const lam = Math.min(...fast.map(z => z.re)),
      v = eigenvector(K.A, lam),
      w0 = eigenvector(transpose(K.A), lam),
      wv = w0.reduce((t, x, i) => t + x * v[i], 0),
      w = w0.map(x => x / wv),
      U = complement(w),
      Ut = transpose(U),
      Pv = K.B.map((_, i) => K.B[0].map((__, j) => v[i] * w.reduce((t, x, k) => t + x * K.B[k][j], 0))),
      Cv = mulVec(K.C, v),
      wB = mulVec(transpose(K.B), w);
    K = ss(
      mul(mul(Ut, K.A), U),
      mul(Ut, sub(K.B, Pv)),
      mul(K.C, U),
      K.D.map((r, i) => r.map((x, j) => x - (Cv[i] * wB[j]) / lam)),
    );
    removed++;
  }
}
/** An orthonormal basis (n × (n − 1)) of the vectors orthogonal to w, by Gram–Schmidt from the unit vectors */
function complement(w: number[]): Mat {
  const n = w.length,
    nw = Math.hypot(...w),
    basis: number[][] = [w.map(x => x / nw)];
  for (let i = 0; i < n && basis.length < n; i++) {
    let e: number[] = w.map((_, k) => (k === i ? 1 : 0));
    for (const b of basis) {
      const t = b.reduce((u, x, k) => u + x * e[k], 0);
      e = e.map((x, k) => x - t * b[k]);
    }
    const ne = Math.hypot(...e);
    if (ne > 0.1) basis.push(e.map(x => x / ne));
  }
  return transpose(basis.slice(1));
}

/** The H∞ norm of a stable system by the bounded real lemma: the least γ with X ⪰ 0 and
 *  [[AᵀX + XA, XB, Cᵀ], [BᵀX, −γI, Dᵀ], [C, D, −γI]] ⪯ 0, against the norm by the Hamiltonian bisection */
export function brlNorm(G0: SS) {
  // the balanced realization (equal, diagonal Gramians) conditions the LMI
  const G = G0.n ? balred(G0, G0.n).sys : G0,
    { A, B, C, D, n, m, p } = G,
    k = nsym(n),
    P = lmi(
      [...new Array<number>(k).fill(0), 1],
      [
        x => symVar(x, 0, n),
        x => {
          const X = symVar(x, 0, n),
            g = x[k];
          return neg(
            block([
              [sym(mul(transpose(A), X)), mul(X, B), transpose(C)],
              [mul(transpose(B), X), scale(eye(m), -g), transpose(D)],
              [C, D, scale(eye(p), -g)],
            ]),
          );
        },
      ],
    ),
    r = sdp(P);
  return { lmi: r.x[k], ok: solved(r), iterations: r.iterations, exact: hinfnorm(G0).norm };
}

/** The H2 norm of a stable, strictly proper system by its LMI: ‖G‖₂² is the least tr W with −(AP + PAᵀ + BBᵀ) ⪰ 0
 *  and [[W, CP], [PCᵀ, P]] ⪰ 0 (W ⪰ CPCᵀ by the Schur complement), against the norm by the Gramian; null when
 *  D ≠ 0 (the H2 norm is infinite) */
export function h2Lmi(G0: SS) {
  if (G0.D.some(r => r.some(v => v !== 0))) return null;
  const G = G0.n ? balred(G0, G0.n).sys : G0,
    { A, B, C, n, p } = G;
  const k = nsym(n),
    // the cost tr W: 1 at the diagonal entries of W in the order of symVar (row by row, from the diagonal)
    c = [
      ...new Array<number>(k).fill(0),
      ...Array.from({ length: p }, (_, i) => Array.from({ length: p - i }, (__, j) => (j ? 0 : 1))).flat(),
    ],
    P = lmi(c, [
      x => neg(add(sym(mul(A, symVar(x, 0, n))), mul(B, transpose(B)))),
      x => {
        const Pm = symVar(x, 0, n),
          W = symVar(x, k, p),
          CP = mul(C, Pm);
        return block([
          [W, CP],
          [transpose(CP), Pm],
        ]);
      },
    ]),
    r = sdp(P);
  return { lmi: Math.sqrt(Math.max(0, r.cost)), ok: solved(r), iterations: r.iterations, exact: h2norm(G0) };
}

/** The closed-loop matrices A at the vertices of the box of the real parameters scaled by f (δ_i = ±f), in
 *  coordinates that condition the LMIs and keep every verdict: a diagonal balancing D⁻¹AD, the time scaled by the
 *  slowest decay σ of the nominal A₀ (its eigenvalues then have real parts ≤ −1), and z = Rᵀx with the nominal
 *  Lyapunov matrix X₀ = RRᵀ (A₀ᵀX₀ + X₀A₀ = −I), where X = I proves the nominal loop stable. Null when the nominal
 *  loop is unstable or a vertex loop is not well posed */
export function vertexMatrices(us: UStructure, f: number): Mat[] | null {
  const rp = realPart(us);
  if (!rp || !us.stable || !rp.M.n) return null;
  const q = rp.blocks.reduce((t, b) => t + b.rows, 0),
    d = balanceDiag(rp.M.A),
    bal = (A: Mat) => A.map((r, i) => r.map((x, j) => (x * d[j]) / d[i])),
    sigma = Math.min(...eig(bal(rp.M.A)).map(z => -z.re)),
    R = chol(lyap(scale(bal(rp.M.A), 1 / sigma), eye(rp.M.n)));
  if (!R || !(sigma > 0)) return null;
  const Rt = transpose(R),
    Rti = inv(Rt),
    out: Mat[] = [];
  for (let mask = 0; mask < 1 << rp.blocks.length; mask++) {
    const dl = Object.fromEntries(rp.blocks.map((b, i) => [b.name, mask & (1 << i) ? f : -f])),
      cl = closeDelta(rp.M, deltaMat(rp.blocks, dl), q);
    if (!cl) return null;
    out.push(mul(mul(Rt, scale(bal(cl.A), 1 / sigma)), Rti));
  }
  return out;
}

/** Stability of the matrices A_i with a Lyapunov matrix X_i for each (X(λ) = Σ λ_i X_i over the convex hull): the
 *  least t with M_i = [[FA_i + A_iᵀFᵀ, X_i − F + A_iᵀG], [X_i − Fᵀ + GᵀA_i, −G − Gᵀ]] ⪯ tI and I ⪯ X_i ⪯ CAP·I, F and
 *  G common to every vertex; [I A_iᵀ] M_i [I; A_i] = A_iᵀX_i + X_iA_i, and M is affine in (A, X) for fixed F, G */
export function pdStab(As: Mat[]) {
  const n = rows(As[0]),
    k = nsym(n),
    N = As.length,
    off = N * k,
    nv = off + 2 * n * n,
    mat = (x: number[], o: number) => Array.from({ length: n }, (_, i) => x.slice(o + i * n, o + (i + 1) * n)),
    c = new Array<number>(nv + 1).fill(0),
    // M_i of the vertex i for the variables x
    Mi = (A: Mat, x: number[], i: number) => {
      const X = symVar(x, i * k, n),
        F = mat(x, off),
        G = mat(x, off + n * n),
        M12 = add(sub(X, F), mul(transpose(A), G));
      return block([
        [sym(mul(F, A)), M12],
        [transpose(M12), neg(sym(G))],
      ]);
    };
  c[nv] = 1;
  const P = lmi(c, [
      ...As.map((A, i) => (x: number[]) => sub(scale(eye(2 * n), x[nv]), Mi(A, x, i))),
      ...As.flatMap((_, i) => [
        (x: number[]) => sub(symVar(x, i * k, n), eye(n)),
        (x: number[]) => sub(scale(eye(n), CAP), symVar(x, i * k, n)),
      ]),
      // ‖F‖ ≤ CAP and ‖G‖ ≤ CAP: the slack matrices bounded, as the problem is bounded without them but its solution
      // need not be
      ...[off, off + n * n].map(o => (x: number[]) => {
        const F = mat(x, o);
        return block([
          [scale(eye(n), CAP), F],
          [transpose(F), scale(eye(n), CAP)],
        ]);
      }),
    ]),
    r = sdp(P);
  return {
    t: verified(
      As.map((A, i) => Mi(A, r.x, i)),
      As.map((_, i) => symVar(r.x, i * k, n)),
    ),
    status: r.status,
    iterations: r.iterations,
  };
}

/** The scaling at which test proves stability (t < −10⁻⁹) for the box scaled by f: f, or when the run there fails
 *  0.995 f (a solver can stop short near the edge of feasibility where a nearby point is proven), or 0 */
export function provenAt(us: UStructure, test: (As: Mat[]) => { t: number }, f: number): number {
  return (
    [f, 0.995 * f].find(g => {
      const As = vertexMatrices(us, g);
      return !!As && test(As).t < -1e-9;
    }) ?? 0
  );
}

/** The largest scaling of the box in [lo, hi] (to a relative 1 %) for which test(vertices) proves stability, by
 *  bisection (a positive lo is a scaling already proven by a test that this one includes); 0 when none */
export function largestScaling(us: UStructure, test: (As: Mat[]) => { t: number }, lo = 0, hi = 4) {
  if (!lo) lo = provenAt(us, test, 1e-6);
  if (!lo) return 0;
  const top = provenAt(us, test, hi);
  if (top) return top;
  while (hi - lo > 0.01 * hi) {
    const mid = (lo + hi) / 2,
      g = provenAt(us, test, mid);
    if (g) lo = g;
    else hi = mid;
  }
  return lo;
}

/** The loop of the LMIs of a state: the controller with its very fast modes residualized (faster than 1000 times
 *  the plant's fastest pole), the number of modes replaced, the loop functions with it and the loop M–Δ of the
 *  uncertain parameters (or why there is none) */
export function lmiLoop(st: State, r: Result) {
  const wmax = 1e3 * Math.max(1, ...(r.G.n ? eig(r.G.A).map(z => Math.hypot(z.re, z.im)) : [1])),
    { K, removed } = residualize(r.K, wmax),
    loop = loopFunctions(r.G, K),
    us = r.G.m === 1 && r.G.p === 1 && !r.error ? ustructure(st, K) : null;
  return { K, removed, wmax, loop, us: us && !('why' in us) ? us : null };
}

/** The robust stability of the box by LMIs at its vertices (the first part, quick): the number of vertices and of
 *  the stable vertex loops, quadratic stability at the box of the settings (f = 1), the largest scaling k_Q of the box
 *  with quadratic stability, and the exact margin k_m of the real parameters (046-param-margin.ts) */
export function boxLmi(us: UStructure) {
  const rp = realPart(us),
    As = vertexMatrices(us, 1);
  if (!rp || !As) return null;
  const exact = paramMargin(rp.M, rp.blocks).margin,
    hi = Math.min(exact, 50);
  return {
    vertices: As.length,
    stableVertices: As.filter(A => spectralAbscissa(A) < 0).length,
    quad: quadStab(As),
    kQ: largestScaling(us, quadStab, 0, hi),
    exact,
    hi,
  };
}
