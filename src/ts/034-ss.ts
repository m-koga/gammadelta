// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Systems in state space and their connections =================
   A system ẋ = Ax + Bu, y = Cx + Du keeps its sizes (n states, m inputs, p outputs) besides its matrices, so that a
   static gain (n = 0) is a system too. Transfer functions are realized in the controllable canonical form and
   transfer-function matrices entry by entry (not minimal; the analyses do not need it). The connections are the
   usual ones: series, parallel, the block diagonal, and the lower linear fractional transformation F_l(P, K) of a
   generalized plant P and a controller K, the closed loop of the H∞ problem. */
import { cols, eye, type Mat, mul, rows, solve, sub, add, zeros, scale } from './030-matrix.ts';
import { type CMat, freqFn } from './031-complex.ts';

/** A linear system: its matrices and sizes */
export interface SS {
  A: Mat;
  B: Mat;
  C: Mat;
  D: Mat;
  n: number;
  m: number;
  p: number;
}

/** A system from its matrices (sizes from D when there is no state) */
export function ss(A: Mat, B: Mat, C: Mat, D: Mat): SS {
  const n = rows(A),
    m = n ? cols(B) : cols(D),
    p = n ? rows(C) : rows(D);
  if (n && (rows(B) !== n || cols(A) !== n || cols(C) !== n)) throw new Error('ss: the sizes of A, B and C differ');
  if (rows(D) !== p || cols(D) !== m) throw new Error('ss: the size of D differs');
  return { A, B: n ? B : [], C: n ? C : zeros(p, 0), D, n, m, p };
}

/** A static gain D (p × m) */
export const gain = (D: Mat): SS => ({ A: [], B: [], C: zeros(rows(D), 0), D, n: 0, m: cols(D), p: rows(D) });

// a block [[X, 0], [0, Y]] of matrices of given sizes (one may be empty)
const blk = (X: Mat, xr: number, xc: number, Y: Mat, yr: number, yc: number): Mat => [
  ...Array.from({ length: xr }, (_, i) => [...X[i], ...new Array<number>(yc).fill(0)]),
  ...Array.from({ length: yr }, (_, i) => [...new Array<number>(xc).fill(0), ...Y[i]]),
];
const hcat = (X: Mat, Y: Mat, r: number): Mat =>
  Array.from({ length: r }, (_, i) => [...(X[i] ?? []), ...(Y[i] ?? [])]);
// the product of matrices of given sizes, also when an inner size is zero
const mulz = (X: Mat, Y: Mat, r: number, c: number): Mat => (rows(Y) === 0 ? zeros(r, c) : mul(X, Y));

/** A transfer function num(s)/den(s) (coefficients by decreasing powers; proper) in the controllable canonical form */
export function tf(num: number[], den: number[]): SS {
  let d = den.slice();
  while (d.length > 1 && d[0] === 0) d = d.slice(1);
  if (!d.length || d[0] === 0) throw new Error('tf: the denominator is zero');
  let nm = num.slice();
  while (nm.length > 1 && nm[0] === 0) nm = nm.slice(1);
  const n = d.length - 1;
  if (nm.length > d.length) throw new Error('tf: not proper');
  const a = d.map(x => x / d[0]),
    b = [...new Array<number>(d.length - nm.length).fill(0), ...nm.map(x => x / d[0])],
    D0 = b[0];
  if (!n) return gain([[D0]]);
  // ẋ = A x + B u with the companion matrix; y = (b − b₀a) · x
  const A = zeros(n, n);
  for (let i = 0; i < n - 1; i++) A[i][i + 1] = 1;
  for (let j = 0; j < n; j++) A[n - 1][j] = -a[n - j];
  const B = zeros(n, 1);
  B[n - 1][0] = 1;
  const C = [Array.from({ length: n }, (_, j) => b[n - j] - D0 * a[n - j])];
  return ss(A, B, C, [[D0]]);
}

/** The systems one after the other: u → G₁ → G₂ → y */
export function series(G1: SS, G2: SS): SS {
  if (G1.p !== G2.m) throw new Error('series: the sizes do not match');
  const n = G1.n + G2.n;
  return {
    A: [...hcat(G1.A, zeros(G1.n, G2.n), G1.n), ...hcat(mulz(G2.B, G1.C, G2.n, G1.n), G2.A, G2.n)],
    B: [...G1.B, ...mulz(G2.B, G1.D, G2.n, G1.m)],
    C: hcat(mulz(G2.D, G1.C, G2.p, G1.n), G2.C, G2.p),
    D: mul(G2.D, G1.D),
    n,
    m: G1.m,
    p: G2.p,
  };
}

/** The sum G₁ + G₂ (the same input, the outputs added) */
export function parallel(G1: SS, G2: SS): SS {
  if (G1.m !== G2.m || G1.p !== G2.p) throw new Error('parallel: the sizes do not match');
  return {
    A: blk(G1.A, G1.n, G1.n, G2.A, G2.n, G2.n),
    B: [...G1.B, ...G2.B],
    C: hcat(G1.C, G2.C, G1.p),
    D: add(G1.D, G2.D),
    n: G1.n + G2.n,
    m: G1.m,
    p: G1.p,
  };
}

/** The block diagonal diag(G₁, G₂): separate inputs and outputs */
export const append = (G1: SS, G2: SS): SS => ({
  A: blk(G1.A, G1.n, G1.n, G2.A, G2.n, G2.n),
  B: blk(G1.B, G1.n, G1.m, G2.B, G2.n, G2.m),
  C: blk(G1.C, G1.p, G1.n, G2.C, G2.p, G2.n),
  D: blk(G1.D, G1.p, G1.m, G2.D, G2.p, G2.m),
  n: G1.n + G2.n,
  m: G1.m + G2.m,
  p: G1.p + G2.p,
});

/** The outputs of systems with the same input, one under the other */
export const stack = (G1: SS, G2: SS): SS => {
  if (G1.m !== G2.m) throw new Error('stack: the inputs differ');
  return {
    A: blk(G1.A, G1.n, G1.n, G2.A, G2.n, G2.n),
    B: [...G1.B, ...G2.B],
    C: blk(G1.C, G1.p, G1.n, G2.C, G2.p, G2.n),
    D: [...G1.D, ...G2.D],
    n: G1.n + G2.n,
    m: G1.m,
    p: G1.p + G2.p,
  };
};

/** The inputs of systems side by side, their outputs added: [G₁ G₂] */
export const beside = (G1: SS, G2: SS): SS => {
  if (G1.p !== G2.p) throw new Error('beside: the outputs differ');
  return {
    A: blk(G1.A, G1.n, G1.n, G2.A, G2.n, G2.n),
    B: blk(G1.B, G1.n, G1.m, G2.B, G2.n, G2.m),
    C: hcat(G1.C, G2.C, G1.p),
    D: hcat(G1.D, G2.D, G1.p),
    n: G1.n + G2.n,
    m: G1.m + G2.m,
    p: G1.p,
  };
};

/** A transfer-function matrix from its entries [i][j] = [num, den] */
export function tfMatrix(entries: [number[], number[]][][]): SS {
  const p = entries.length,
    m = entries[0].length;
  let G: SS | null = null;
  for (let j = 0; j < m; j++) {
    let col: SS | null = null;
    for (let i = 0; i < p; i++) {
      const g = tf(...entries[i][j]);
      col = col ? stack(col, g) : g;
    }
    G = G ? beside(G, col as SS) : (col as SS);
  }
  return G as SS;
}

/** The system scaled by k (the output) */
export const scaled = (G: SS, k: number): SS => ({ ...G, C: scale(G.C, k), D: scale(G.D, k) });

// the frequency function of each system, made at its first use: its work arrays are then reused at every frequency
// (a system is never changed after it is made)
const freqFns = new WeakMap<SS, (w: number) => CMat>();
/** The frequency response G(jω) (p × m) */
export function freq(G: SS, w: number): CMat {
  let f = freqFns.get(G);
  if (!f) freqFns.set(G, (f = freqFn(G.A, G.B, G.C, G.D)));
  return f(w);
}

/** A generalized plant: a system whose last nu inputs are the controller's output u and last ny outputs are the
 *  measurements y (the first inputs are w, the first outputs z) */
export interface Plant {
  sys: SS;
  nu: number;
  ny: number;
}

/** The blocks A, B₁, B₂, C₁, C₂, D₁₁, D₁₂, D₂₁, D₂₂ of a generalized plant */
export function blocks(P: Plant) {
  const { A, B, C, D, n, m, p } = P.sys,
    nw = m - P.nu,
    nz = p - P.ny,
    part = (M: Mat, r0: number, r1: number, c0: number, c1: number) => M.slice(r0, r1).map(r => r.slice(c0, c1));
  return {
    A,
    B1: part(B, 0, n, 0, nw),
    B2: part(B, 0, n, nw, m),
    C1: part(C, 0, nz, 0, n),
    C2: part(C, nz, p, 0, n),
    D11: part(D, 0, nz, 0, nw),
    D12: part(D, 0, nz, nw, m),
    D21: part(D, nz, p, 0, nw),
    D22: part(D, nz, p, nw, m),
    n,
    nw,
    nu: P.nu,
    nz,
    ny: P.ny,
  };
}

/** The closed loop F_l(P, K) from w to z, with the controller u = K y; throws when I − D_K D₂₂ is singular */
export function lft(P: Plant, K: SS): SS {
  const b = blocks(P);
  if (K.m !== b.ny || K.p !== b.nu) throw new Error('lft: the controller does not fit the plant');
  const nk = K.n;
  // u = M (D_K C₂ x + C_K x_K + D_K D₂₁ w), M = (I − D_K D₂₂)⁻¹
  const M = solve(sub(eye(b.nu), mul(K.D, b.D22)), eye(b.nu)),
    Ux = mul(M, mulz(K.D, b.C2, b.nu, b.n)),
    Uk = mulz(M, K.C, b.nu, nk),
    Uw = mul(M, mul(K.D, b.D21)),
    // y = C₂ x + D₂₁ w + D₂₂ u
    Yx = add(b.C2, mulz(b.D22, Ux, b.ny, b.n)),
    Yk = mulz(b.D22, Uk, b.ny, nk),
    Yw = add(b.D21, mul(b.D22, Uw));
  const A = [
      ...hcat(add(b.A, mulz(b.B2, Ux, b.n, b.n)), mulz(b.B2, Uk, b.n, nk), b.n),
      ...hcat(mulz(K.B, Yx, nk, b.n), add(K.A, mulz(K.B, Yk, nk, nk)), nk),
    ],
    B = [...add(b.B1, mulz(b.B2, Uw, b.n, b.nw)), ...mulz(K.B, Yw, nk, b.nw)],
    C = hcat(add(b.C1, mulz(b.D12, Ux, b.nz, b.n)), mulz(b.D12, Uk, b.nz, nk), b.nz),
    D = add(b.D11, mul(b.D12, Uw));
  return { A, B, C, D, n: b.n + nk, m: b.nw, p: b.nz };
}

/** The functions of the loop with unit negative feedback, u = K e, e = r − G u: the sensitivity S = (I + GK)⁻¹
 *  (r to e), the complementary sensitivity T = GK(I + GK)⁻¹ (r to G u) and KS (r to u) */
export function loopFunctions(G: SS, K: SS): { S: SS; T: SS; KS: SS } {
  // the plant with w (the reference r) and u: outputs e = r − G u, y_G = G u, u, and the measurement e
  const p = G.p,
    m = G.m,
    P = (outs: 'S' | 'T' | 'KS'): Plant => {
      const Ip = eye(p),
        rowS = { C: scale(G.C, -1), D: [...Ip.map((r, i) => [...r, ...G.D[i].map(x => -x)])] },
        rowT = { C: G.C, D: G.D.map(r => [...new Array<number>(p).fill(0), ...r]) },
        rowU = { C: zeros(m, G.n), D: eye(m).map(r => [...new Array<number>(p).fill(0), ...r]) },
        z = outs === 'S' ? rowS : outs === 'T' ? rowT : rowU;
      return {
        sys: {
          A: G.A,
          B: G.A.map((_, i) => [...new Array<number>(p).fill(0), ...G.B[i]]),
          C: [...z.C, ...rowS.C],
          D: [...z.D, ...rowS.D],
          n: G.n,
          m: p + m,
          p: z.D.length + p,
        },
        nu: m,
        ny: p,
      };
    };
  return { S: lft(P('S'), K), T: lft(P('T'), K), KS: lft(P('KS'), K) };
}
