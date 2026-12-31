// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The generalized plant of the settings, in state space =================
   The generalized plant P the panel of its state-space model shows, the same one as the block diagram in its mode
   Generalized plant (094-block-diagram.ts): for H∞ loop shaping the plant of the robust stabilization of the
   normalized coprime factors of G_s = G W₁ (inputs w₂ at the output of G_s, w₁ at its input, u_s; outputs z₁ = y_s,
   z₂ = u_s and the measurement e = −y_s; 037-loopshaping.ts); for the other controllers the plant of mixed
   sensitivity (inputs w = r and u; outputs z₁ = W_S e, z₂ = W_u u, z₃ = W_T G u and y = e) with, for a single loop
   with a set of plants, the channel of its uncertainty (input w_Δ added to the output of G, output z_Δ = W_I G u).
   Each block of states, inputs and outputs is named, so that the page can label the rows and columns. The weights of
   the settings themselves (weightsOf) are what the panel Transfer functions of the weights shows. */
import { eye, mul, zeros, type Mat } from './030-matrix.ts';
import type { Plant, SS } from './034-ss.ts';
import { ncfPlant } from './037-loopshaping.ts';
import { shapeCompensator, weightS, weightT, weightU } from './050-models.ts';
import { ctrlDef } from './059-kinds.ts';
import type { State } from './060-state.ts';
import { diag } from './082-controller.ts';
import type { Result } from './090-analysis.ts';
import { weightISS } from './087-uncertainty.ts';

/** A named block of states, inputs or outputs and its size */
export interface Part {
  name: string;
  size: number;
}
/** A generalized plant with its blocks named */
interface GenPlant {
  P: Plant;
  states: Part[];
  inputs: Part[];
  outputs: Part[];
  /** for H∞ loop shaping (else mixed sensitivity) */
  ncf: boolean;
}

/** The plant of mixed sensitivity with the weights W_S on e, W_u on u, W_T on the output of G (with w_Δ added) and,
 *  when WI is given, the channel of the uncertainty: w_Δ added to the output of G and z_Δ = W_I G u. States
 *  [x_G; x_S; x_u; x_T; x_I], inputs [w_Δ; w; u], outputs [z_Δ; z₁; z₂; z₃; y = e] */
export function mixedPlant(G: SS, WS: SS, Wu: SS, WT: SS, WI: SS | null): Plant {
  const p = G.p,
    m = G.m,
    nd = WI ? p : 0,
    ws = [WS, Wu, WT, ...(WI ? [WI] : [])],
    sizes = [G.n, ...ws.map(W => W.n)],
    n = sizes.reduce((s, x) => s + x, 0),
    off = sizes.map((_, i) => sizes.slice(0, i).reduce((s, x) => s + x, 0)),
    ni = nd + p + m,
    put = (M: Mat, r0: number, c0: number, src: Mat, k = 1) =>
      src.forEach((row, i) => row.forEach((x, j) => (M[r0 + i][c0 + j] += k * x))),
    A = zeros(n, n),
    B = zeros(n, ni);
  // a signal as rows over the states and over the inputs
  type Sig = { C: Mat; D: Mat };
  const sig = (rows: number): Sig => ({ C: zeros(rows, n), D: zeros(rows, ni) });
  // the output of G, y_G = C_G x_G + D_G u; v = y_G + w_Δ; e = w − v
  const yG = sig(p);
  put(yG.C, 0, off[0], G.C);
  put(yG.D, 0, nd + p, G.D);
  const v = sig(p);
  put(v.C, 0, 0, yG.C);
  put(v.D, 0, 0, yG.D);
  if (nd) put(v.D, 0, 0, eye(p));
  const e = sig(p);
  put(e.C, 0, 0, v.C, -1);
  put(e.D, 0, 0, v.D, -1);
  put(e.D, 0, nd, eye(p));
  const u = sig(m);
  put(u.D, 0, nd + p, eye(m));
  put(A, off[0], off[0], G.A);
  put(B, off[0], nd + p, G.B);
  // a weight W on the signal s: its states, and its output as rows
  const weight = (W: SS, k: number, s: Sig): Sig => {
    if (W.n) {
      put(A, off[k], off[k], W.A);
      put(A, off[k], 0, mul(W.B, s.C));
      put(B, off[k], 0, mul(W.B, s.D));
    }
    const z = sig(W.p);
    if (W.n) put(z.C, 0, off[k], W.C);
    put(z.C, 0, 0, mul(W.D, s.C));
    put(z.D, 0, 0, mul(W.D, s.D));
    return z;
  };
  const zS = weight(WS, 1, e),
    zu = weight(Wu, 2, u),
    zT = weight(WT, 3, v),
    zI = WI ? weight(WI, 4, yG) : null,
    outs = [...(zI ? [zI] : []), zS, zu, zT, e];
  return {
    sys: {
      A,
      B,
      C: outs.flatMap(o => o.C),
      D: outs.flatMap(o => o.D),
      n,
      m: ni,
      p: outs.reduce((s, o) => s + o.C.length, 0),
    },
    nu: m,
    ny: p,
  };
}

/** The weights of the settings (each of one channel): W_S, W_T and W_u, W_I of the set of plants (a single loop with a
 *  set), W₁ of the controllers that shape the loop; by their names W_S, W_T, W_u, W_I, W_1 */
export function weightsOf(st: State, G: SS): { name: string; sys: SS }[] {
  const set = st.unc.on && G.m === 1 && G.p === 1;
  return [
    { name: 'W_S', sys: weightS(st.w) },
    { name: 'W_T', sys: weightT(st.w) },
    { name: 'W_u', sys: weightU(st.w) },
    ...(set ? [{ name: 'W_I', sys: weightISS(st.unc.wI) }] : []),
    ...(ctrlDef(st.ctrl).w1 ? [{ name: 'W_1', sys: shapeCompensator(st.shape) }] : []),
  ];
}

/** The generalized plant of the settings st with its results r (null without one: no H∞ loop shaping design) */
export function genPlantOf(st: State, r: Result): GenPlant | null {
  const G = r.G,
    p = G.p,
    m = G.m;
  if (st.ctrl === 'hinfls') {
    const Gs = r.hls?.Gs;
    if (!Gs) return null;
    return {
      P: ncfPlant(Gs),
      ncf: true,
      states: [{ name: 'x_s (G_s = G W₁)', size: Gs.n }],
      inputs: [
        { name: 'w₂', size: p },
        { name: 'w₁', size: m },
        { name: 'u_s', size: m },
      ],
      outputs: [
        { name: 'z₁ = y_s', size: p },
        { name: 'z₂ = u_s', size: m },
        { name: 'e = −y_s', size: p },
      ],
    };
  }
  const unc = st.unc.on && p === 1 && m === 1,
    WS = diag(weightS(st.w), p),
    Wu = diag(weightU(st.w), m),
    WT = diag(weightT(st.w), p),
    WI = unc ? weightISS(st.unc.wI) : null,
    part = (name: string, size: number) => ({ name, size });
  return {
    P: mixedPlant(G, WS, Wu, WT, WI),
    ncf: false,
    states: [
      part('x_G', G.n),
      part('x_S (W_S)', WS.n),
      part('x_u (W_u)', Wu.n),
      part('x_T (W_T)', WT.n),
      ...(WI ? [part('x_I (W_I)', WI.n)] : []),
    ].filter(s => s.size > 0),
    inputs: [...(WI ? [part('w_Δ', p)] : []), part('w = r', p), part('u', m)],
    outputs: [
      ...(WI ? [part('z_Δ', p)] : []),
      part('z₁ = W_S e', p),
      part('z₂ = W_u u', m),
      part('z₃ = W_T G u', p),
      part('y = e', p),
    ],
  };
}
