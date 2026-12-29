// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= H∞ control by LMIs =================
   The H∞ problem of 036-hinf.ts solved by LMIs instead of Riccati equations (Gahinet and Apkarian, Int. J. Robust
   Nonlinear Control 4, 1994): it needs neither D₁₁ = 0 nor the rank conditions on D₁₂ and D₂₁ (only D₂₂ = 0), so
   that it takes the scaled plants of D–K iteration and the weights of any relative degree.
   - γ_opt: the least γ with X, Y symmetric and
       N_Rᵀ-projected [[AX + XAᵀ, XC₁ᵀ, B₁], [C₁X, −γI, D₁₁], [B₁ᵀ, D₁₁ᵀ, −γI]] ⪯ 0   (N_R: a basis of ker [B₂ᵀ D₁₂ᵀ])
       N_Sᵀ-projected [[AᵀY + YA, YB₁, C₁ᵀ], [B₁ᵀY, −γI, D₁₁ᵀ], [C₁, D₁₁, −γI]] ⪯ 0   (N_S: a basis of ker [C₂ D₂₁])
       [[X, I], [I, Y]] ⪰ 0  (with tr X + tr Y bounded).
   - The controller (of the order of the plant) is made for γ = factor·γ_opt (1.1 by default): X, Y are found well
     inside the LMIs (the least margin s maximized), the Lyapunov matrix of the closed loop is built from them,
       X_cl = [[Y, N], [Nᵀ, −NᵀX]], N = I − YX,
     and with X_cl fixed the bounded real lemma of the closed loop is an LMI in Ω = [[A_K, B_K], [C_K, D_K]], solved
     with its margin maximized. The closed loop is checked: it must be stable with ‖F_l(P, K)‖∞ < γ. */
import { cols, eye, type Mat, mul, rows, solve, transpose, zeros } from './030-matrix.ts';
import { svd } from './032-svd.ts';
import { blocks, lft, type Plant, type SS } from './034-ss.ts';
import { hinfnorm, isStable } from './035-norms.ts';
import { chol } from './036-hinf.ts';
import { lmi, sdp, symVar } from './044-sdp.ts';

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

/** The H∞ controller by LMIs (see the head of the file) */
export function hinfLmi(P0: Plant, opts: { factor?: number; gammaOpt?: number } = {}) {
  const P = balanced(P0),
    b = blocks(P),
    { D22, n } = b;
  if (D22.some(r => r.some(x => x !== 0))) throw new Error('hinfLmi: D₂₂ must be zero');
  const { M1, M2 } = projectedLmis(b),
    q = (n * (n + 1)) / 2,
    XY = (X: Mat, Y: Mat) =>
      grid([
        [X, eye(n)],
        [eye(n), Y],
      ]),
    bound = 1e4 * (n + 1);
  // 1. γ_opt: minimize γ (variables X, Y, γ), unless it is given (a second try at another γ)
  const c1 = [...new Array<number>(2 * q).fill(0), 1],
    r1 =
      opts.gammaOpt === undefined
        ? sdp(
            lmi(c1, [
              x => neg(M1(symVar(x, 0, n), x[2 * q])),
              x => neg(M2(symVar(x, q, n), x[2 * q])),
              x => XY(symVar(x, 0, n), symVar(x, q, n)),
              x => [[bound - trace(symVar(x, 0, n)) - trace(symVar(x, q, n))]],
            ]),
          )
        : null,
    gammaOpt = r1 ? r1.x[2 * q] : opts.gammaOpt!,
    gamma = (opts.factor ?? 1.1) * gammaOpt;
  // 2. X, Y well inside the LMIs at γ: maximize s (variables X, Y, s)
  const r2 = sdp(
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
    // then, with half that margin, the least tr X + tr Y: X, Y of moderate size keep the closed-loop Lyapunov
    // matrix (and the LMI of the controller) well conditioned
    m2 = Math.max(0, r2.x[2 * q]) / 2,
    r3 = sdp(
      lmi(
        [...new Array<number>(q).fill(0), ...new Array<number>(q).fill(0)].map((_, i) => (isDiag(i % q) ? 1 : 0)),
        [
          x => shiftI(neg(M1(symVar(x, 0, n), gamma)), m2),
          x => shiftI(neg(M2(symVar(x, q, n), gamma)), m2),
          x => shiftI(XY(symVar(x, 0, n), symVar(x, q, n)), m2),
        ],
      ),
    ),
    // the controller of X, Y of step 3, or of step 2 (also inside the LMIs) when that is better: the least trace
    // can stop short, and its X, Y then give a worse controller or none
    best = [r3.x, r2.x]
      .map(xy => {
        const K = controllerOf(b, symVar(xy, 0, n), symVar(xy, q, n), gamma),
          CL = lft(P, K);
        return { K, achieved: isStable(CL) ? hinfnorm(CL).norm : Infinity };
      })
      .reduce((u, v) => (v.achieved < u.achieved ? v : u)),
    { K, achieved } = best;
  return { gammaOpt, gamma, K, achieved, status: [r1?.status ?? 'given', r2.status, r3.status] };
  // whether the k-th variable of a symmetric matrix (symVar's order) is on its diagonal
  function isDiag(k: number) {
    for (let i = 0, o = 0; i < n; o += n - i, i++) if (k === o) return true;
    return false;
  }
  function trace(M: Mat) {
    return M.reduce((s, r, i) => s + r[i], 0);
  }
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
