// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= H∞ control by LMIs =================
   The H∞ problem of 036-hinf.ts solved by LMIs instead of Riccati equations (Gahinet and Apkarian, Int. J. Robust
   Nonlinear Control 4, 1994): it needs neither D₁₁ = 0 nor the rank conditions on D₁₂ and D₂₁ (only D₂₂ = 0), so
   that it takes the scaled plants of D–K iteration and the weights of any relative degree.
   - γ_opt: the least γ with X, Y symmetric and
       N_Rᵀ-projected [[AX + XAᵀ, XC₁ᵀ, B₁], [C₁X, −γI, D₁₁], [B₁ᵀ, D₁₁ᵀ, −γI]] ⪯ 0   (N_R: a basis of ker [B₂ᵀ D₁₂ᵀ])
       N_Sᵀ-projected [[AᵀY + YA, YB₁, C₁ᵀ], [B₁ᵀY, −γI, D₁₁ᵀ], [C₁, D₁₁, −γI]] ⪯ 0   (N_S: a basis of ker [C₂ D₂₁])
       [[X, I], [I, Y]] ⪰ 0  (with tr X + tr Y bounded),
     on two realizations of the plant (diagonally balanced states; the balanced realization of equal Gramians when
     the plant is stable and minimal) and growing bounds on the traces (one of X, Y may grow without bound as γ
     approaches γ_opt, as for the mixed-sensitivity plants with weights whose poles are far apart); the least γ that
     its solution verifies.
   - The controller (of the order of the plant) for γ = factor·γ_opt (1.1 by default) is the best of two: X, Y well
     inside the LMIs (the least margin s maximized) give the Lyapunov matrix of the closed loop,
       X_cl = [[Y, N], [Nᵀ, −NᵀX]], N = I − YX,
     and with X_cl fixed the bounded real lemma of the closed loop is an LMI in Ω = [[A_K, B_K], [C_K, D_K]]; and the
     linearizing change of variables of Scherer, Gahinet and Chilali (IEEE TAC 42, 1997) gives one LMI in X, Y and
     the transformed controller, solved with its margin maximized. The closed loops are checked: stable, with
     ‖F_l(P, K)‖∞ < γ. */
import { cols, eye, type Mat, mul, rows, solve, transpose, zeros } from './030-matrix.ts';
import { svd } from './032-svd.ts';
import { blocks, lft, type Plant, type SS } from './034-ss.ts';
import { hinfnorm, isStable } from './035-norms.ts';
import { chol } from './036-hinf.ts';
import { balancedRealization } from './038-balred.ts';
import { lmi, sdp, symEigs, symVar } from './044-sdp.ts';

/** An orthonormal basis of the null space of M (as columns) */
function nullBasis(M: Mat, n: number): Mat {
  // the range of Mᵀ (n × r) from its singular value decomposition, then the rest of an orthonormal basis of ℝⁿ
  const r = rows(M) ? svd(transpose(M)) : { U: [] as Mat, s: [] as number[], V: [] as Mat },
    smax = Math.max(0, ...r.s),
    basis: number[][] = [];
  r.s.forEach((s, j) => {
    if (s > 1e-10 * Math.max(1, smax)) basis.push(r.U.map(row => row[j]));
  });
  const out: number[][] = [];
  for (let e = 0; e < n && basis.length < n; e++) {
    const v = Array.from({ length: n }, (_, i) => (i === e ? 1 : 0));
    for (const b of basis) {
      const d = b.reduce((s, x, i) => s + x * v[i], 0);
      for (let i = 0; i < n; i++) v[i] -= d * b[i];
    }
    const nv = Math.hypot(...v);
    if (nv > 1e-8) {
      const u = v.map(x => x / nv);
      basis.push(u);
      out.push(u);
    }
  }
  return Array.from({ length: n }, (_, i) => out.map(u => u[i]));
}

// matrices of blocks (each row a list of blocks of matching heights), and the block-diagonal of two
const grid = (B: Mat[][]): Mat => B.flatMap(row => row[0].map((_, i) => row.flatMap(M => M[i])));
const bdiag = (A: Mat, B: Mat): Mat => {
  const ca = cols(A),
    cb = cols(B);
  return [
    ...A.map(r => [...r, ...new Array<number>(cb).fill(0)]),
    ...B.map(r => [...new Array<number>(ca).fill(0), ...r]),
  ];
};
const neg = (A: Mat): Mat => A.map(r => r.map(x => -x));
const proj = (T: Mat, M: Mat): Mat => mul(mul(transpose(T), M), T);
const plus = (A: Mat, B: Mat): Mat => A.map((r, i) => r.map((x, j) => x + B[i][j]));
const shiftI = (A: Mat, s: number): Mat => A.map((r, i) => r.map((x, j) => x - (i === j ? s : 0)));

/** The states of a plant scaled by a diagonal similarity that balances the rows and columns of [[A, B], [C, 0]]
 *  (Osborne's iteration on powers of 2): the LMIs see entries of similar size even when the plant has fast and slow
 *  modes (as a scaled plant of D–K iteration). The inputs and outputs are the same, so is the controller. */
function balanced(P: Plant): Plant {
  const { A, B, C, D, n, m, p } = P.sys,
    t = new Array<number>(n).fill(1);
  for (let it = 0; it < 30; it++) {
    let done = true;
    for (let i = 0; i < n; i++) {
      // the norm of row i (A and B) and of column i (A and C) of T⁻¹AT, T⁻¹B, CT
      let rn = 0,
        cn = 0;
      for (let j = 0; j < n; j++)
        if (j !== i) {
          rn += Math.abs((A[i][j] * t[j]) / t[i]);
          cn += Math.abs((A[j][i] * t[i]) / t[j]);
        }
      for (let j = 0; j < m; j++) rn += Math.abs(B[i][j] / t[i]);
      for (let j = 0; j < p; j++) cn += Math.abs(C[j][i] * t[i]);
      if (rn === 0 || cn === 0) continue;
      let f = 1;
      while (cn * f < rn / f / 4) f *= 2;
      while (cn * f > (rn / f) * 4) f /= 2;
      if (f !== 1) {
        t[i] *= f;
        done = false;
      }
    }
    if (done) break;
  }
  return {
    ...P,
    sys: {
      A: A.map((r, i) => r.map((v, j) => (v * t[j]) / t[i])),
      B: B.map((r, i) => r.map(v => v / t[i])),
      C: C.map(r => r.map((v, j) => v * t[j])),
      D,
      n,
      m,
      p,
    },
  };
}

/** The two projected matrices of the LMIs of γ_opt, as functions of X (or Y) and γ */
function projectedLmis(b: ReturnType<typeof blocks>) {
  const { A, B1, B2, C1, C2, D11, D12, D21, n, nw, nz } = b,
    NR = bdiag(nullBasis(transpose(grid([[B2], [D12]])), n + nz), eye(nw)),
    NS = bdiag(nullBasis(grid([[C2, D21]]), n + nw), eye(nz)),
    Iz = eye(nz),
    Iw = eye(nw),
    // the two projected matrices as functions of X, Y and γ
    M1 = (X: Mat, g: number) =>
      proj(
        NR,
        grid([
          [plus(mul(A, X), mul(X, transpose(A))), mul(X, transpose(C1)), B1],
          [mul(C1, X), neg(Iz.map(r => r.map(v => v * g))), D11],
          [transpose(B1), transpose(D11), neg(Iw.map(r => r.map(v => v * g)))],
        ]),
      ),
    M2 = (Y: Mat, g: number) =>
      proj(
        NS,
        grid([
          [plus(mul(transpose(A), Y), mul(Y, A)), mul(Y, B1), transpose(C1)],
          [mul(transpose(B1), Y), neg(Iw.map(r => r.map(v => v * g))), transpose(D11)],
          [C1, D11, neg(Iz.map(r => r.map(v => v * g)))],
        ]),
      );
  return { M1, M2 };
}

/** Whether the k-th variable of a symmetric n × n matrix (symVar's order) is on its diagonal */
function isDiag(k: number, n: number) {
  for (let i = 0, o = 0; i < n; o += n - i, i++) if (k === o) return true;
  return false;
}
const trace = (M: Mat) => M.reduce((s, r, i) => s + r[i], 0);

/** The projected LMIs of a realization P of the plant, with tr X + tr Y bounded by bound₀·(n + 1) */
function setup(P: Plant, bound0: number) {
  const b = blocks(P),
    { D22, n } = b;
  if (D22.some(r => r.some(x => x !== 0))) throw new Error('hinfLmi: D₂₂ must be zero');
  const { M1, M2 } = projectedLmis(b),
    XY = (X: Mat, Y: Mat) =>
      grid([
        [X, eye(n)],
        [eye(n), Y],
      ]);
  return { b, n, q: (n * (n + 1)) / 2, M1, M2, XY, bound: bound0 * (n + 1) };
}

/** γ_opt of the projected LMIs on a realization with a bound on the traces: the least γ (variables X, Y, γ), and
 *  whether its solution satisfies the LMIs (to a relative 10⁻⁶) */
function gammaStep(P: Plant, bound0: number) {
  const { n, q, M1, M2, XY, bound } = setup(P, bound0),
    r = sdp(
      lmi(
        [...new Array<number>(2 * q).fill(0), 1],
        [
          x => neg(M1(symVar(x, 0, n), x[2 * q])),
          x => neg(M2(symVar(x, q, n), x[2 * q])),
          x => XY(symVar(x, 0, n), symVar(x, q, n)),
          x => [[bound - trace(symVar(x, 0, n)) - trace(symVar(x, q, n))]],
        ],
      ),
    ),
    X = symVar(r.x, 0, n),
    Y = symVar(r.x, q, n),
    g = r.x[2 * q];
  return {
    gamma: g,
    verified: Number.isFinite(g) && g > 0 && holds(M1(X, g), M2(Y, g), XY(X, Y)),
    status: r.status,
  };
}

/** The controller for γ from X, Y well inside the projected LMIs (see the head of the file): the least margin s
 *  maximized, then the least tr X + tr Y with half that margin; the controller of either, the better */
function fixedController(P: Plant, bound0: number, gamma: number) {
  const { b, n, q, M1, M2, XY, bound } = setup(P, bound0),
    r2 = sdp(
      lmi(
        [...new Array<number>(2 * q).fill(0), -1],
        [
          x => shiftI(neg(M1(symVar(x, 0, n), gamma)), x[2 * q]),
          x => shiftI(neg(M2(symVar(x, q, n), gamma)), x[2 * q]),
          x => shiftI(XY(symVar(x, 0, n), symVar(x, q, n)), x[2 * q]),
          x => [[bound - trace(symVar(x, 0, n)) - trace(symVar(x, q, n))]],
        ],
      ),
    ),
    // with half that margin, the least tr X + tr Y: X, Y of moderate size keep the closed-loop Lyapunov matrix (and
    // the LMI of the controller) well conditioned
    m2 = Math.max(0, r2.x[2 * q]) / 2,
    r3 = sdp(
      lmi(
        new Array<number>(2 * q).fill(0).map((_, i) => (isDiag(i % q, n) ? 1 : 0)),
        [
          x => shiftI(neg(M1(symVar(x, 0, n), gamma)), m2),
          x => shiftI(neg(M2(symVar(x, q, n), gamma)), m2),
          x => shiftI(XY(symVar(x, 0, n), symVar(x, q, n)), m2),
        ],
      ),
    );
  // the least trace can stop short, and its X, Y then give a worse controller or none
  return [r3.x, r2.x]
    .map(xy => {
      const K = controllerOf(b, symVar(xy, 0, n), symVar(xy, q, n), gamma);
      return { K, achieved: achievedBy(P, K) };
    })
    .reduce((u, v) => (v.achieved < u.achieved ? v : u));
}

/** The controller of the order of the plant for X, Y (well inside the LMIs) and γ: Ω from the bounded real lemma of
 *  the closed loop with its Lyapunov matrix fixed */
function controllerOf(b: ReturnType<typeof blocks>, X: Mat, Y: Mat, gamma: number): SS {
  const { A, B1, B2, C1, C2, D11, D12, D21, n, nw, nz, nu, ny } = b,
    I = eye(n),
    N = plus(I, neg(mul(Y, X))),
    Xcl = grid([
      [Y, N],
      [transpose(N), neg(mul(transpose(N), X))],
    ]),
    // the closed loop in coordinates where its Lyapunov matrix is I (X_cl = LLᵀ, x̃ = Lᵀx): the LMI in Ω is then
    // well conditioned even when X_cl is not. A_cl = A₀ + B̃ΩC̃, B_cl = B₀ + B̃ΩD̃₂₁, C_cl = C₀ + D̃₁₂ΩC̃,
    // D_cl = D₁₁ + D̃₁₂ΩD̃₂₁, each transformed
    L = chol(Xcl),
    Lt = L ? transpose(L) : eye(2 * n),
    Lit = L ? transpose(solve(L, eye(2 * n))) : eye(2 * n),
    A0 = mul(mul(Lt, bdiag(A, zeros(n, n))), Lit),
    Bt = mul(
      Lt,
      grid([
        [zeros(n, n), B2],
        [I, zeros(n, nu)],
      ]),
    ),
    Ct = mul(
      grid([
        [zeros(n, n), I],
        [C2, zeros(ny, n)],
      ]),
      Lit,
    ),
    B0 = mul(Lt, [...B1, ...zeros(n, nw)]),
    D21t = [...zeros(n, nw), ...D21],
    C0 = mul(grid([[C1, zeros(nz, n)]]), Lit),
    D12t = grid([[zeros(nz, n), D12]]),
    no = (n + ny) * (n + nu),
    omegaOf = (x: number[]): Mat => Array.from({ length: n + nu }, (_, i) => x.slice(i * (n + ny), (i + 1) * (n + ny))),
    brl = (x: number[]) => {
      const O = omegaOf(x),
        Acl = plus(A0, mul(mul(Bt, O), Ct)),
        Bcl = plus(B0, mul(mul(Bt, O), D21t)),
        Ccl = plus(C0, mul(mul(D12t, O), Ct)),
        Dcl = plus(D11, mul(mul(D12t, O), D21t)),
        XA = Acl;
      return grid([
        [plus(XA, transpose(XA)), Bcl, transpose(Ccl)],
        [transpose(Bcl), eye(nw).map(r => r.map(v => -gamma * v)), transpose(Dcl)],
        [Ccl, Dcl, eye(nz).map(r => r.map(v => -gamma * v))],
      ]);
    },
    r = sdp(lmi([...new Array<number>(no).fill(0), -1], [x => shiftI(neg(brl(x)), x[no])])),
    O = omegaOf(r.x);
  // Ω = [[A_K, B_K], [C_K, D_K]] with A_K n × n, B_K n × n_y, C_K n_u × n, D_K n_u × n_y
  return {
    A: O.slice(0, n).map(row => row.slice(0, n)),
    B: O.slice(0, n).map(row => row.slice(n)),
    C: O.slice(n).map(row => row.slice(0, n)),
    D: O.slice(n).map(row => row.slice(n)),
    n,
    m: ny,
    p: nu,
  };
}

/** ‖F_l(P, K)‖∞ of a controller, Infinity when the loop is unstable (or its poles cannot be computed: a controller
 *  of a failed LMI can have entries far out of scale) */
function achievedBy(P: Plant, K: SS): number {
  try {
    const CL = lft(P, K);
    return isStable(CL) ? hinfnorm(CL).norm : Infinity;
  } catch {
    return Infinity;
  }
}

/** Whether symmetric matrices meet M1 ⪯ 0, M2 ⪯ 0 and XY ⪰ 0 to a relative 10⁻⁶ of their sizes */
function holds(M1: Mat, M2: Mat, XY: Mat): boolean {
  const size = (M: Mat) => Math.max(1, ...M.map(r => Math.max(...r.map(Math.abs))));
  return (
    Math.max(...symEigs(M1)) <= 1e-6 * size(M1) &&
    Math.max(...symEigs(M2)) <= 1e-6 * size(M2) &&
    Math.min(...symEigs(XY)) >= -1e-6 * size(XY)
  );
}

/** The controller for γ by the linearizing change of variables (Scherer, Gahinet and Chilali, 1997): one LMI in
 *  X, Y (symmetric) and K̂, L̂, M̂, N̂,
 *    [[He(A_v), B_v, C_vᵀ], [B_vᵀ, −γI, D_vᵀ], [C_v, D_v, −γI]] ≺ 0,  [[X, I], [I, Y]] ≻ 0,
 *    A_v = [[AX + B₂M̂, A + B₂N̂C₂], [K̂, YA + L̂C₂]], B_v = [B₁ + B₂N̂D₂₁; YB₁ + L̂D₂₁],
 *    C_v = [C₁X + D₁₂M̂, C₁ + D₁₂N̂C₂], D_v = D₁₁ + D₁₂N̂D₂₁,
 *  solved with its least margin maximized (tr X + tr Y bounded), then the controller from U = I, V = I − YX:
 *    D_K = N̂, C_K = M̂ − D_K C₂X, B_K = V⁻¹(L̂ − YB₂D_K), A_K = V⁻¹(K̂ − VB_KC₂X − YB₂C_K − Y(A + B₂D_KC₂)X).
 *  Unlike the controller of X_cl fixed, it needs no second LMI, and it stays well conditioned when one of X, Y is
 *  large (the mixed-sensitivity plants, where Y grows without bound as γ approaches γ_opt). */
function schererController(b: ReturnType<typeof blocks>, gamma: number, bound: number): SS {
  const { A, B1, B2, C1, C2, D11, D12, D21, n, nw, nz, nu, ny } = b,
    q = (n * (n + 1)) / 2,
    o = { X: 0, Y: q, K: 2 * q, L: 2 * q + n * n, M: 2 * q + n * n + n * ny, N: 2 * q + n * n + n * ny + nu * n },
    nv = o.N + nu * ny,
    rect = (x: number[], at: number, r: number, c: number): Mat =>
      Array.from({ length: r }, (_, i) => x.slice(at + i * c, at + (i + 1) * c)),
    vars = (x: number[]) => ({
      X: symVar(x, o.X, n),
      Y: symVar(x, o.Y, n),
      K: rect(x, o.K, n, n),
      L: rect(x, o.L, n, ny),
      M: rect(x, o.M, nu, n),
      N: rect(x, o.N, nu, ny),
    }),
    I = eye(n),
    gI = (k: number) => eye(k).map(r => r.map(v => -gamma * v)),
    brl = (x: number[]) => {
      const { X, Y, K, L, M, N } = vars(x),
        Av = grid([
          [plus(mul(A, X), mul(B2, M)), plus(A, mul(mul(B2, N), C2))],
          [K, plus(mul(Y, A), mul(L, C2))],
        ]),
        Bv = [...plus(B1, mul(mul(B2, N), D21)), ...plus(mul(Y, B1), mul(L, D21))],
        Cv = grid([[plus(mul(C1, X), mul(D12, M)), plus(C1, mul(mul(D12, N), C2))]]),
        Dv = plus(D11, mul(mul(D12, N), D21));
      return grid([
        [plus(Av, transpose(Av)), Bv, transpose(Cv)],
        [transpose(Bv), gI(nw), transpose(Dv)],
        [Cv, Dv, gI(nz)],
      ]);
    },
    c = new Array<number>(nv + 1).fill(0);
  c[nv] = -1;
  const r = sdp(
      lmi(c, [
        x => shiftI(neg(brl(x)), x[nv]),
        x => {
          const { X, Y } = vars(x);
          return shiftI(
            grid([
              [X, I],
              [I, Y],
            ]),
            x[nv],
          );
        },
        x => {
          const { X, Y } = vars(x);
          return [[bound - trace(X) - trace(Y)]];
        },
      ]),
    ),
    { X, Y, K, L, M, N } = vars(r.x),
    V = plus(I, neg(mul(Y, X))),
    Vi = solve(V, I),
    DK = N,
    CK = plus(M, neg(mul(mul(DK, C2), X))),
    BK = mul(Vi, plus(L, neg(mul(mul(Y, B2), DK)))),
    AK = mul(
      Vi,
      plus(
        plus(K, neg(mul(mul(mul(V, BK), C2), X))),
        neg(plus(mul(mul(Y, B2), CK), mul(mul(Y, plus(A, mul(mul(B2, DK), C2))), X))),
      ),
    );
  return { A: AK, B: BK, C: CK, D: DK, n, m: ny, p: nu };
}

/** The H∞ controller by LMIs (see the head of the file). γ_opt is the least γ of the projected LMIs that a solution
 *  verifies, on two realizations: the plant with its states diagonally balanced, and its balanced realization of
 *  equal Gramians (stable, minimal plants), which conditions the LMIs far better when the poles are far apart; on
 *  each, the bound on tr X + tr Y is raised (×100, up to 10⁸) until γ settles (one of X, Y can grow without bound as
 *  γ approaches γ_opt). The controller for factor·γ_opt is made on the first realization whose γ is within 1 % of
 *  γ_opt: that of X_cl fixed when it reaches γ, else the first of the linearizing change of variables that does, or
 *  the best of them all. */
export function hinfLmi(P0: Plant, opts: { factor?: number; gammaOpt?: number } = {}) {
  const real: (() => Plant | null)[] = [
      () => balanced(P0),
      () => {
        const gb = balancedRealization(P0.sys);
        return gb ? { ...P0, sys: gb } : null;
      },
    ],
    status: string[] = [];
  // the least verified γ of each realization
  const bests: { gamma: number; P: Plant; bound: number }[] = [];
  // 1. γ_opt (unless given), and the realization and bound of the least γ
  for (const make of real) {
    const P = make();
    if (!P) continue;
    if (opts.gammaOpt !== undefined) {
      bests.push({ gamma: opts.gammaOpt, P, bound: 1e4 });
      break;
    }
    let best: { gamma: number; P: Plant; bound: number } | null = null;
    // a larger bound only while γ is not settled (or not verified)
    let prev: ReturnType<typeof gammaStep> | null = null;
    for (const bound of [1e4, 1e6, 1e8]) {
      let g: ReturnType<typeof gammaStep>;
      try {
        g = gammaStep(P, bound);
      } catch {
        break;
      }
      status.push(g.status);
      if (g.verified && (!best || g.gamma < best.gamma)) best = { gamma: g.gamma, P, bound };
      if (prev?.verified && g.verified && g.gamma > 0.999 * prev.gamma) break;
      prev = g;
    }
    if (best) bests.push(best);
  }
  if (!bests.length) throw new Error('hinfLmi: no γ found');
  // γ_opt is the least; the controller is made on the first realization (diagonally balanced: its controllers keep the
  // states of the plant and behave better in D–K iteration) when its γ is within 1 % of γ_opt
  const gammaOpt = Math.min(...bests.map(r => r.gamma)),
    best = bests.find(r => r.gamma <= 1.01 * gammaOpt)!,
    gamma = (opts.factor ?? 1.1) * gammaOpt,
    done = (c: { K: SS; achieved: number }) => ({ gammaOpt, gamma, K: c.K, achieved: c.achieved, status });
  // 2. the controller: of X_cl fixed first, then the change of variables, on the realization of γ_opt and the other
  const cands: { K: SS; achieved: number }[] = [];
  const fixed = fixedController(best.P, best.bound, gamma);
  if (fixed.achieved < gamma) return done(fixed);
  cands.push(fixed);
  for (const make of real) {
    const P = make();
    if (!P) continue;
    for (const bound of [best.bound, best.bound * 100]) {
      try {
        const K = schererController(blocks(P), gamma, bound * (P.sys.n + 1)),
          c = { K, achieved: achievedBy(P0, K) };
        if (c.achieved < gamma) return done(c);
        cands.push(c);
      } catch {
        continue;
      }
    }
  }
  return done(cands.reduce((u, v) => (v.achieved < u.achieved ? v : u)));
}
