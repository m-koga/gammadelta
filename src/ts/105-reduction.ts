// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Model and controller reduction =================
   The second textbook, chapter 12. Four ways to reduce a controller K of the loop u = K e, e = r − G y:
   - balanced truncation (038-balred.ts) of the stable part of K, the bound 2 Σ_{i>r} σᵢ of ‖K − K_r‖∞;
   - the optimal Hankel norm approximation of the stable part (Glover 1984): from the balanced realization with
     σ = σ_{r+1} put last, Ĝ = (Â, B̂, Ĉ, D̂) with Γ = Σ₁² − σ²I, Â = Γ⁻¹(σ²A₁₁ᵀ + Σ₁A₁₁Σ₁ − σC₁ᵀUB₁ᵀ),
     B̂ = Γ⁻¹(Σ₁B₁ + σC₁ᵀU), Ĉ = C₁Σ₁ + σUB₁ᵀ, D̂ = D − σU, B₂ = −C₂ᵀU. G − Ĝ is σ times an all-pass, Ĝ has r stable
     poles, and its stable part K_r has ‖K − K_r‖_H = σ_{r+1}; with the best constant (for one input and one output,
     found on a grid of frequencies) ‖K − K_r‖∞ ≤ Σ_{i>r} σᵢ, half the bound of balanced truncation;
   - the balanced truncation of the normalized left coprime factors [Ñ M̃] of K (unstable K too), K_r = M̃_r⁻¹Ñ_r:
     the loop stays stable when ‖[Ñ − Ñ_r, M̃ − M̃_r]‖∞ < b(G, K) = 1/‖[I; K](I + GK)⁻¹[I, G]‖∞, the stability margin
     of the loop (as in H∞ loop shaping);
   - the frequency-weighted balanced truncation (Enns 1984) with the weights of the closed loop: T − T_r ≈
     S G (K − K_r) S, so the input weight S and the output weight S G; the Gramians of K are the blocks of those of
     K S and of S G K. It keeps K_r close to K where the loop needs it; neither stability nor a bound is assured.
   The unstable part of K (an integrator) is kept as it is by the three methods that need a stable system. */
import { add, eig, eye, inv, type Mat, mul, rows, scale, solve, sub, transpose, zeros } from './030-matrix.ts';
import { svd } from './032-svd.ts';
import { lyap, ric } from './033-riccati.ts';
import { freq, lft, loopFunctions, parallel, type SS, scaled, series, ss } from './034-ss.ts';
import { hinfnorm, isStable } from './035-norms.ts';
import { chol } from './036-hinf.ts';
import { balanceDiag, balancedRealization, balred, scaleRealization, truncateBalanced } from './038-balred.ts';
import { weightS } from './050-models.ts';
import type { RedMethod } from './060-state.ts';
import { loopStep } from './086-specs.ts';
import { rpAnalysis, type UStructure } from './099-structured.ts';

const part = (M: Mat, r: number[], c: number[]): Mat => r.map(i => c.map(j => M[i][j]));
const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);
const emptySS = (p: number, m: number, D: Mat = zeros(p, m)): SS => ss([], [], zeros(p, 0), D);

// the matrix sign function by Newton's iteration with the scaling of the determinant
function matSign(A: Mat): Mat {
  const n = rows(A);
  let Z = A.map(r => r.slice());
  for (let k = 0; k < 100; k++) {
    const Zi = inv(Z),
      // |det Z|^(-1/n) from the LU of solve is not at hand: the scaling by the norms of Z and Z⁻¹
      nz = Math.sqrt(Z.reduce((s, r) => s + r.reduce((t, x) => t + x * x, 0), 0)),
      ni = Math.sqrt(Zi.reduce((s, r) => s + r.reduce((t, x) => t + x * x, 0), 0)),
      c = k < 20 ? Math.sqrt(ni / nz) : 1,
      Zn = add(scale(Z, c / 2), scale(Zi, 1 / (2 * c))),
      d = Math.sqrt(sub(Zn, Z).reduce((s, r) => s + r.reduce((t, x) => t + x * x, 0), 0));
    Z = Zn;
    if (d < 1e-13 * n) break;
  }
  return Z;
}
// an orthonormal basis of the range of a projector of rank k
const basisOf = (P: Mat, k: number): Mat => svd(P).U.map(r => r.slice(0, k));

/** The system as the sum of its stable part (with D) and its unstable part (poles with Re ≥ −10⁻⁹ of the scale, so
 *  an integrator is unstable) */
export function stableSplit(G0: SS): { s: SS; u: SS } {
  const n = G0.n;
  if (!n) return { s: G0, u: emptySS(G0.p, G0.m) };
  const G = scaleRealization(G0);
  const big = 1 + Math.max(...G.A.map(r => r.reduce((t, x) => t + Math.abs(x), 0))),
    Z = matSign(G.A.map((r, i) => r.map((x, j) => x + (i === j ? 1e-9 * big : 0)))),
    Pu = scale(add(eye(n), Z), 0.5),
    ku = Math.round(Pu.reduce((t, r, i) => t + r[i], 0));
  if (ku <= 0) return { s: G, u: emptySS(G.p, G.m) };
  if (ku >= n) return { s: emptySS(G.p, G.m, G.D), u: ss(G.A, G.B, G.C, zeros(G.p, G.m)) };
  const Vs = basisOf(sub(eye(n), Pu), n - ku),
    Vu = basisOf(Pu, ku),
    Tm = Vs.map((r, i) => [...r, ...Vu[i]]),
    Ti = inv(Tm),
    A = mul(mul(Ti, G.A), Tm),
    B = mul(Ti, G.B),
    C = mul(G.C, Tm),
    s = range(0, n - ku),
    u = range(n - ku, n);
  return {
    s: ss(
      part(A, s, s),
      s.map(i => B[i]),
      C.map(r => s.map(j => r[j])),
      G.D,
    ),
    u: ss(
      part(A, u, u),
      u.map(i => B[i]),
      C.map(r => u.map(j => r[j])),
      zeros(G.p, G.m),
    ),
  };
}

// the pseudo-inverse
function pinv(M: Mat): Mat {
  const d = svd(M),
    tol = 1e-10 * (d.s[0] || 1);
  return mul(
    d.V.map(r => r.map((x, j) => (d.s[j] > tol ? x / d.s[j] : 0))),
    transpose(d.U),
  );
}

// a balanced realization of a stable system (unlike balancedRealization, also nearly not minimal) and its Hankel
// singular values
function balanced(G0: SS): { G: SS; hsv: number[] } {
  const G = scaleRealization(G0),
    t = truncateBalanced(G, lyap(transpose(G.A), mul(G.B, transpose(G.B))), lyap(G.A, mul(transpose(G.C), G.C)), G.n);
  return { G: t.sys, hsv: t.sv };
}

/** The optimal Hankel norm approximation of a stable system to r states (see the head of the file): the stable part
 *  of Ĝ with its constant (the best one for one input and one output), the Hankel singular values and the bound
 *  Σ_{i>r} σᵢ (each distinct value once) */
export function hankelApprox(G0: SS, r: number): { sys: SS; hsv: number[]; bound: number } {
  if (!isStable(G0)) throw new Error('Hankel norm approximation: the system must be stable');
  const { G, hsv } = balanced(G0),
    n = G.n;
  if (r >= n) return { sys: G0, hsv, bound: 0 };
  const sig = hsv[r],
    same = range(0, n).filter(i => Math.abs(hsv[i] - sig) <= 1e-9 * hsv[0]),
    k1 = range(0, n).filter(i => !same.includes(i)),
    distinct = hsv.slice(r).filter((s, i, a) => i === 0 || Math.abs(s - a[i - 1]) > 1e-9 * hsv[0]),
    bound = distinct.reduce((t, s) => t + s, 0);
  if (r <= 0 || !k1.length) {
    const D0 = r <= 0 ? bestConstant(G0, emptySS(G.p, G.m)) : G.D;
    return { sys: emptySS(G.p, G.m, D0), hsv, bound };
  }
  const S1 = k1.map(i => hsv[i]),
    A11 = part(G.A, k1, k1),
    B1 = k1.map(i => G.B[i]),
    B2 = same.map(i => G.B[i]),
    C1 = G.C.map(row => k1.map(j => row[j])),
    C2 = G.C.map(row => same.map(j => row[j])),
    U = scale(mul(pinv(transpose(C2)), B2), -1),
    Gi = S1.map(s => 1 / (s * s - sig * sig)),
    lead = (M: Mat) => M.map((row, i) => row.map(x => x * Gi[i])),
    S1M = (M: Mat) => M.map((row, i) => row.map(x => x * S1[i])),
    MS1 = (M: Mat) => M.map(row => row.map((x, j) => x * S1[j])),
    C1tU = mul(transpose(C1), U),
    Ah = lead(sub(add(scale(transpose(A11), sig * sig), MS1(S1M(A11))), scale(mul(C1tU, transpose(B1)), sig))),
    Bh = lead(add(S1M(B1), scale(C1tU, sig))),
    Ch = add(MS1(C1), scale(mul(U, transpose(B1)), sig)),
    Dh = sub(G.D, scale(U, sig)),
    st = stableSplit(ss(Ah, Bh, Ch, Dh)).s,
    sys = ss(st.A, st.B, st.C, G.m === 1 && G.p === 1 ? bestConstant(G0, st) : st.D);
  return { sys, hsv, bound };
}

// the constant D₀ of G_h that makes ‖G − G_h‖∞ least, for one input and one output (on a grid of frequencies:
// the least radius of a disc about a real point that holds the curve G − G_h, by golden section)
function bestConstant(G: SS, Gh: SS): Mat {
  if (G.m !== 1 || G.p !== 1) return Gh.D;
  const E = parallel(G, scaled(ss(Gh.A, Gh.B, Gh.C, zeros(1, 1)), -1)),
    w = [0, ...Array.from({ length: 800 }, (_, i) => 10 ** (-5 + (11 * i) / 799))],
    z = w.map(om => {
      const f = freq(E, om);
      return [f.re[0][0], f.im[0][0]];
    }),
    cost = (d: number) => Math.max(...z.map(([x, y]) => Math.hypot(x - d, y))),
    xs = z.map(p => p[0]);
  let a = Math.min(...xs),
    b = Math.max(...xs);
  const g = (Math.sqrt(5) - 1) / 2;
  for (let k = 0; k < 80; k++) {
    const c = b - g * (b - a),
      d = a + g * (b - a);
    if (cost(c) < cost(d)) b = d;
    else a = c;
  }
  return [[(a + b) / 2]];
}

// a realization of the same system with comparable entries: the stable part balanced, the unstable part scaled
function wellScaled(G: SS): SS {
  if (!G.n) return G;
  const sp = stableSplit(G),
    bs = sp.s.n ? (balancedRealization(sp.s) ?? sp.s) : sp.s;
  return sp.u.n ? parallel(bs, scaleRealization(sp.u)) : bs;
}

/** The normalized left coprime factors [Ñ M̃] of a system (K = M̃⁻¹Ñ, ÑÑ* + M̃M̃* = I), stable; null when the Riccati
 *  equation has no stabilizing solution (a mode that cannot be stabilized or detected) */
export function leftCoprime(G0: SS): SS | null {
  const { A, B, C, D, n, m, p } = wellScaled(G0),
    R = add(eye(p), mul(D, transpose(D))),
    Rt = add(eye(m), mul(transpose(D), D)),
    Ri = inv(R),
    Rti = inv(Rt),
    At = sub(A, mul(mul(B, mul(Rti, transpose(D))), C)),
    // the filter Riccati equation Ã Z + Z Ãᵀ − Z Cᵀ R⁻¹ C Z + B R̃⁻¹ Bᵀ = 0
    Z = n ? ric(transpose(At), mul(mul(transpose(C), Ri), C), mul(mul(B, Rti), transpose(B))) : [];
  if (!Z) return null;
  const H = scale(mul(add(mul(B, transpose(D)), mul(Z, transpose(C))), Ri), -1),
    L = chol(R);
  if (!L) return null;
  const Li = inv(L);
  return ss(
    add(A, mul(H, C)),
    add(B, mul(H, D)).map((row, i) => [...row, ...H[i]]),
    mul(Li, C),
    mul(
      Li,
      D.map((row, i) => [...row, ...eye(p)[i]]),
    ),
  );
}

// the controllability Gramian of (A, B) or the observability Gramian of (A, C), computed in the coordinates balanced
// by balanceDiag (x = D x̃: P = D P̃ D, Q = D⁻¹ Q̃ D⁻¹), for realizations whose poles are far apart
function gramian(A: Mat, M: Mat, kind: 'c' | 'o'): Mat {
  const d = balanceDiag(A),
    At = A.map((r, i) => r.map((x, j) => (x * d[j]) / d[i]));
  if (kind === 'c') {
    const Bt = M.map((r, i) => r.map(x => x / d[i])),
      Pt = lyap(transpose(At), mul(Bt, transpose(Bt)));
    return Pt.map((r, i) => r.map((x, j) => x * d[i] * d[j]));
  }
  const Ct = M.map(r => r.map((x, j) => x * d[j])),
    Qt = lyap(At, mul(transpose(Ct), Ct));
  return Qt.map((r, i) => r.map((x, j) => x / (d[i] * d[j])));
}

// the frequency-weighted Gramians of K (stable) for the input weight Wi (K Wi) and the output weight Wo (Wo K)
function weightedGramians(K: SS, Wi: SS, Wo: SS): { P: Mat; Q: Mat } {
  const nk = K.n,
    no = Wo.n,
    // K Wi: x_K' = A_K x_K + B_K (C_i x_i + D_i u), x_i' = A_i x_i + B_i u
    Ai = [...K.A.map((r, i) => [...r, ...mul(K.B, Wi.C)[i]]), ...Wi.A.map(r => [...zeros(1, nk)[0], ...r])],
    Bi = [...mul(K.B, Wi.D), ...Wi.B],
    // Wo K: x_K' = A_K x_K + B_K e, x_o' = A_o x_o + B_o C_K x_K, y = D_o C_K x_K + C_o x_o
    Ao = [...K.A.map(r => [...r, ...zeros(1, no)[0]]), ...Wo.A.map((r, i) => [...mul(Wo.B, K.C)[i], ...r])],
    Co = mul(Wo.D, K.C).map((r, i) => [...r, ...Wo.C[i]]),
    P = gramian(Ai, Bi, 'c'),
    Q = gramian(Ao, Co, 'o');
  return { P: part(P, range(0, nk), range(0, nk)), Q: part(Q, range(0, nk), range(0, nk)) };
}

/** The sensitivity S and S G of the loop of G and K (r to e, and a disturbance at the input of G to y) */
export function loopWeights(G: SS, K: SS): { S: SS; SG: SS } {
  const p = G.p,
    m = G.m,
    // the plant with the input disturbance d and u: outputs y and the measurement e = −y
    P = {
      sys: ss(
        G.A,
        G.B.map(r => [...r, ...r]),
        [...G.C, ...scale(G.C, -1)],
        [...G.D.map(r => [...r, ...r]), ...scale(G.D, -1).map(r => [...r, ...r])],
      ),
      nu: m,
      ny: p,
    };
  return { S: loopFunctions(G, K).S, SG: lft(P, K) };
}

/** A controller reduced to r states by a method, with the values the method truncates (Hankel singular values, of
 *  the coprime factors, or weighted) and its bound (NaN: none) */
export interface Reduced {
  K: SS;
  sv: number[];
  bound: number;
  /** the states of the unstable part kept (0 for the coprime factors) */
  kept: number;
}

/** The controller K reduced to r states by a method (see the head of the file); null when r is below the states of
 *  its unstable part or the method fails */
export function reduceController(G: SS, K: SS, method: RedMethod, r: number): Reduced | null {
  if (method === 'coprime') {
    const F = leftCoprime(K);
    if (!F) return null;
    const b = balred(F, r),
      Fr = b.sys,
      p = K.p,
      Bn = Fr.B.map(row => row.slice(0, K.m)),
      Bm = Fr.B.map(row => row.slice(K.m)),
      Dn = Fr.D.map(row => row.slice(0, K.m)),
      Dm = Fr.D.map(row => row.slice(K.m)),
      Dmi = solve(Dm, eye(p)),
      Kr = Fr.n
        ? ss(sub(Fr.A, mul(mul(Bm, Dmi), Fr.C)), sub(Bn, mul(mul(Bm, Dmi), Dn)), mul(Dmi, Fr.C), mul(Dmi, Dn))
        : emptySS(K.p, K.m, mul(Dmi, Dn));
    return { K: Kr, sv: b.hsv, bound: b.bound, kept: 0 };
  }
  const sp = stableSplit(K),
    rs = r - sp.u.n;
  if (rs < 0) return null;
  const Ks = scaleRealization(sp.s);
  let red: { sys: SS; sv: number[]; bound: number };
  if (method === 'balanced') {
    const b = balred(Ks, rs);
    red = { sys: b.sys, sv: b.hsv, bound: b.bound };
  } else if (method === 'hankel') {
    const h = hankelApprox(Ks, rs);
    red = { sys: h.sys, sv: h.hsv, bound: h.bound };
  } else {
    const wt = loopWeights(G, K);
    if (!isStable(wt.S) || !isStable(wt.SG)) return null;
    const g = weightedGramians(Ks, wt.S, wt.SG),
      t = truncateBalanced(Ks, g.P, g.Q, rs);
    red = { sys: t.sys, sv: t.sv, bound: NaN };
  }
  return { K: sp.u.n ? parallel(red.sys, sp.u) : red.sys, sv: red.sv, bound: red.bound, kept: sp.u.n };
}

/** How the loop changes when K is replaced by K_r: ‖K − K_r‖∞, ‖S G (K − K_r)‖∞ (below 1: the loop stays stable for
 *  sure, for a stable error), ‖T − T_r‖∞, whether the reduced loop is stable, the error of the coprime factors and the
 *  stability margin b(G, K) for the method of the coprime factors (NaN otherwise), and the Hankel norm of the error */
export function reductionError(G: SS, K: SS, red: Reduced, method: RedMethod) {
  const Kr = red.K,
    sp = method === 'coprime' ? null : stableSplit(K),
    spr = method === 'coprime' ? null : stableSplit(Kr),
    // the error of the stable parts when K_r keeps the unstable part of K and no more (else K − K_r is unstable)
    E = sp && spr && spr.u.n === sp.u.n ? parallel(sp.s, scaled(spr.s, -1)) : parallel(K, scaled(Kr, -1)),
    eK = hinfnorm(E).norm,
    w = loopWeights(G, K),
    eSG = isStable(E) ? hinfnorm(series(E, w.SG)).norm : NaN,
    T = loopFunctions(G, K).T,
    Tr = loopFunctions(G, Kr).T,
    stable = isStable(Tr),
    eT = stable ? hinfnorm(parallel(T, scaled(Tr, -1))).norm : Infinity,
    hankel = isStable(E) ? hankelNorm(E) : NaN;
  let eF = NaN,
    b = NaN;
  if (method === 'coprime') {
    const F = leftCoprime(K),
      Fr = leftCoprime(Kr);
    if (F && Fr) eF = hinfnorm(parallel(F, scaled(Fr, -1))).norm;
    b = stabilityMargin(G, K);
  }
  return { eK, eSG, eT, stable, eF, b, hankel };
}

/** The Hankel norm of a stable system, √λ_max(PQ) (accurate for the largest value even when the realization is far
 *  from minimal, as the difference of two realizations of nearly the same system) */
export function hankelNorm(G0: SS): number {
  if (!G0.n) return 0;
  const G = scaleRealization(G0),
    P = lyap(transpose(G.A), mul(G.B, transpose(G.B))),
    Q = lyap(G.A, mul(transpose(G.C), G.C));
  return Math.sqrt(Math.max(0, ...eig(mul(P, Q)).map(z => z.re)));
}

/** The curves of the panel: the gains of K, of K_r and of K − K_r in dB at the frequencies w, and the step responses
 *  of the loops of K and K_r on the plant G up to tEnd (single loops) */
export function reductionCurves(G: SS, K: SS, Kr: SS, w: number[], tEnd: number) {
  const db = (x: number) => 20 * Math.log10(Math.max(x, 1e-12)),
    fk = w.map(om => freq(K, om)),
    fr = w.map(om => freq(Kr, om));
  return {
    K: fk.map(f => db(Math.hypot(f.re[0][0], f.im[0][0]))),
    Kr: fr.map(f => db(Math.hypot(f.re[0][0], f.im[0][0]))),
    diff: fk.map((f, i) => db(Math.hypot(f.re[0][0] - fr[i].re[0][0], f.im[0][0] - fr[i].im[0][0]))),
    step: loopStep(G, K, null, tEnd, 400),
    stepR: loopStep(G, Kr, null, tEnd, 400),
  };
}

/** The peak of μ of robust performance of the loop of the uncertain parameters us with the controller K (the weights
 *  W_S and W_u of the settings, as D–K iteration), over the frequencies w; NaN when it cannot be computed */
export function reducedMu(us: UStructure, weights: Record<string, number>, K: SS, w: number[]): number {
  try {
    return rpAnalysis(us, weightS(weights), weights.wu, K, w).peak.value;
  } catch {
    return NaN;
  }
}

/** The stability margin b(G, K) = 1/‖[I; K](I + GK)⁻¹[I, G]‖∞ of a loop of one input and one output (0 when the loop
 *  is unstable), on a grid of frequencies */
export function stabilityMargin(G: SS, K: SS): number {
  if (!isStable(loopFunctions(G, K).T)) return 0;
  const w = Array.from({ length: 1500 }, (_, i) => 10 ** (-5 + (11 * i) / 1499));
  let peak = 0;
  for (const om of w) {
    const g = freq(G, om),
      k = freq(K, om),
      gr = g.re[0][0],
      gi = g.im[0][0],
      kr = k.re[0][0],
      ki = k.im[0][0],
      // 1 + g k
      lr = 1 + gr * kr - gi * ki,
      li = gr * ki + gi * kr,
      s = 1 / Math.hypot(lr, li);
    peak = Math.max(peak, s * Math.hypot(1, Math.hypot(kr, ki)) * Math.hypot(1, Math.hypot(gr, gi)));
  }
  return 1 / peak;
}
