// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The structured singular value μ =================
   μ_Δ(M) = 1 / min{‖Δ‖ : Δ ∈ 𝚫, det(I − MΔ) = 0} (0 when no Δ makes I − MΔ singular), for a structure 𝚫 of
   real scalars, complex scalars (each repeated as often as its block has rows) and full complex blocks
   (UBlock of 043-ulft.ts; Δ maps z to w, M maps w to z). It is not computed exactly but between two bounds:
   - Upper bound (Fan, Tits and Doyle, IEEE TAC 36, 1991): μ ≤ β when there are scalings D (Hermitian, positive
     definite, commuting with Δ: d_i I for a full block, a full matrix for a repeated scalar) and G (Hermitian, on the
     real blocks only) with M*D_z M + j(G M − M*G*) − β² D_w ≺ 0. For a level β this is an LMI in D and G (044-sdp.ts,
     in its real form); every (D, G) gives the bound β(D, G) = √λmax(D_w^{-1/2}(M*D_z M + j(GM − M*G*))D_w^{-1/2}),
     so the least β is found by bisection, each feasible level lowering the upper end to its β(D, G). The start is
     the bound of diagonal scalings balanced by Osborne's iteration on the norms of the blocks of M.
   - Lower bound: any Δ in the unit ball for which MΔ has an eigenvalue λ gives μ ≥ |λ| when Δ/λ is in 𝚫 again —
     always for complex blocks (their phase absorbs that of λ), and for real blocks only when λ is real. The Δ is
     found by the power iteration of Packard and Doyle (Automatica 29, 1993) for the complex blocks, then by a
     search over the real parameters (the vertices of their box when there are few, then sweeps of each parameter
     over a grid) and the phases of the repeated complex scalars. The worst Δ found is returned, scaled by 1/μ, so
     that I − MΔ is singular.
   - For a full block alone μ = σ̄(M); for one repeated complex scalar μ = ρ(M); with at most three complex blocks
     (no repeated scalars) the upper bound equals μ (Doyle, 1982). */
import { eig, rows, zeros } from './030-matrix.ts';
import { cmat, type CMat, cmul, realForm } from './031-complex.ts';
import { freq, type SS } from './034-ss.ts';
import type { UBlock } from './043-ulft.ts';
import { lmi, maxGenEig, sdp, symEigs } from './044-sdp.ts';

/* ---- complex matrices ---- */
const cH = (A: CMat): CMat => ({
  re: A.re[0] ? A.re[0].map((_, j) => A.re.map(r => r[j])) : [],
  im: A.im[0] ? A.im[0].map((_, j) => A.im.map(r => -r[j])) : [],
});
const cadd = (A: CMat, B: CMat, k = 1): CMat => ({
  re: A.re.map((r, i) => r.map((x, j) => x + k * B.re[i][j])),
  im: A.im.map((r, i) => r.map((x, j) => x + k * B.im[i][j])),
});
const cscale = (A: CMat, k: number): CMat => ({
  re: A.re.map(r => r.map(x => x * k)),
  im: A.im.map(r => r.map(x => x * k)),
});
// j A
const cj = (A: CMat): CMat => ({ re: A.im.map(r => r.map(x => -x)), im: A.re });
const czeros = (r: number, c: number): CMat => cmat(zeros(r, c));
const sizes = (blocks: UBlock[]) => ({
  nz: blocks.reduce((s, b) => s + b.cols, 0),
  nw: blocks.reduce((s, b) => s + b.rows, 0),
});
const isScalar = (b: UBlock) => b.kind !== 'full';
const vecNorm = (v: { re: number[]; im: number[] }) => Math.hypot(...v.re, ...v.im);

/** The eigenvalues of a complex square matrix (each twice from its real form; enough for |λ| and for real λ) */
const ceigs = (A: CMat) => eig(realForm(A));

/** The value that Δ shows: ρ(MΔ) when every block is complex, else the largest |λ| of a real eigenvalue */
function valueOf(M: CMat, D: CMat, blocks: UBlock[]): number {
  let L: { re: number; im: number }[];
  try {
    L = ceigs(cmul(M, D));
  } catch {
    // the QR iteration did not converge for this Δ: it gives no bound
    return 0;
  }
  const real = blocks.some(b => b.kind === 'real');
  let v = 0;
  for (const z of L) {
    const a = Math.hypot(z.re, z.im);
    if (!real || Math.abs(z.im) <= 1e-9 * (1 + a)) v = Math.max(v, a);
  }
  return v;
}

/* ---- the scalings of the upper bound ---- */
// the number of variables of a Hermitian k × k matrix, and the matrix from them
const hermCount = (k: number) => k * k;
function hermOf(x: number[], o: number, k: number): CMat {
  const H = czeros(k, k);
  let p = o;
  for (let i = 0; i < k; i++)
    for (let j = i; j < k; j++) {
      H.re[i][j] = H.re[j][i] = x[p++];
      if (j > i) {
        H.im[i][j] = x[p];
        H.im[j][i] = -x[p++];
      }
    }
  return H;
}

/** The layout of the variables of D and G for a structure, and the scalings D_z, D_w, G (w side × z side) for them */
function scalings(blocks: UBlock[], scalarD = false) {
  const { nz, nw } = sizes(blocks),
    layout = blocks.map(b => {
      // a repeated scalar has a full Hermitian D, unless D is asked to be d_i I for every block (D–K iteration)
      const k = b.rows,
        herm = isScalar(b) && !scalarD,
        nd = herm ? hermCount(k) : 1,
        ng = b.kind === 'real' ? hermCount(k) : 0;
      return { b, k, nd, ng, herm };
    }),
    count = layout.reduce((s, l) => s + l.nd + l.ng, 0);
  const build = (x: number[]) => {
    const Dz = czeros(nz, nz),
      Dw = czeros(nw, nw),
      G = czeros(nw, nz);
    let o = 0,
      zi = 0,
      wi = 0;
    for (const l of layout) {
      const put = (T: CMat, H: CMat, r0: number, c0: number) => {
        for (let i = 0; i < rows(H.re); i++)
          for (let j = 0; j < rows(H.re); j++) {
            T.re[r0 + i][c0 + j] = H.re[i][j];
            T.im[r0 + i][c0 + j] = H.im[i][j];
          }
      };
      if (l.herm) {
        const H = hermOf(x, o, l.k);
        put(Dz, H, zi, zi);
        put(Dw, H, wi, wi);
      } else {
        for (let i = 0; i < l.b.cols; i++) Dz.re[zi + i][zi + i] = x[o];
        for (let i = 0; i < l.b.rows; i++) Dw.re[wi + i][wi + i] = x[o];
      }
      o += l.nd;
      if (l.ng) put(G, hermOf(x, o, l.k), wi, zi);
      o += l.ng;
      zi += l.b.cols;
      wi += l.b.rows;
    }
    return { Dz, Dw, G };
  };
  return { count, build, layout };
}

/** The bound β(D, G) of scalings (D_w positive definite) */
function boundOf(M: CMat, s: { Dz: CMat; Dw: CMat; G: CMat }): number {
  const H = cadd(cmul(cmul(cH(M), s.Dz), M), cj(cadd(cmul(s.G, M), cmul(cH(M), cH(s.G)), -1))),
    // λmax of the Hermitian pencil (H, D_w), in real forms
    l = maxGenEig(realForm(H), realForm(s.Dw));
  return Math.sqrt(Math.max(0, l));
}

/** Diagonal scalings balanced by Osborne's iteration on the norms of the blocks of M (a start for the bound) */
function osborne(M: CMat, blocks: UBlock[]): number[] {
  const nb = blocks.length,
    zo: number[] = [],
    wo: number[] = [];
  blocks.reduce(
    (o, b) => {
      zo.push(o[0]);
      wo.push(o[1]);
      return [o[0] + b.cols, o[1] + b.rows];
    },
    [0, 0],
  );
  // N_ij = the norm of the block of M from w-block j to z-block i
  const N = blocks.map((bi, i) =>
      blocks.map((bj, j) => {
        let s = 0;
        for (let r = 0; r < bi.cols; r++)
          for (let c = 0; c < bj.rows; c++) s += M.re[zo[i] + r][wo[j] + c] ** 2 + M.im[zo[i] + r][wo[j] + c] ** 2;
        return Math.sqrt(s);
      }),
    ),
    d = new Array<number>(nb).fill(1);
  for (let it = 0; it < 50; it++)
    for (let i = 0; i < nb; i++) {
      let rs = 0,
        cs = 0;
      for (let j = 0; j < nb; j++)
        if (j !== i) {
          rs += (N[i][j] * d[i]) / d[j];
          cs += (N[j][i] * d[j]) / d[i];
        }
      if (rs > 0 && cs > 0) d[i] *= Math.sqrt(Math.sqrt(cs / rs));
    }
  return d.map(v => v * v);
}

/** The upper bound of μ: its value, and the scalings that give it */
function muUpper(
  M: CMat,
  blocks: UBlock[],
  opts: { lower?: number; tol?: number; start?: { Dz: CMat; Dw: CMat; G: CMat }; scalarD?: boolean } = {},
) {
  const tol = opts.tol ?? 1e-4,
    sc = scalings(blocks, opts.scalarD),
    // the start: Osborne's diagonal scalings, G = 0
    d0 = osborne(M, blocks),
    x0 = new Array<number>(sc.count).fill(0);
  let o = 0;
  sc.layout.forEach((l, i) => {
    // the diagonal entries of a Hermitian variable: row k starts after 2(k − r) − 1 variables of each row r before it
    if (l.herm) for (let k = 0, p = o; k < l.k; k++) ((x0[p] = d0[i]), (p += 2 * (l.k - k) - 1));
    else x0[o] = d0[i];
    o += l.nd + l.ng;
  });
  let best = { value: boundOf(M, sc.build(x0)), scal: sc.build(x0) },
    lo = Math.max(0, opts.lower ?? 0);
  // the scalings of a neighbouring frequency, when they give a lower bound
  if (opts.start) {
    const v = boundOf(M, opts.start);
    if (v < best.value) best = { value: v, scal: opts.start };
  }
  if (best.value === 0) return best;
  // levels just below the bound of the best scalings: each feasible one gives scalings with a lower bound (often much
  // lower); a level shown infeasible, or one that the solver cannot decide, ends the search
  for (let it = 0, step = 0.5; it < 30 && best.value - lo > tol * best.value; it++) {
    const beta = Math.max(lo, best.value * (1 - step)),
      f = balancedStep(M, sc, beta, best.scal),
      v = f.scal ? boundOf(M, f.scal) : Infinity;
    if (v < best.value) best = { value: v, scal: f.scal! };
    if (f.infeasible) lo = Math.max(lo, beta);
    // a level that gave no better bound is too low: try nearer the bound, until the steps are below tol
    if (!(v <= beta)) {
      if (step <= tol / 4) break;
      step /= 4;
    }
  }
  return best;
}

/** One LMI of level β solved on M balanced by the best scalings so far, D = LL* (block by block, so L commutes with
 *  Δ): M̃ = L_z*ML_w⁻*, whose condition with D̃, G̃ is that of M with D_z = L_z D̃_z L_z*, D_w = L_w D̃_w L_w*,
 *  G = L_w G̃ L_z*. The LMI then sees numbers of about unit size even when the scalings are far from I */
function balancedStep(M: CMat, sc: ReturnType<typeof scalings>, beta: number, R: { Dz: CMat; Dw: CMat }) {
  const Lz = cchol(R.Dz),
    Lw = cchol(R.Dw);
  if (!Lz || !Lw) return feasible(M, sc, beta);
  const LwiH = cH(clowerInv(Lw)),
    Mt = cmul(cmul(cH(Lz), M), LwiH),
    f = feasible(Mt, sc, beta),
    t = f.scal;
  return {
    infeasible: f.infeasible,
    scal: t && { Dz: cmul(cmul(Lz, t.Dz), cH(Lz)), Dw: cmul(cmul(Lw, t.Dw), cH(Lw)), G: cmul(cmul(Lw, t.G), cH(Lz)) },
  };
}
const eyeN = (n: number) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
/** The lower Cholesky factor of a Hermitian positive definite matrix (A = LL*), or null */
function cchol(A: CMat): CMat | null {
  const n = A.re.length,
    L = czeros(n, n);
  for (let j = 0; j < n; j++) {
    let d = A.re[j][j];
    for (let k = 0; k < j; k++) d -= L.re[j][k] ** 2 + L.im[j][k] ** 2;
    if (!(d > 0)) return null;
    const ljj = Math.sqrt(d);
    L.re[j][j] = ljj;
    for (let i = j + 1; i < n; i++) {
      // L_ij = (A_ij − Σ_k L_ik conj(L_jk)) / L_jj
      let sr = A.re[i][j],
        si = A.im[i][j];
      for (let k = 0; k < j; k++) {
        sr -= L.re[i][k] * L.re[j][k] + L.im[i][k] * L.im[j][k];
        si -= L.im[i][k] * L.re[j][k] - L.re[i][k] * L.im[j][k];
      }
      L.re[i][j] = sr / ljj;
      L.im[i][j] = si / ljj;
    }
  }
  return L;
}
/** The inverse of a complex lower triangular matrix */
function clowerInv(L: CMat): CMat {
  const n = L.re.length,
    X = czeros(n, n);
  for (let j = 0; j < n; j++) {
    const dr = L.re[j][j],
      di = L.im[j][j],
      dd = dr * dr + di * di;
    X.re[j][j] = dr / dd;
    X.im[j][j] = -di / dd;
    for (let i = j + 1; i < n; i++) {
      let sr = 0,
        si = 0;
      for (let k = j; k < i; k++) {
        sr -= L.re[i][k] * X.re[k][j] - L.im[i][k] * X.im[k][j];
        si -= L.re[i][k] * X.im[k][j] + L.im[i][k] * X.re[k][j];
      }
      const ar = L.re[i][i],
        ai = L.im[i][i],
        aa = ar * ar + ai * ai;
      X.re[i][j] = (sr * ar + si * ai) / aa;
      X.im[i][j] = (si * ar - sr * ai) / aa;
    }
  }
  return X;
}

/** The LMI of level β (on M balanced by balancedStep): maximize s with β²D_w − M*D_z M − j(GM − M*G*) ⪰ sI and,
 *  block by block, D_i ⪰ sI, D_i ⪯ I, −βI ⪯ G_i ⪯ βI (D and G of about unit size). s > 0 shows the level feasible,
 *  s clearly negative infeasible. Returns the scalings found (when D_w ≻ 0) and whether the level was shown
 *  infeasible */
function feasible(M: CMat, sc: ReturnType<typeof scalings>, beta: number) {
  const n = sc.count,
    MH = cH(M),
    nw = M.re[0]?.length ?? 0,
    I = cmat(eyeN(nw)),
    // the constraints on each block's scalings, block by block (small LMIs rather than one of the size of M)
    perBlock: ((x: number[]) => number[][])[] = [],
    herm = (x: number[], o: number, k: number) => (k === 1 ? [[x[o]]] : realForm(hermOf(x, o, k))),
    shifted = (A: number[][], a: number, b: number) => A.map((r, i) => r.map((v, j) => a * v + (i === j ? b : 0)));
  let o = 0;
  for (const l of sc.layout) {
    const od = o,
      og = o + l.nd,
      k = l.herm ? l.k : 1;
    perBlock.push(x => shifted(herm(x, od, k), 1, -x[n]));
    perBlock.push(x => shifted(herm(x, od, k), -1, 1));
    if (l.ng) {
      perBlock.push(x => shifted(herm(x, og, l.k), -1, beta));
      perBlock.push(x => shifted(herm(x, og, l.k), 1, beta));
    }
    o += l.nd + l.ng;
  }
  const P = lmi(
      [...new Array<number>(n).fill(0), -1],
      [
        x => {
          const s = sc.build(x),
            H = cadd(
              cadd(cscale(s.Dw, beta * beta), cmul(cmul(MH, s.Dz), M), -1),
              cj(cadd(cmul(s.G, M), cmul(MH, cH(s.G)), -1)),
              -1,
            );
          return realForm(cadd(H, I, -x[n]));
        },
        ...perBlock,
      ],
    ),
    r = sdp(P, { tol: 1e-7, maxIter: 40 }),
    scal = sc.build(r.x),
    posDef = Math.min(...symEigs(realForm(scal.Dw))) > 0;
  // s at the solution is clearly negative only when the level is infeasible; a small |s| is left undecided
  return { scal: posDef ? scal : null, infeasible: r.status === 'optimal' && r.x[n] < -1e-7 };
}
/* ---- the lower bound ---- */
/** Δ of the structure from the parameters of its blocks: a real number or a phase for a scalar, a unit rank-one
 *  matrix (a, b) for a full block */
type DeltaParam = { kind: 'real'; v: number } | { kind: 'phase'; v: number } | { kind: 'full'; a: MuVec; b: MuVec };
type MuVec = { re: number[]; im: number[] };
function deltaFrom(blocks: UBlock[], ps: DeltaParam[]): CMat {
  const { nz, nw } = sizes(blocks),
    D = czeros(nw, nz);
  let zi = 0,
    wi = 0;
  blocks.forEach((b, i) => {
    const p = ps[i];
    if (p.kind === 'real') for (let k = 0; k < b.rows; k++) D.re[wi + k][zi + k] = p.v;
    else if (p.kind === 'phase')
      for (let k = 0; k < b.rows; k++) ((D.re[wi + k][zi + k] = Math.cos(p.v)), (D.im[wi + k][zi + k] = Math.sin(p.v)));
    else {
      // Δ_i = b a* / (‖b‖ ‖a‖): from the z channels (a) to the w channels (b)
      const na = vecNorm(p.a) || 1,
        nb = vecNorm(p.b) || 1;
      for (let r = 0; r < b.rows; r++)
        for (let c = 0; c < b.cols; c++) {
          const br = p.b.re[r],
            bi = p.b.im[r],
            ar = p.a.re[c],
            ai = -p.a.im[c];
          D.re[wi + r][zi + c] = (br * ar - bi * ai) / (na * nb);
          D.im[wi + r][zi + c] = (br * ai + bi * ar) / (na * nb);
        }
    }
    zi += b.cols;
    wi += b.rows;
  });
  return D;
}

/** The power iteration for the complex blocks (each scalar block taken as a full one): parameters of Δ */
function powerIteration(M: CMat, blocks: UBlock[]): DeltaParam[] {
  const { nz, nw } = sizes(blocks),
    MH = cH(M),
    col = (v: CMat) => ({ re: v.re.map(r => r[0]), im: v.im.map(r => r[0]) }),
    asCol = (v: MuVec): CMat => ({ re: v.re.map(x => [x]), im: v.im.map(x => [x]) }),
    seg = (v: MuVec, o: number, n: number): MuVec => ({ re: v.re.slice(o, o + n), im: v.im.slice(o, o + n) }),
    unit = (v: MuVec) => {
      const n = vecNorm(v) || 1;
      return { re: v.re.map(x => x / n), im: v.im.map(x => x / n) };
    };
  // a fixed start (the results are the same from one run to the next)
  let b: MuVec = {
      re: Array.from({ length: nw }, (_, i) => 1 + 0.1 * i),
      im: Array.from({ length: nw }, (_, i) => 0.05 * i),
    },
    a: MuVec = { re: new Array<number>(nz).fill(0), im: new Array<number>(nz).fill(0) },
    w: MuVec = unit(b);
  for (let it = 0; it < 60; it++) {
    a = unit(col(cmul(M, asCol(b))));
    // z_i = (‖w_i‖ / ‖a_i‖) a_i
    const z: MuVec = { re: [], im: [] };
    let zo = 0,
      wo = 0;
    for (const bl of blocks) {
      const ai = seg(a, zo, bl.cols),
        k = vecNorm(seg(w, wo, bl.rows)) / (vecNorm(ai) || 1);
      z.re.push(...ai.re.map(x => x * k));
      z.im.push(...ai.im.map(x => x * k));
      zo += bl.cols;
      wo += bl.rows;
    }
    w = unit(col(cmul(MH, asCol(z))));
    // b_i = (‖a_i‖ / ‖w_i‖) w_i
    const nb: MuVec = { re: [], im: [] };
    zo = 0;
    wo = 0;
    for (const bl of blocks) {
      const wi = seg(w, wo, bl.rows),
        k = vecNorm(seg(a, zo, bl.cols)) / (vecNorm(wi) || 1);
      nb.re.push(...wi.re.map(x => x * k));
      nb.im.push(...wi.im.map(x => x * k));
      zo += bl.cols;
      wo += bl.rows;
    }
    b = nb;
  }
  let zo = 0,
    wo = 0;
  return blocks.map(bl => {
    const ai = seg(a, zo, bl.cols),
      bi = seg(b, wo, bl.rows);
    zo += bl.cols;
    wo += bl.rows;
    if (bl.kind === 'full') return { kind: 'full', a: ai, b: bi };
    // a scalar: the phase of b a* (its first channel), or its sign for a real one
    const re = bi.re[0] * ai.re[0] + bi.im[0] * ai.im[0],
      im = bi.im[0] * ai.re[0] - bi.re[0] * ai.im[0];
    return bl.kind === 'real' ? { kind: 'real', v: re >= 0 ? 1 : -1 } : { kind: 'phase', v: Math.atan2(im, re) };
  });
}

/** The lower bound of μ and the Δ that gives it (‖Δ‖ = 1/μ, I − MΔ singular), from a start (the worst parameters
 *  at the previous frequency) or none */
function muLower(
  M: CMat,
  blocks: UBlock[],
  start?: DeltaParam[],
): { value: number; delta: CMat; params: DeltaParam[] } {
  let best = { value: -1, params: [] as DeltaParam[] };
  const tryP = (ps: DeltaParam[]) => {
    const v = valueOf(M, deltaFrom(blocks, ps), blocks);
    if (v > best.value) best = { value: v, params: ps.map(p => ({ ...p })) };
  };
  const pw = powerIteration(M, blocks);
  tryP(pw);
  if (start && start.length === blocks.length) tryP(start);
  const searched = blocks.flatMap((b, i) => (b.kind === 'real' || (b.kind === 'complex' && b.rows > 1) ? [i] : []));
  // the vertices of the box of the real parameters (when there are at most 10)
  const reals = blocks.flatMap((b, i) => (b.kind === 'real' ? [i] : []));
  if (reals.length && reals.length <= 10)
    for (let mask = 0; mask < 1 << reals.length; mask++) {
      const ps = best.params.map(p => ({ ...p }));
      reals.forEach((i, k) => (ps[i] = { kind: 'real', v: mask & (1 << k) ? 1 : -1 }));
      tryP(ps);
    }
  // sweeps of each searched parameter over a grid, the others kept
  for (let sweep = 0; sweep < 2; sweep++)
    for (const i of searched) {
      const base = best.params;
      for (let g = 0; g <= 20; g++) {
        const ps = base.map(p => ({ ...p }));
        ps[i] = blocks[i].kind === 'real' ? { kind: 'real', v: -1 + g / 10 } : { kind: 'phase', v: (Math.PI * g) / 10 };
        tryP(ps);
      }
    }
  const value = Math.max(0, best.value),
    delta =
      value > 0
        ? scaledDelta(M, deltaFrom(blocks, best.params), blocks, value)
        : czeros(sizes(blocks).nw, sizes(blocks).nz);
  return { value, delta, params: best.params };
}

/** Δ scaled so that I − MΔ is singular: by 1/λ for the eigenvalue λ of MΔ of the bound (real λ, or a complex λ
 *  whose phase is given to the complex blocks) */
function scaledDelta(M: CMat, D: CMat, blocks: UBlock[], value: number): CMat {
  const real = blocks.some(b => b.kind === 'real'),
    L = ceigs(cmul(M, D)).filter(z => !real || Math.abs(z.im) <= 1e-9 * (1 + Math.hypot(z.re, z.im))),
    lam = L.reduce((p, z) =>
      Math.abs(Math.hypot(z.re, z.im) - value) < Math.abs(Math.hypot(p.re, p.im) - value) ? z : p,
    ),
    a = Math.hypot(lam.re, lam.im),
    // 1/λ = (cos φ − j sin φ)/|λ|
    c = lam.re / a / a,
    s = -lam.im / a / a;
  return {
    re: D.re.map((r, i) => r.map((x, j) => x * c - D.im[i][j] * s)),
    im: D.im.map((r, i) => r.map((x, j) => x * c + D.re[i][j] * s)),
  };
}

/** Both bounds of μ(M) for a structure */
export function mu(
  M: CMat,
  blocks: UBlock[],
  opts: { start?: DeltaParam[]; scalings?: { Dz: CMat; Dw: CMat; G: CMat }; tol?: number } = {},
) {
  const lower = muLower(M, blocks, opts.start),
    upper = muUpper(M, blocks, { lower: lower.value, start: opts.scalings, tol: opts.tol });
  return { lower: lower.value, upper: upper.value, delta: lower.delta, params: lower.params, scalings: upper.scal };
}

/** The bounds of μ of a stable system M(s) (inputs w, outputs z) over frequencies: each bound at each frequency
 *  (to a relative tolerance of 10⁻³, each starting from the scalings and the worst Δ of the frequency before), their
 *  peaks over the frequencies and ω = ∞ (value, frequency; the upper peak computed again to 10⁻⁴), and the worst Δ
 *  at the peak of the lower bound */
export function muFreq(M: SS, blocks: UBlock[], w: number[]) {
  const lower: number[] = [],
    upper: number[] = [];
  let start: DeltaParam[] | undefined,
    scal: { Dz: CMat; Dw: CMat; G: CMat } | undefined,
    peakL = { value: 0, freq: 0, delta: null as CMat | null },
    peakU = { value: 0, freq: 0, scal: undefined as { Dz: CMat; Dw: CMat; G: CMat } | undefined };
  for (const om of w) {
    const Mj = freq(M, om),
      r = mu(Mj, blocks, { start, scalings: scal, tol: 1e-3 });
    start = r.params;
    scal = r.scalings;
    lower.push(r.lower);
    upper.push(r.upper);
    if (r.lower > peakL.value) peakL = { value: r.lower, freq: om, delta: r.delta };
    if (r.upper > peakU.value) peakU = { value: r.upper, freq: om, scal: r.scalings };
  }
  if (peakU.scal) peakU.value = muUpper(freq(M, peakU.freq), blocks, { lower: peakL.value, start: peakU.scal }).value;
  // at ω → ∞, M(jω) → D: a peak there (as when a parameter in a denominator can reach zero) is shown at Infinity
  const atInf = mu(cmat(M.D), blocks, { start, scalings: scal });
  if (atInf.upper > peakU.value) peakU = { value: atInf.upper, freq: Infinity, scal: atInf.scalings };
  if (atInf.lower > peakL.value) peakL = { value: atInf.lower, freq: Infinity, delta: atInf.delta };
  return { w, lower, upper, peakLower: peakL, peakUpper: { value: peakU.value, freq: peakU.freq } };
}

/** The scalings of the D step of D–K iteration at one frequency: the upper bound of μ with every block taken as
 *  complex and D = diag(d_i I) (one positive number for each block), and those numbers divided by the last one (the
 *  block of performance), with the scalings to start the next frequency from */
export function muDScales(M: CMat, blocks: UBlock[], start?: { Dz: CMat; Dw: CMat; G: CMat }) {
  const cblocks = blocks.map(b => ({ ...b, kind: b.kind === 'real' ? ('complex' as const) : b.kind })),
    r = muUpper(M, cblocks, { tol: 1e-3, start, scalarD: true });
  let o = 0;
  const d = cblocks.map(b => {
    const v = r.scal.Dz.re[o][o];
    o += b.cols;
    return v;
  });
  return { value: r.value, d: d.map(v => Math.sqrt(v / d[d.length - 1])), scal: r.scal };
}

/** The spectral radius of a complex square matrix (μ for one repeated complex scalar) */
export const specRadius = (M: CMat): number => Math.max(0, ...ceigs(M).map(z => Math.hypot(z.re, z.im)));
