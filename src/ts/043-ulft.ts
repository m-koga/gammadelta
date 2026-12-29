// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Uncertain matrices and systems as LFTs =================
   An uncertain matrix is the upper LFT F_u(M, Δ) = M₂₂ + M₂₁Δ(I − M₁₁Δ)⁻¹M₁₂ of a constant matrix M and a
   block-diagonal Δ: y = M₂₂u + M₂₁w, z = M₁₁w + M₁₂u, w = Δz. Each channel of Δ (a row of z, a column of w) is
   tagged with the name of its block, so that sums, products, inverses and concatenations of uncertain matrices are
   uncertain matrices again (the channels of the two operands side by side), and a parameter used twice becomes a
   repeated scalar block.
   - A real parameter p = p₀ + wδ, δ ∈ [−1, 1], is ureal: M = [[0, 1], [w, p₀]]. A complex one, |δ| ≤ 1, is ucomplex.
   - An unstructured block Δ (r × c, ‖Δ‖ ≤ 1) is ufull: M = [[0, I_c], [I_r, 0]] (y = Δu); it may be used once.
   - ublocks puts the channels of each block together and gives the structure of Δ (the order of the blocks is the
     order in which their names first appear); usample evaluates the matrix for values of the blocks.
   - uss makes the interconnection of an uncertain system whose matrix [[A, B], [C, D]] is one uncertain matrix:
     ẋ = Ax + Bu with the uncertainty pulled out, a system with inputs [w; u] and outputs [z; y] (Zhou, Doyle and
     Glover, Robust and Optimal Control, ch. 10). Closing a controller on its last inputs and outputs (lft of
     034-ss.ts) gives the M of the M–Δ structure. */
import { add, cols, eye, type Mat, mul, rows, scale, solve, sub, zeros } from './030-matrix.ts';
import { svd } from './032-svd.ts';
import type { SS } from './034-ss.ts';

/** The kind of a block of Δ: a real scalar (repeated as often as it is used), a complex scalar, or a full complex
 *  block */
type BlockKind = 'real' | 'complex' | 'full';
/** A block of the structure of Δ: its name and kind, its size (rows × cols of Δ_i, rows = cols = the number of
 *  repetitions for a scalar), and for a scalar its nominal value and its weight (p = p₀ + wδ) */
export interface UBlock {
  name: string;
  kind: BlockKind;
  rows: number;
  cols: number;
  nominal?: number;
  weight?: number;
}
/** An uncertain matrix: the blocks of M (z has M₁₁'s rows, w its columns), the name of the block of each channel,
 *  and the blocks that are used */
export interface UMat {
  M11: Mat;
  M12: Mat;
  M21: Mat;
  M22: Mat;
  z: string[];
  w: string[];
  blocks: Record<string, UBlock>;
}

const hcat = (...Ms: Mat[]): Mat => Ms[0].map((_, i) => Ms.flatMap(M => M[i]));
const vcat = (...Ms: Mat[]): Mat => Ms.flat();
// a matrix with r rows and c columns, also with no rows or columns
const sized = (M: Mat, r: number, c: number): Mat => (r && c ? M : zeros(r, c));
const mulz = (A: Mat, B: Mat, r: number, c: number): Mat => (r && c && cols(A) ? mul(A, B) : zeros(r, c));
const nz = (U: UMat) => U.z.length;
const nw = (U: UMat) => U.w.length;
const sizeOf = (U: UMat): [number, number] => [rows(U.M22), cols(U.M22)];

function merged(a: Record<string, UBlock>, b: Record<string, UBlock>): Record<string, UBlock> {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (out[k] && out[k].kind === 'full' && a[k] !== b[k]) throw new Error(`the full block ${k} is used twice`);
    if (out[k] && out[k].kind !== v.kind) throw new Error(`the block ${k} has two kinds`);
    out[k] = out[k] ?? v;
  }
  return out;
}

/** A constant matrix as an uncertain one (no channels) */
export const uconst = (A: Mat): UMat => {
  const r = rows(A),
    c = r ? cols(A) : 0;
  return { M11: [], M12: zeros(0, c), M21: zeros(r, 0), M22: A, z: [], w: [], blocks: {} };
};

/** A real parameter p = nominal + weight·δ, δ ∈ [−1, 1] (1 × 1) */
export const ureal = (name: string, nominal: number, weight: number): UMat => ({
  M11: [[0]],
  M12: [[1]],
  M21: [[weight]],
  M22: [[nominal]],
  z: [name],
  w: [name],
  blocks: { [name]: { name, kind: 'real', rows: 1, cols: 1, nominal, weight } },
});
/** A complex parameter p = nominal + weight·δ, |δ| ≤ 1 (1 × 1) */
export const ucomplex = (name: string, nominal: number, weight: number): UMat => ({
  ...ureal(name, nominal, weight),
  blocks: { [name]: { name, kind: 'complex', rows: 1, cols: 1, nominal, weight } },
});
/** An unstructured block Δ (rows × cols, ‖Δ‖ ≤ 1): y = Δu */
export const ufull = (name: string, r: number, c: number): UMat => ({
  M11: zeros(c, r),
  M12: eye(c),
  M21: eye(r),
  M22: zeros(r, c),
  z: new Array<string>(c).fill(name),
  w: new Array<string>(r).fill(name),
  blocks: { [name]: { name, kind: 'full', rows: r, cols: c } },
});

/** X + Y */
export function uadd(X: UMat, Y: UMat): UMat {
  const [r, c] = sizeOf(X);
  return {
    M11: blockDiag(X.M11, Y.M11, [nz(X), nw(X)], [nz(Y), nw(Y)]),
    M12: vcat(sized(X.M12, nz(X), c), sized(Y.M12, nz(Y), c)),
    M21: hcat(sized(X.M21, r, nw(X)), sized(Y.M21, r, nw(Y))),
    M22: add(X.M22, Y.M22),
    z: [...X.z, ...Y.z],
    w: [...X.w, ...Y.w],
    blocks: merged(X.blocks, Y.blocks),
  };
}
/** X Y (u goes through Y first) */
export function umul(X: UMat, Y: UMat): UMat {
  const [r] = sizeOf(X),
    c = cols(Y.M22),
    zx = nz(X),
    zy = nz(Y),
    wx = nw(X),
    wy = nw(Y);
  return {
    M11: vcat(hcat(sized(X.M11, zx, wx), mulz(X.M12, Y.M21, zx, wy)), hcat(zeros(zy, wx), sized(Y.M11, zy, wy))),
    M12: vcat(mulz(X.M12, Y.M22, zx, c), sized(Y.M12, zy, c)),
    M21: hcat(sized(X.M21, r, wx), mulz(X.M22, Y.M21, r, wy)),
    M22: mulz(X.M22, Y.M22, r, c),
    z: [...X.z, ...Y.z],
    w: [...X.w, ...Y.w],
    blocks: merged(X.blocks, Y.blocks),
  };
}
/** X⁻¹ (X square, M₂₂ nonsingular) */
export function uinv(X: UMat): UMat {
  const n = rows(X.M22),
    Xi = solve(X.M22, eye(n)),
    zx = nz(X),
    wx = nw(X);
  return {
    M11: sub(sized(X.M11, zx, wx), mulz(mulz(X.M12, Xi, zx, n), X.M21, zx, wx)),
    M12: mulz(X.M12, Xi, zx, n),
    M21: scale(mulz(Xi, X.M21, n, wx), -1),
    M22: Xi,
    z: X.z,
    w: X.w,
    blocks: X.blocks,
  };
}
/** k X for a number k */
export const uscale = (X: UMat, k: number): UMat => umul(uconst(scale(eye(rows(X.M22)), k)), X);

/** [X Y] (the same number of rows) */
function uhcat(X: UMat, Y: UMat): UMat {
  const [r] = sizeOf(X),
    cx = cols(X.M22),
    cy = cols(Y.M22);
  return {
    M11: blockDiag(X.M11, Y.M11, [nz(X), nw(X)], [nz(Y), nw(Y)]),
    M12: blockDiag(X.M12, Y.M12, [nz(X), cx], [nz(Y), cy]),
    M21: hcat(sized(X.M21, r, nw(X)), sized(Y.M21, r, nw(Y))),
    M22: hcat(X.M22, Y.M22),
    z: [...X.z, ...Y.z],
    w: [...X.w, ...Y.w],
    blocks: merged(X.blocks, Y.blocks),
  };
}
/** [X; Y] (the same number of columns) */
function uvcat(X: UMat, Y: UMat): UMat {
  const c = cols(X.M22),
    rx = rows(X.M22),
    ry = rows(Y.M22);
  return {
    M11: blockDiag(X.M11, Y.M11, [nz(X), nw(X)], [nz(Y), nw(Y)]),
    M12: vcat(sized(X.M12, nz(X), c), sized(Y.M12, nz(Y), c)),
    M21: blockDiag(X.M21, Y.M21, [rx, nw(X)], [ry, nw(Y)]),
    M22: vcat(X.M22, Y.M22),
    z: [...X.z, ...Y.z],
    w: [...X.w, ...Y.w],
    blocks: merged(X.blocks, Y.blocks),
  };
}
/** An uncertain matrix of uncertain entries (a grid of 1 × 1, or of blocks that fit) */
export const ugrid = (G: (UMat | number)[][]): UMat =>
  G.map(row => row.map(e => (typeof e === 'number' ? uconst([[e]]) : e)).reduce(uhcat)).reduce(uvcat);

/** The block-diagonal matrix of two matrices of the sizes given (either may have no rows or columns) */
function blockDiag(A: Mat, B: Mat, [ra, ca]: number[], [rb, cb]: number[]): Mat {
  const out = zeros(ra + rb, ca + cb);
  for (let i = 0; i < ra; i++) for (let j = 0; j < ca; j++) out[i][j] = A[i][j];
  for (let i = 0; i < rb; i++) for (let j = 0; j < cb; j++) out[ra + i][ca + j] = B[i][j];
  return out;
}

/** The channels of each block put together, in the order of the blocks: the uncertain matrix with its channels
 *  permuted and those of each scalar block reduced (reduceBlock), and the structure of Δ */
export function ublocks(U0: UMat): { U: UMat; blocks: UBlock[] } {
  const g = grouped(U0),
    kept: UBlock[] = [];
  let U = g.U,
    oz = 0,
    ow = 0;
  for (const b of g.blocks) {
    if (b.kind !== 'full') {
      U = reduceBlock(U, oz, ow, b.rows);
      const m = U.z.filter(t => t === b.name).length;
      if (m) kept.push({ ...b, rows: m, cols: m });
      oz += m;
      ow += m;
    } else {
      kept.push(b);
      oz += b.cols;
      ow += b.rows;
    }
  }
  return { U, blocks: kept };
}

/** The k channels of a repeated scalar block at offset o reduced to as few as give the same matrix for every value
 *  of the scalar: for its channels the matrix is a "system" in δ, A = M₁₁ of the block, B its rows to the other
 *  inputs, C its columns from the other outputs, and only its controllable and observable part matters
 *  (F_u depends on δ through C(δ⁻¹I − A)⁻¹B). Orthonormal bases from singular value decompositions; δI commutes
 *  with the change of basis. */
function reduceBlock(U: UMat, oz: number, ow: number, k: number): UMat {
  const q = U.z.length,
    [r, c] = sizeOf(U),
    N = [...hcat(sized(U.M11, q, q), sized(U.M12, q, c)), ...hcat(sized(U.M21, r, q), U.M22)].map(row => row.slice()),
    rest = (n: number, o: number) => Array.from({ length: n }, (_, i) => i).filter(i => i < o || i >= o + k),
    R = rest(q + r, oz),
    Cc = rest(q + c, ow),
    Iz = Array.from({ length: k }, (_, i) => oz + i),
    Iw = Array.from({ length: k }, (_, i) => ow + i),
    A = Iz.map(i => Iw.map(j => N[i][j])),
    B = Iz.map(i => Cc.map(j => N[i][j])),
    C = R.map(i => Iw.map(j => N[i][j])),
    scaleN = 1 + Math.max(...N.flat().map(Math.abs)),
    basis = (K: Mat, cnt: number): Mat => {
      // the left singular vectors of K (cnt rows) whose singular values are not negligible
      if (!K.length || !K[0].length) return zeros(cnt, 0);
      const d = svd(K),
        keep = d.s.filter(v => v > 1e-10 * scaleN).length;
      return d.U.map(row => row.slice(0, keep));
    };
  // controllable part: span of B, AB, …
  let K: Mat = B.map(row => row.slice()),
    P: Mat = B;
  for (let i = 1; i < k; i++) {
    P = mul(A, P.length && P[0].length ? P : zeros(k, 0));
    K = K.map((row, j) => [...row, ...P[j]]);
  }
  const Q = basis(K, k);
  const A1 = mulz(mulz(transposeM(Q), A, cols(Q), k), Q, cols(Q), cols(Q)),
    C1 = mulz(C, Q, C.length, cols(Q));
  // observable part: span of C₁ᵀ, A₁ᵀC₁ᵀ, …
  let O: Mat = transposeM(C1),
    W = O;
  for (let i = 1; i < cols(Q); i++) {
    W = mul(transposeM(A1), W);
    O = O.map((row, j) => [...row, ...W[j]]);
  }
  const Pb = cols(Q) ? basis(O, cols(Q)) : zeros(0, 0),
    T = mulz(Q, Pb, k, cols(Pb)),
    m = cols(T),
    Tt = transposeM(T),
    newA = mulz(mulz(Tt, A, m, k), T, m, m),
    newB = mulz(Tt, B, m, Cc.length),
    newC = mulz(C, T, R.length, m);
  // the matrix with the block's channels replaced: rows R (outside) and the m new ones at o, the same for columns
  const rowsOut = [...R.slice(0, oz), ...new Array(m).fill(-1), ...R.slice(oz)],
    colsOut = [...Cc.slice(0, ow), ...new Array(m).fill(-1), ...Cc.slice(ow)],
    full = rowsOut.map((ri, a) =>
      colsOut.map((cj, b) => {
        if (ri >= 0 && cj >= 0) return N[ri][cj];
        if (ri < 0 && cj < 0) return newA[a - oz][b - ow];
        if (ri < 0) return newB[a - oz][Cc.indexOf(cj)];
        return newC[R.indexOf(ri)][b - ow];
      }),
    ),
    q2 = q - k + m,
    tag = U.z[oz];
  return {
    ...U,
    M11: full.slice(0, q2).map(row => row.slice(0, q2)),
    M12: full.slice(0, q2).map(row => row.slice(q2)),
    M21: full.slice(q2).map(row => row.slice(0, q2)),
    M22: full.slice(q2).map(row => row.slice(q2)),
    z: [...U.z.slice(0, oz), ...new Array<string>(m).fill(tag), ...U.z.slice(oz + k)],
    w: [...U.w.slice(0, ow), ...new Array<string>(m).fill(tag), ...U.w.slice(ow + k)],
  };
}
const transposeM = (A: Mat): Mat => (A.length ? A[0].map((_, j) => A.map(r => r[j])) : []);

// the channels of each block put together, in the order in which the names first appear
function grouped(U: UMat): { U: UMat; blocks: UBlock[] } {
  const names = [...new Set([...U.z, ...U.w])],
    zi = names.flatMap(n => U.z.flatMap((t, i) => (t === n ? [i] : []))),
    wi = names.flatMap(n => U.w.flatMap((t, i) => (t === n ? [i] : []))),
    blocks = names.map(n => {
      const b = U.blocks[n],
        cz = U.z.filter(t => t === n).length,
        rw = U.w.filter(t => t === n).length;
      return { ...b, rows: rw, cols: cz };
    });
  return {
    U: {
      ...U,
      M11: zi.map(i => wi.map(j => U.M11[i][j])),
      M12: zi.map(i => U.M12[i]),
      M21: U.M21.map(r => wi.map(j => r[j])),
      z: zi.map(i => U.z[i]),
      w: wi.map(j => U.w[j]),
    },
    blocks,
  };
}

/** Δ of the structure of an uncertain matrix (ublocks order) for values of its blocks: a number δ for a real
 *  scalar, a matrix for a full block (real only here); a block not given is 0 */
function deltaOf(blocks: UBlock[], values: Record<string, number | Mat>): Mat {
  const n = blocks.reduce((s, b) => s + b.rows, 0),
    m = blocks.reduce((s, b) => s + b.cols, 0),
    D = zeros(n, m);
  let r = 0,
    c = 0;
  for (const b of blocks) {
    const v = values[b.name] ?? 0;
    for (let i = 0; i < b.rows; i++)
      for (let j = 0; j < b.cols; j++) D[r + i][c + j] = typeof v === 'number' ? (i === j ? v : 0) : v[i][j];
    r += b.rows;
    c += b.cols;
  }
  return D;
}

/** The value F_u(M, Δ) of an uncertain matrix for values of its blocks (deltaOf); throws when I − M₁₁Δ is singular */
export function usample(U0: UMat, values: Record<string, number | Mat>): Mat {
  const { U, blocks } = ublocks(U0),
    q = nz(U);
  if (!q) return U.M22;
  const D = deltaOf(blocks, values),
    [r, c] = sizeOf(U),
    W = solve(sub(eye(q), mul(U.M11, D)), U.M12);
  return add(U.M22, mulz(mulz(U.M21, D, r, q), W, r, c));
}

/** The interconnection of the uncertain system ẋ = Ax + Bu, y = Cx + Du whose [[A, B], [C, D]] is the uncertain
 *  matrix U (n states): a system with inputs [w; u] and outputs [z; y], and the structure of Δ (w = Δz) */
export function uss(U0: UMat, n: number): { sys: SS; blocks: UBlock[]; nw: number; nz: number } {
  const { U, blocks } = ublocks(U0),
    q = nz(U),
    qw = nw(U),
    [r, c] = sizeOf(U),
    p = r - n,
    m = c - n,
    pick = (M: Mat, r0: number, r1: number, c0: number, c1: number) => M.slice(r0, r1).map(row => row.slice(c0, c1));
  const M12 = sized(U.M12, q, c),
    M21 = sized(U.M21, r, qw),
    M11 = sized(U.M11, q, qw);
  // ẋ = A₀x + B_w w + B₀u; z = C_z x + D_zw w + D_zu u; y = C₀x + D_yw w + D₀u
  const sys: SS = {
    A: pick(U.M22, 0, n, 0, n),
    B: hcat(sized(pick(M21, 0, n, 0, qw), n, qw), sized(pick(U.M22, 0, n, n, c), n, m)),
    C: vcat(sized(pick(M12, 0, q, 0, n), q, n), sized(pick(U.M22, n, r, 0, n), p, n)),
    D: vcat(
      hcat(M11, sized(pick(M12, 0, q, n, c), q, m)),
      hcat(sized(pick(M21, n, r, 0, qw), p, qw), sized(pick(U.M22, n, r, n, c), p, m)),
    ),
    n,
    m: qw + m,
    p: q + p,
  };
  return { sys, blocks, nw: qw, nz: q };
}
