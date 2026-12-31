// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Design with LMIs =================
   The second textbook, chapter 8: state feedback u = Kx designed by LMIs in X ≻ 0 and Y = KX (the change of variables
   K = YX⁻¹ makes the conditions on the closed loop A + BK linear), for the performance channel from an input
   disturbance w (entering with u) to z = [y; ρu]:
   - H∞: the bounded real lemma of the closed loop, [[He(AX + BY), B, (CX)ᵀ, (ρY)ᵀ], [Bᵀ, −γI, 0, 0], [CX, 0, −γI, 0],
     [ρY, 0, 0, −γI]] ⪯ 0, the least γ;
   - H2: He(AX + BY) + BBᵀ ⪯ 0, [[W, [CX; ρY]], [·ᵀ, X]] ⪰ 0, the least tr W (‖·‖₂² ≤ tr W);
   with, optionally, an LMI region for the closed-loop poles in the same X (Chilali and Gahinet): a decay rate α
   (Re s < −α: He(AX + BY) + 2αX ⪯ 0) and a damping ζ (the cone |Im s| ≤ −Re s·tan θ, cos θ = ζ:
   [[sin θ He(M), cos θ (M − Mᵀ)], [cos θ (Mᵀ − M), sin θ He(M)]] ⪯ 0, M = AX + BY); and, optionally, the same X, Y
   at every vertex of the box of the uncertain parameters (a robust, quadratically stabilizing K). The least bound is
   found first; then X, Y are taken well inside the LMIs at 1.05 times it (their least margin maximized, X bounded),
   so that K is not on the edge. The closed loops with K are then checked: their poles and their actual norms. */
import { add, eig, eye, inv, type Mat, mul, rows, scale, sub, transpose, zeros } from './030-matrix.ts';
import { type SS, ss } from './034-ss.ts';
import { h2norm, hinfnorm, isStable } from './035-norms.ts';
import { hinfsyn, mixsynPlant } from './036-hinf.ts';
import { balanceDiag } from './038-balred.ts';
import { lmi, sdp, symVar } from './044-sdp.ts';
import { hinfLmi } from './048-hinflmi.ts';
import { isModel, weightS, weightT, weightU } from './050-models.ts';
import { plantSys } from './051-entered-plant.ts';
import type { State } from './060-state.ts';
import { stepResponse } from './070-response.ts';

/** The settings of the design: the objective, the weight ρ of u in z, the decay rate α and the damping ζ of the poles
 *  (0: none), and whether K must serve every vertex of the box */
interface LmiDesignSpec {
  obj: 'hinf' | 'h2';
  rho: number;
  alpha: number;
  zeta: number;
  robust: boolean;
}
/** A plant in state space: ẋ = Ax + Bu + B_w w, y = Cx (B_w = B, w with u, when it is not given) */
interface SfPlant {
  A: Mat;
  B: Mat;
  C: Mat;
  Bw?: Mat;
}

const he = (M: Mat) => add(M, transpose(M));
const nsym = (n: number) => (n * (n + 1)) / 2;
const block = (rowsOf: Mat[][]): Mat => rowsOf.flatMap(r => r[0].map((_, i) => r.flatMap(M => M[i])));
const shift = (M: Mat, s: number) => M.map((r, i) => r.map((v, j) => (i === j ? v - s : v)));

/** The LMIs of the design (each ⪯ 0 is written as −(…) ⪰ 0) for the variables X, Y, the bound b (γ, or the
 *  entries of W), less a margin s on each */
function lmis(plants: SfPlant[], spec: LmiDesignSpec, n: number, m: number) {
  const p = rows(plants[0].C) + m,
    kx = nsym(n),
    ky = m * n,
    kw = spec.obj === 'h2' ? nsym(p) : 1,
    Yof = (x: number[]) => Array.from({ length: m }, (_, i) => x.slice(kx + i * n, kx + (i + 1) * n)),
    theta = Math.acos(Math.min(1, Math.max(0, spec.zeta))),
    blocks: ((x: number[], s: number) => Mat)[] = [];
  for (const { A, B, C, Bw: Bw0 } of plants) {
    const Bw = Bw0 ?? B,
      mw = Bw[0].length,
      Y = Yof,
      Mof = (x: number[]) => add(mul(A, symVar(x, 0, n)), mul(B, Y(x))),
      Zof = (x: number[]) => [...mul(C, symVar(x, 0, n)), ...scale(Y(x), spec.rho)];
    if (spec.obj === 'hinf')
      blocks.push((x, s) => {
        const g = x[kx + ky],
          Z = Zof(x);
        return shift(
          scale(
            block([
              [he(Mof(x)), Bw, transpose(Z)],
              [transpose(Bw), scale(eye(mw), -g), zeros(mw, p)],
              [Z, zeros(p, mw), scale(eye(p), -g)],
            ]),
            -1,
          ),
          s,
        );
      });
    else {
      blocks.push((x, s) => shift(scale(add(he(Mof(x)), mul(Bw, transpose(Bw))), -1), s));
      blocks.push((x, s) => {
        const Z = Zof(x);
        return shift(
          block([
            [symVar(x, kx + ky, p), Z],
            [transpose(Z), symVar(x, 0, n)],
          ]),
          s,
        );
      });
    }
    if (spec.alpha > 0)
      blocks.push((x, s) => shift(scale(add(he(Mof(x)), scale(symVar(x, 0, n), 2 * spec.alpha)), -1), s));
    if (spec.zeta > 0)
      blocks.push((x, s) => {
        const M = Mof(x),
          H = scale(he(M), Math.sin(theta)),
          D = scale(sub(M, transpose(M)), Math.cos(theta));
        return shift(
          scale(
            block([
              [H, D],
              [transpose(D), H],
            ]),
            -1,
          ),
          s,
        );
      });
  }
  return { blocks, kx, ky, kw, p, Yof };
}

/** The state feedback K of the settings for the plants (one, or the vertices of the box): the least bound of the
 *  LMIs (γ, or √tr W for H2), K = YX⁻¹, and whether the LMIs could be solved; null when they could not */
export function sfDesign(plants0: SfPlant[], spec: LmiDesignSpec) {
  // the states balanced by one diagonal similarity x = D x̃ for every plant (it conditions the LMIs; K = K̃ D⁻¹)
  const d = balanceDiag(plants0[0].A),
    plants = plants0.map(P => ({
      A: P.A.map((r, i) => r.map((v, j) => (v * d[j]) / d[i])),
      B: P.B.map((r, i) => r.map(v => v / d[i])),
      C: P.C.map(r => r.map((v, j) => v * d[j])),
      Bw: (P.Bw ?? P.B).map((r, i) => r.map(v => v / d[i])),
    })),
    n = rows(plants[0].A),
    m = plants[0].B[0].length,
    L = lmis(plants, spec, n, m),
    nv = L.kx + L.ky + L.kw,
    trW = (x: number[]) => {
      const W = symVar(x, L.kx + L.ky, L.p);
      return W.reduce((t, r, i) => t + r[i], 0);
    },
    costOf = (i: number) => {
      if (spec.obj === 'hinf') return i === L.kx + L.ky ? 1 : 0;
      // tr W: the diagonal entries of W in the order of symVar
      const k = i - L.kx - L.ky;
      if (k < 0) return 0;
      for (let r = 0, o = 0; r < L.p; o += L.p - r, r++) if (k === o) return 1;
      return 0;
    },
    bound = 1e4 * n,
    xPos = (x: number[]) => symVar(x, 0, n),
    xCap = (x: number[]) => [[bound - symVar(x, 0, n).reduce((t, r, i) => t + r[i], 0)]];
  // 1. the least bound
  const r1 = sdp(
    lmi(
      Array.from({ length: nv }, (_, i) => costOf(i)),
      [...L.blocks.map(f => (x: number[]) => f(x, 0)), xPos, xCap],
    ),
  );
  if (r1.status === 'failed' && r1.residual > 1e-6) return null;
  const best = spec.obj === 'hinf' ? r1.x[L.kx + L.ky] : trW(r1.x),
    level = 1.05 * best;
  // 2. X, Y well inside the LMIs at that level: maximize the margin s (the last variable)
  const c2 = new Array<number>(nv + 1).fill(0);
  c2[nv] = -1;
  const sOf = (x: number[]) => x[nv],
    r2 = sdp(
      lmi(c2, [
        ...L.blocks.map(f => (x: number[]) => f(x, sOf(x))),
        x => shift(xPos(x), sOf(x)),
        xCap,
        x => [[spec.obj === 'hinf' ? level - x[L.kx + L.ky] : level - trW(x)]],
      ]),
    ),
    X = symVar(r2.x, 0, n),
    K = mul(L.Yof(r2.x), inv(X)).map(r => r.map((v, j) => v / d[j]));
  return { K, bound: spec.obj === 'hinf' ? best : Math.sqrt(Math.max(0, best)), margin: r2.x[nv] };
}

/** The closed loop of a plant with the state feedback K: from w (with u, or through B_w) to z = [y; ρu], its poles,
 *  and its actual norm (H∞ or H2; Infinity when unstable) */
export function sfClosedLoop(P: SfPlant, K: Mat, spec: LmiDesignSpec) {
  const Acl = add(P.A, mul(P.B, K)),
    n = rows(Acl),
    m = P.B[0].length,
    Bw = P.Bw ?? P.B,
    T: SS = ss(Acl, Bw, [...P.C, ...scale(K, spec.rho)], zeros(rows(P.C) + m, Bw[0].length)),
    stable = isStable(T),
    poles = eig(Acl);
  return {
    T,
    poles,
    stable,
    norm: stable ? (spec.obj === 'hinf' ? hinfnorm(T).norm : h2norm(T)) : Infinity,
    // the largest real part, and the least damping of the poles (1 for a real pole)
    abscissa: Math.max(...poles.map(z => z.re)),
    damping: Math.min(...poles.map(z => (Math.hypot(z.re, z.im) ? -z.re / Math.hypot(z.re, z.im) : 1))),
    n,
  };
}

/** The plant of the settings for the state feedback (its state-space form), and those at the vertices of the box of
 *  the uncertain parameters (p = p₀(1 ± pct/100)), from the model's function sys */
export function sfPlants(
  sys: (p: Record<string, number>) => SS,
  p0: Record<string, number>,
  pct: Record<string, number>,
) {
  const keys = Object.keys(pct).filter(k => pct[k] > 0 && k in p0),
    at = (p: Record<string, number>): SfPlant => {
      const G = sys(p);
      return { A: G.A, B: G.B, C: G.C };
    },
    vertices = Array.from({ length: 1 << keys.length }, (_, mask) =>
      at({
        ...p0,
        ...Object.fromEntries(keys.map((k, i) => [k, p0[k] * (1 + ((mask & (1 << i) ? 1 : -1) * pct[k]) / 100)])),
      }),
    );
  return { nominal: at(p0), vertices, keys };
}

/** The design of the panel Design with LMIs for a state: the state feedback of its settings (on the plant, or on every
 *  vertex of the box when robust) and its closed loops at the nominal plant and at the vertices; null when the plant
 *  is not one input and one output */
export function lmiDesign(st: State, G: SS) {
  if (G.m !== 1 || G.p !== 1) return null;
  const spec = st.lmides,
    P = sfPlants(p => plantSys(st, p), st.p[st.plant] ?? {}, isModel(st.plant) ? (st.upar.pct[st.plant] ?? {}) : {}),
    design = sfDesign(spec.robust && P.vertices.length > 1 ? P.vertices : [P.nominal], spec);
  return {
    spec,
    keys: P.keys,
    design,
    nominal: design ? sfClosedLoop(P.nominal, design.K, spec) : null,
    vertices: design && P.keys.length ? P.vertices.map(v => sfClosedLoop(v, design.K, spec)) : [],
  };
}

/** The responses of y to a unit step of the disturbance w of the closed loops of a design (the nominal one first, then
 *  those at the vertices), over a time of about eight time constants of the nominal loop (0.5 to 50 s) */
export function lmiDesignSteps(nominal: ReturnType<typeof sfClosedLoop>, vertices: ReturnType<typeof sfClosedLoop>[]) {
  const tEnd = Math.min(50, Math.max(0.5, 8 / Math.max(1e-3, -nominal.abscissa)));
  return [nominal, ...vertices].map(c => {
    const s = stepResponse(c.T, tEnd, 400);
    return { t: s.t, y: s.y[0] };
  });
}

/** The H∞ output feedback of the mixed-sensitivity weights w by the Riccati equations and by LMIs: γ_opt of each,
 *  and the ‖F_l(P, K)‖∞ and order of the LMI controller made for 1.1 γ_opt; null when the plant is not one input and
 *  one output or a design fails */
export function ofbCompare(G: SS, w: Record<string, number>) {
  if (G.m !== 1 || G.p !== 1) return null;
  try {
    const P = mixsynPlant(G, weightS(w), weightU(w), weightT(w)),
      ric = hinfsyn(P),
      lm = hinfLmi(P);
    return { riccati: ric.gammaOpt, lmi: lm.gammaOpt, gamma: lm.gamma, achieved: lm.achieved, order: lm.K.n };
  } catch {
    return null;
  }
}
