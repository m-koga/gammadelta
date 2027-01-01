// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Semidefinite programs (LMIs) =================
   A small semidefinite program in the form of linear matrix inequalities:
       minimize cᵀx  subject to  F_b(x) = F_b0 + Σ x_i F_bi ⪰ 0 for each block b,
   with its dual  maximize −Σ_b tr(F_b0 Z_b)  subject to  Σ_b tr(F_bi Z_b) = c_i, Z_b ⪰ 0.
   - It is solved by a primal–dual interior-point method (Vandenberghe and Boyd, Semidefinite programming, SIAM
     Review 38, 1996; Helmberg, Rendl, Vanderbei and Wolkowicz, SIAM J. Optim. 6, 1996): an infeasible start
     X = Z = I, the HKM search direction from the Schur complement H_ij = Σ_b tr(F_bi X_b⁻¹ F_bj Z_b), Mehrotra's
     predictor–corrector, and steps of at most 0.95 of the way to the boundary of the cone.
   - It stops when the gap tr(XZ) and the residuals are small relative to the data (tol, by default 10⁻⁸), or after
     maxIter steps; a run that does not converge is reported as such (status), with its last point.
   - lmi builds a problem from functions that give each block for the vector of variables (affine in it): F_b0 is
     the block at x = 0, F_bi its change for x = e_i. symVar reads a symmetric matrix variable from x. A complex
     Hermitian LMI H ⪰ 0 is written as its real form [[Re, −Im], [Im, Re]] ⪰ 0 (realForm of 031-complex.ts). */
import { add, cols, eig, eye, type Mat, mul, rows, scale, solve, sub, transpose, zeros } from './030-matrix.ts';

/** A semidefinite program: the cost c and, for each block, F₀ and the F_i (all symmetric, of the size of the block) */
interface SDP {
  c: number[];
  blocks: { F0: Mat; F: Mat[] }[];
}
/** The solution: x, the dual Z of each block, the optimal cost, the duality gap, the largest residual, the number
 *  of steps, and whether it converged */
interface SDPResult {
  x: number[];
  Z: Mat[];
  cost: number;
  gap: number;
  residual: number;
  iterations: number;
  status: 'optimal' | 'maxiter' | 'failed';
  /** the iterates from the start (when opts.path): x, the cost cᵀx, the gap and the largest residual of each */
  path?: { x: number[]; cost: number; gap: number; residual: number }[];
}
/** The options of a run: the tolerance, the most steps, and whether to keep the path of the iterates */
interface SDPOptions {
  tol?: number;
  maxIter?: number;
  path?: boolean;
}

const trProd = (A: Mat, B: Mat): number => {
  let s = 0;
  for (let i = 0; i < A.length; i++) for (let j = 0; j < A.length; j++) s += A[i][j] * B[j][i];
  return s;
};
// tr(A B) for a symmetric A: the sum of the products of the entries, row by row
const trSym = (A: Mat, B: Mat): number => {
  let s = 0;
  for (let i = 0; i < A.length; i++) {
    const a = A[i],
      b = B[i];
    for (let j = 0; j < a.length; j++) s += a[j] * b[j];
  }
  return s;
};
// (M + Mᵀ)/2, as a plain loop (it runs at every step of the solver)
function symm(M: Mat): Mat {
  const n = M.length,
    S: Mat = new Array<number[]>(n);
  for (let i = 0; i < n; i++) {
    const r = M[i],
      o = new Array<number>(n);
    for (let j = 0; j < n; j++) o[j] = (r[j] + M[j][i]) / 2;
    S[i] = o;
  }
  return S;
}
const norm = (M: Mat): number => Math.sqrt(trProd(M, transpose(M)));
/** The lower Cholesky factor of a symmetric matrix, or null when it is not positive definite: unlike that of the
 *  H∞ design it takes any positive pivot, for the iterates near the boundary of the cone are nearly singular */
function cholPD(M: Mat): Mat | null {
  const n = rows(M),
    L = zeros(n, n);
  for (let j = 0; j < n; j++) {
    let d = M[j][j];
    for (let k = 0; k < j; k++) d -= L[j][k] * L[j][k];
    if (!(d > 0)) return null;
    L[j][j] = Math.sqrt(d);
    for (let i = j + 1; i < n; i++) {
      let t = M[i][j];
      for (let k = 0; k < j; k++) t -= L[i][k] * L[j][k];
      L[i][j] = t / L[j][j];
    }
  }
  return L;
}
/** The inverse of a symmetric positive definite matrix from its Cholesky factor: (L⁻¹)ᵀL⁻¹ */
function invPD(M: Mat): Mat {
  // a block of size 1 (most blocks of the LMIs of μ and of the design bounds): the same arithmetic without arrays
  if (M.length === 1) {
    const d = M[0][0];
    if (!(d > 0)) throw new Error('not positive definite');
    const li = 1 / Math.sqrt(d);
    return [[li * li]];
  }
  const L = cholPD(M);
  if (!L) throw new Error('not positive definite');
  const Li = lowerInv(L);
  return mul(transpose(Li), Li);
}
// the inverse of a lower triangular matrix by forward substitution
function lowerInv(L: Mat): Mat {
  const n = rows(L),
    X = zeros(n, n);
  for (let j = 0; j < n; j++) {
    X[j][j] = 1 / L[j][j];
    for (let i = j + 1; i < n; i++) {
      let t = 0;
      for (let k = j; k < i; k++) t -= L[i][k] * X[k][j];
      X[i][j] = t / L[i][i];
    }
  }
  return X;
}

/** The eigenvalues of a symmetric matrix, by cyclic Jacobi rotations (robust for the repeated eigenvalues of the real
 *  form of a Hermitian matrix, where the QR iteration of a general matrix may not converge) */
export function symEigs(S: Mat): number[] {
  const n = rows(S),
    A = S.map(r => r.slice());
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0,
      tot = 0;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        tot += A[i][j] * A[i][j];
        if (i !== j) off += A[i][j] * A[i][j];
      }
    if (off <= 1e-30 * tot || off === 0) break;
    for (let p = 0; p < n - 1; p++)
      for (let q = p + 1; q < n; q++) {
        if (A[p][q] === 0) continue;
        const th = (A[q][q] - A[p][p]) / (2 * A[p][q]),
          t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)),
          c = 1 / Math.sqrt(t * t + 1),
          sn = t * c;
        for (let k = 0; k < n; k++) {
          const akp = A[k][p],
            akq = A[k][q];
          A[k][p] = c * akp - sn * akq;
          A[k][q] = sn * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p][k],
            aqk = A[q][k];
          A[p][k] = c * apk - sn * aqk;
          A[q][k] = sn * apk + c * aqk;
        }
      }
  }
  return A.map((r, i) => r[i]);
}

/** The largest eigenvalue of the symmetric pencil (H, D), D positive definite: λmax(L⁻¹HL⁻ᵀ), D = LLᵀ; Infinity
 *  when D is not positive definite */
export function maxGenEig(H: Mat, D: Mat): number {
  const L = cholPD(D);
  if (!L) return Infinity;
  const Li = lowerInv(L);
  return Math.max(...symEigs(symm(mul(mul(Li, H), transpose(Li)))));
}

/** The largest step α ≤ 1 with X + α dX ⪰ 0 (X ≻ 0): from the least eigenvalue of L⁻¹ dX L⁻ᵀ, X = L Lᵀ */
function maxStep(X: Mat, dX: Mat): number {
  // a block of size 1: the same arithmetic as below (L = √X, E = L⁻¹ dX L⁻ᵀ) without arrays
  if (X.length === 1) {
    const d = X[0][0];
    if (!(d > 0)) return 0;
    const li = 1 / Math.sqrt(d),
      e = li * dX[0][0] * li;
    return e >= 0 ? Infinity : -1 / e;
  }
  const L = cholPD(X);
  if (!L) return 0;
  const Li = lowerInv(L),
    E = symm(mul(mul(Li, dX), transpose(Li)));
  // the QR iteration is quicker; the Jacobi rotations when it does not converge
  let lmin: number;
  try {
    lmin = Math.min(...eig(E).map(z => z.re));
  } catch {
    lmin = Math.min(...symEigs(E));
  }
  return lmin >= 0 ? Infinity : -1 / lmin;
}

/** F_b(x) for every block */
const evalBlocks = (P: SDP, x: number[], nonzero: number[][]): Mat[] =>
  P.blocks.map((b, j) => combine(b.F0, b.F, nonzero[j], x));
/** S + Σ_i x_i F_i over the variables listed, in one pass (a new matrix) */
function combine(S: Mat, F: Mat[], used: number[], x: number[]): Mat {
  const out = S.map(r => r.slice()),
    n = out.length;
  for (const i of used) {
    const v = x[i];
    if (!v) continue;
    const Fi = F[i];
    for (let a = 0; a < n; a++) {
      const o = out[a],
        f = Fi[a];
      for (let c = 0; c < n; c++) o[c] += v * f[c];
    }
  }
  return out;
}

/** x with H x = b for the Schur complement H (symmetric positive definite; LU when its Cholesky factor fails) */
function solvePD(H: Mat, b: number[]): number[] {
  // a variable on which no block depends (or a set of them) makes H singular: a small shift of the diagonal then
  // leaves those directions at the least step
  let L = cholPD(H);
  if (!L) {
    const t = H.reduce((s, r, i) => s + Math.abs(r[i]), 0) / Math.max(1, H.length);
    L = cholPD(H.map((r, i) => r.map((v, j) => v + (i === j ? 1e-10 * (t || 1) : 0))));
  }
  if (!L)
    return solve(
      H,
      b.map(v => [v]),
    ).map(r => r[0]);
  const n = b.length,
    y = new Array<number>(n),
    x = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let t = b[i];
    for (let k = 0; k < i; k++) t -= L[i][k] * y[k];
    y[i] = t / L[i][i];
  }
  for (let i = n - 1; i >= 0; i--) {
    let t = y[i];
    for (let k = i + 1; k < n; k++) t -= L[k][i] * x[k];
    x[i] = t / L[i][i];
  }
  return x;
}

/** The search direction for a target σμ, with the second-order term of a predictor (dXa, dZa) or none */
function direction(
  P: SDP,
  st: { X: Mat[]; Z: Mat[]; Xi: Mat[]; Rp: Mat[]; rd: number[]; H: Mat; nonzero: number[][] },
  target: number,
  corr: { dX: Mat[]; dZ: Mat[] } | null,
) {
  const // R_b = σμ X⁻¹ − Z − X⁻¹ R_p Z − X⁻¹ dXa dZa: then dZ = R − X⁻¹ (Σ dx_j F_j) Z
    R = P.blocks.map((_, b) => {
      // a block of size 1: the same arithmetic on numbers
      if (st.Xi[b].length === 1) {
        const x = st.Xi[b][0][0],
          z = st.Z[b][0][0];
        let v = x * target - z - x * st.Rp[b][0][0] * z;
        if (corr) v -= x * corr.dX[b][0][0] * corr.dZ[b][0][0];
        return [[v]];
      }
      let M = sub(scale(st.Xi[b], target), st.Z[b]);
      M = sub(M, mul(mul(st.Xi[b], st.Rp[b]), st.Z[b]));
      if (corr) M = sub(M, mul(mul(st.Xi[b], corr.dX[b]), corr.dZ[b]));
      return M;
    }),
    rhs = st.rd.map(v => -v);
  P.blocks.forEach((blk, b) => {
    for (const i of st.nonzero[b]) rhs[i] += trProd(blk.F[i], R[b]);
  });
  const dx = solvePD(st.H, rhs),
    dX = P.blocks.map((blk, b) => combine(st.Rp[b], blk.F, st.nonzero[b], dx)),
    dZ = P.blocks.map((_, b) =>
      st.Xi[b].length === 1
        ? [[R[b][0][0] - st.Xi[b][0][0] * dX[b][0][0] * st.Z[b][0][0]]]
        : symm(sub(R[b], mul(mul(st.Xi[b], dX[b]), st.Z[b]))),
    );
  return { dx, dX, dZ };
}

/** The entries of a matrix that are not zero, row by row: their flat indices (row · n + column) and values */
interface Sparse {
  at: Int32Array;
  v: Float64Array;
}
function sparseOf(F: Mat): Sparse {
  const n = F.length,
    at: number[] = [],
    v: number[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (F[i][j] !== 0) (at.push(i * n + j), v.push(F[i][j]));
  return { at: Int32Array.from(at), v: Float64Array.from(v) };
}
// the nonzero entries of the matrices F_i of each block of a problem, found once for all its steps
const sparseCache = new WeakMap<SDP, Sparse[][]>();
const sparseBlocks = (P: SDP): Sparse[][] => {
  let sp = sparseCache.get(P);
  if (!sp) sparseCache.set(P, (sp = P.blocks.map(b => b.F.map(sparseOf))));
  return sp;
};
const flat = (A: Mat): Float64Array => {
  const n = A.length,
    f = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) f[i * n + j] = A[i][j];
  return f;
};
/** Σ_j tr(F_i X⁻¹ F_j Z) of one block of size n > 1 added to H, with flat arrays and the nonzero entries of the F:
 *  the products and sums of mul and trSym in the same order (the entries skipped add only zeros), so the same
 *  numbers, at a fraction of the time */
function schurBlock(H: Mat, Xi: Mat, Z: Mat, sp: Sparse[], used: number[]) {
  const n = Xi.length,
    xi = flat(Xi),
    z = flat(Z),
    T = new Float64Array(n * n),
    G = new Float64Array(n * n);
  for (const j of used) {
    // T = X⁻¹ F_j (column c of F_j's entry (k, c) gets X⁻¹[:, k] times it, k increasing for each entry of T)
    T.fill(0);
    const Fj = sp[j];
    for (let e = 0; e < Fj.at.length; e++) {
      const k = (Fj.at[e] / n) | 0,
        c = Fj.at[e] - k * n,
        v = Fj.v[e];
      for (let i = 0; i < n; i++) {
        const a = xi[i * n + k];
        if (a !== 0) T[i * n + c] += a * v;
      }
    }
    // G = T Z, as mul
    G.fill(0);
    for (let i = 0; i < n; i++)
      for (let k = 0; k < n; k++) {
        const a = T[i * n + k];
        if (a !== 0) for (let c = 0; c < n; c++) G[i * n + c] += a * z[k * n + c];
      }
    for (const i of used) {
      const Fi = sp[i];
      let t = 0;
      for (let e = 0; e < Fi.at.length; e++) t += Fi.v[e] * G[Fi.at[e]];
      H[i][j] += t;
    }
  }
}

/** The Schur complement H_ij = Σ_b tr(F_bi X_b⁻¹ F_bj Z_b), over the variables that each block holds (most blocks
 *  hold few) */
function schur(P: SDP, Xi: Mat[], Z: Mat[], nonzero: number[][]): Mat {
  const k = P.c.length,
    H = zeros(k, k),
    sp = sparseBlocks(P);
  P.blocks.forEach((blk, b) => {
    const used = nonzero[b];
    // a block of size 1: the same products on numbers
    if (Xi[b].length === 1) {
      const x = Xi[b][0][0],
        z = Z[b][0][0];
      for (const j of used) {
        const g = x * blk.F[j][0][0] * z;
        for (const i of used) H[i][j] += blk.F[i][0][0] * g;
      }
      return;
    }
    schurBlock(H, Xi[b], Z[b], sp[b], used);
  });
  return symm(H);
}

/** Solves a semidefinite program (see the head of the file). The problem is scaled first: each block divided by the
 *  largest norm of its matrices, each variable by the norm of its matrices, so that the interior-point steps see
 *  matrices of about unit size whatever the units of the data */
export function sdp(P: SDP, opts: SDPOptions = {}): SDPResult {
  const bs = P.blocks.map(b => Math.max(norm(b.F0), ...b.F.map(norm)) || 1),
    B1 = P.blocks.map((b, j) => ({ F0: scale(b.F0, 1 / bs[j]), F: b.F.map(Fi => scale(Fi, 1 / bs[j])) })),
    vs = P.c.map((_, i) => Math.sqrt(B1.reduce((s, b) => s + norm(b.F[i]) ** 2, 0)) || 1),
    Q: SDP = {
      c: P.c.map((ci, i) => ci / vs[i]),
      blocks: B1.map(b => ({ F0: b.F0, F: b.F.map((Fi, i) => scale(Fi, 1 / vs[i])) })),
    },
    r = solveScaled(Q, opts),
    x = r.x.map((v, i) => v / vs[i]),
    path = r.path?.map(p => ({ ...p, x: p.x.map((v, i) => v / vs[i]) }));
  return {
    ...r,
    x,
    path,
    Z: r.Z.map((Zb, j) => scale(Zb, 1 / bs[j])),
    cost: P.c.reduce((s, ci, i) => s + ci * x[i], 0),
  };
}

/** The start of SDPT3 (Toh, Todd and Tütüncü): X₀ = ξI, Z₀ = ηI, sized to the data */
function startScales(P: SDP, size: number, scaleData: number): [number, number] {
  const sq = Math.sqrt(size),
    ratio = P.c.map((ci, i) => (1 + Math.abs(ci)) / (1 + Math.max(...P.blocks.map(b => norm(b.F[i])))));
  return [Math.max(10, sq, sq * Math.max(...ratio)), Math.max(10, sq, scaleData)];
}

// the residuals of the point (x, X, Z) and how far it is from the solution: the gap, the residual (primal and dual,
// relative to the data) and their larger value, the measure the steps stop at
function measureOf(
  P: SDP,
  pt: { x: number[]; X: Mat[]; Z: Mat[] },
  d: { size: number; nonzero: number[][]; scaleData: number; cnorm: number },
) {
  const F = evalBlocks(P, pt.x, d.nonzero),
    Rp = F.map((Fb, b) => sub(Fb, pt.X[b])),
    rd = P.c.slice(),
    mu = pt.X.reduce((s, Xb, b) => s + trSym(Xb, pt.Z[b]), 0) / d.size,
    cost = P.c.reduce((s, ci, i) => s + ci * pt.x[i], 0);
  P.blocks.forEach((blk, b) => {
    for (const i of d.nonzero[b]) rd[i] -= trSym(blk.F[i], pt.Z[b]);
  });
  const gap = mu * d.size,
    residual = Math.max(
      Math.max(0, ...Rp.map(norm)) / d.scaleData,
      Math.sqrt(rd.reduce((s, v) => s + v * v, 0)) / d.cnorm,
    );
  return { Rp, rd, mu, cost, gap, residual, measure: Math.max(gap / (1 + Math.abs(cost)), residual) };
}

// the direction of Mehrotra's predictor–corrector step from (X, Z): the predictor (affine), then the corrector with
// the centring σμ, σ = (μ_aff/μ)³ (throws when the Schur complement or X cannot be inverted)
function stepDirection(
  P: SDP,
  X: Mat[],
  Z: Mat[],
  m: { Rp: Mat[]; rd: number[]; mu: number },
  size: number,
  nonzero: number[][],
) {
  const Xi = X.map(invPD),
    st = { X, Z, Xi, Rp: m.Rp, rd: m.rd, H: schur(P, Xi, Z, nonzero), nonzero },
    pred = direction(P, st, 0, null),
    ap = Math.min(1, Math.min(...X.map((Xb, b) => maxStep(Xb, pred.dX[b])))),
    ad = Math.min(1, Math.min(...Z.map((Zb, b) => maxStep(Zb, pred.dZ[b])))),
    muAff =
      X.reduce((s, Xb, b) => s + trProd(add(Xb, scale(pred.dX[b], ap)), add(Z[b], scale(pred.dZ[b], ad))), 0) / size,
    sigma = Math.min(1, Math.pow(Math.max(muAff, 0) / m.mu, 3));
  return direction(P, st, sigma * m.mu, { dX: pred.dX, dZ: pred.dZ });
}

// the interior-point steps on a scaled problem
function solveScaled(P: SDP, opts: SDPOptions): SDPResult {
  const tol = opts.tol ?? 1e-8,
    maxIter = opts.maxIter ?? 80,
    size = P.blocks.reduce((s, b) => s + rows(b.F0), 0),
    // the variables of each block whose matrices are not zero
    nonzero = P.blocks.map(b => b.F.flatMap((Fi, i) => (Fi.some(r => r.some(v => v !== 0)) ? [i] : []))),
    scaleData = 1 + Math.max(...P.blocks.map(b => norm(b.F0)), ...P.blocks.flatMap(b => b.F.map(norm))),
    data = { size, nonzero, scaleData, cnorm: 1 + Math.sqrt(P.c.reduce((s, v) => s + v * v, 0)) },
    [xi0, eta0] = startScales(P, size, scaleData);
  let x = new Array<number>(P.c.length).fill(0),
    X = P.blocks.map(b => scale(eye(rows(b.F0)), xi0)),
    Z = P.blocks.map(b => scale(eye(rows(b.F0)), eta0)),
    failed = false;
  // the best point seen: near the solution the Schur complement is ill conditioned, and a last step may spoil it
  let best = { x, Z, gap: Infinity, residual: Infinity, it: 0, measure: Infinity };
  // the iterates (the cost and the gap are the same in the scaled and the given problem)
  const path: SDPResult['path'] = opts.path ? [] : undefined;
  for (let it = 0; it < maxIter; it++) {
    const m = measureOf(P, { x, X, Z }, data);
    path?.push({ x, cost: m.cost, gap: m.gap, residual: m.residual });
    if (m.measure < best.measure) best = { x, Z, gap: m.gap, residual: m.residual, it, measure: m.measure };
    if (m.measure < tol) break;
    let dir;
    try {
      dir = stepDirection(P, X, Z, m, size, nonzero);
    } catch {
      failed = true;
      break;
    }
    const ap = Math.min(1, 0.95 * Math.min(...X.map((Xb, b) => maxStep(Xb, dir.dX[b])))),
      ad = Math.min(1, 0.95 * Math.min(...Z.map((Zb, b) => maxStep(Zb, dir.dZ[b]))));
    x = x.map((v, i) => v + ap * dir.dx[i]);
    X = X.map((Xb, b) => symm(add(Xb, scale(dir.dX[b], ap))));
    Z = Z.map((Zb, b) => symm(add(Zb, scale(dir.dZ[b], ad))));
  }
  // a point near enough (10⁻⁶ when tol is smaller) counts as the solution even when the steps stopped before tol
  const status = best.measure < Math.max(tol, 1e-6) ? 'optimal' : failed ? 'failed' : 'maxiter';
  return {
    x: best.x,
    Z: best.Z,
    cost: P.c.reduce((s, ci, i) => s + ci * best.x[i], 0),
    gap: best.gap,
    residual: best.residual,
    iterations: best.it,
    status,
    path,
  };
}

/** A problem from the cost c and functions giving each block (affine in the vector x of k = c.length variables) */
export function lmi(c: number[], blockFns: ((x: number[]) => Mat)[]): SDP {
  const k = c.length,
    zero = new Array<number>(k).fill(0);
  return {
    c,
    blocks: blockFns.map(f => {
      const F0 = symm(f(zero));
      return {
        F0,
        F: Array.from({ length: k }, (_, i) => {
          const e = zero.slice();
          e[i] = 1;
          return sub(symm(f(e)), F0);
        }),
      };
    }),
  };
}

/** The symmetric n × n matrix variable whose n(n+1)/2 entries are x[offset], x[offset + 1], … (row by row, upper
 *  triangle) */
export function symVar(x: number[], offset: number, n: number): Mat {
  const M = zeros(n, n);
  let k = offset;
  for (let i = 0; i < n; i++) for (let j = i; j < n; j++) M[i][j] = M[j][i] = x[k++];
  return M;
}

/** The block-diagonal matrix of square blocks (for an LMI written as one block) */
export function diagBlocks(...Ms: Mat[]): Mat {
  const n = Ms.reduce((s, M) => s + rows(M), 0),
    D = zeros(n, n);
  let o = 0;
  for (const M of Ms) {
    for (let i = 0; i < rows(M); i++) for (let j = 0; j < cols(M); j++) D[o + i][o + j] = M[i][j];
    o += rows(M);
  }
  return D;
}
