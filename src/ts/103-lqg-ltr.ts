// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= LQG and loop transfer recovery =================
   The second textbook, chapter 10. The LQG controller of a plant with general weights (the LQR of Q and R, the Kalman
   filter of the process noise B_w w of intensity W and the measurement noise of intensity V), as for Doyle's example
   whose margins vanish; the margins of a loop (the interval of gains, the phase margin, the least |1 + L|); and the
   loop transfer recovery at the input of the plant (Doyle and Stein): the filter designed with the process noise
   W + q² entering with u, so that the loop K(s)G(s), broken at the input, tends to the loop K(sI − A)⁻¹B of the LQR
   as q grows when the plant is minimum phase. The LQR is that of J = E[yᵀy + ρ²uᵀu] (102-h2-kalman.ts). For the panel:
   the loops of the plant of the settings, and the margin k_m of a controller with the uncertain parameters. */
import { eig, inv, type Mat, mul, sub, transpose } from './030-matrix.ts';
import { care } from './033-riccati.ts';
import { freq, series, ss, type SS } from './034-ss.ts';
import { margins } from './085-margins.ts';
import { plantSys } from './051-entered-plant.ts';
import type { State } from './060-state.ts';
import { logspace } from './082-controller.ts';
import { muAnalysis, ustructure } from './099-structured.ts';
import { h2Control, lqrGain } from './102-h2-kalman.ts';

/** The LQG controller of (A, B, C) for the LQR weights Q, R and the noises B_w w (intensity W) and v (intensity V):
 *  the gains K and L, the controller K(s) = K(sI − A + BK + LC)⁻¹L (u = −K(s)y) and the closed-loop poles; null when
 *  a Riccati equation has no stabilizing solution */
export function lqgGeneral(sys: { A: Mat; B: Mat; C: Mat }, o: { Q: Mat; R: Mat; Bw: Mat; W: Mat; V: Mat }) {
  const { A, B, C } = sys,
    X = care(A, B, o.Q, o.R),
    P = care(transpose(A), transpose(C), mul(mul(o.Bw, o.W), transpose(o.Bw)), o.V);
  if (!X || !P) return null;
  // K = R⁻¹BᵀX and L = PCᵀV⁻¹
  const K = mul(inv(o.R), mul(transpose(B), X)),
    L = mul(mul(P, transpose(C)), inv(o.V)),
    Ak = sub(sub(A, mul(B, K)), mul(L, C)),
    ctrl = ss(
      Ak,
      L,
      K,
      K.map(() => new Array<number>(C.length).fill(0)),
    );
  return { X, P, K, L, ctrl, regPoles: eig(sub(A, mul(B, K))), filtPoles: eig(sub(A, mul(L, C))) };
}
/** The margins of a single loop L (negative feedback, stable closed loop): the interval (low, high) of the gains k
 *  that keep kL stable from the crossings of the negative real axis (0 and ∞ when there are none on that side), the
 *  phase margin in degrees and the least |1 + L| */
export function loopMargins(L: SS, lo = -3, hi = 6, n = 4000) {
  const m = margins(L, lo, hi, n),
    ws = Array.from({ length: n }, (_, i) => 10 ** (lo + ((hi - lo) * i) / (n - 1))),
    val = (w: number) => {
      const F = freq(L, w);
      return { re: F.re[0][0], im: F.im[0][0] };
    },
    vs = ws.map(val),
    crit: number[] = [];
  for (let i = 1; i < n; i++) {
    const a = vs[i - 1],
      b = vs[i];
    if (a.im * b.im > 0 || (a.re >= 0 && b.re >= 0)) continue;
    // the crossing by linear interpolation of Im between the two points, refined by bisection
    let w0 = ws[i - 1],
      w1 = ws[i],
      f0 = a.im;
    for (let k = 0; k < 50; k++) {
      const wm = Math.sqrt(w0 * w1),
        fm = val(wm).im;
      if (f0 * fm <= 0) w1 = wm;
      else {
        w0 = wm;
        f0 = fm;
      }
    }
    const x = val(Math.sqrt(w0 * w1)).re;
    if (x < 0) crit.push(1 / -x);
  }
  const below = crit.filter(k => k < 1),
    above = crit.filter(k => k > 1);
  return {
    low: below.length ? Math.max(...below) : 0,
    high: above.length ? Math.min(...above) : Infinity,
    pm: m.pm,
    vm: m.vm,
  };
}
/** The settings of the panel LQG and loop transfer recovery: the intensities W and V, the weight ρ of u, and the
 *  recovery parameters q (the filter of the process noise W + q²) */
interface LtrSpec {
  W: number;
  V: number;
  rho: number;
  q: number[];
}

/** The loops of the panel for a single-loop plant G (D = 0): the LQR loop K(sI − A)⁻¹B and, for each q, the LQG
 *  controller and its loop K(s)G(s) broken at the input, with their margins; null when the plant is not one input and
 *  one output or a design fails */
export function ltrLoops(G: SS, spec: LtrSpec) {
  if (G.m !== 1 || G.p !== 1) return null;
  const reg = lqrGain(G, spec.rho);
  if (!reg) return null;
  const lqrLoop = ss(G.A, G.B, reg.K, [[0]]),
    lqg = spec.q.map(q => {
      const h = h2Control(G, spec.W + q * q, spec.V, spec.rho);
      if (!h) return { q, ctrl: null, L: null, m: null, filtPoles: [] };
      const L = series(G, h.ctrl);
      return { q, ctrl: h.ctrl, L, m: loopMargins(L), filtPoles: h.kal.poles };
    });
  return { K: reg.K, lqr: { L: lqrLoop, m: loopMargins(lqrLoop) }, lqg };
}

/** The frequency responses of the loops of the panel (LQR, then the LQG loop of each q; null for a loop that could
 *  not be made) on 600 frequencies from 0.1 to 10⁴ rad/s: their real and imaginary parts and their gains */
export function ltrCurves(d: NonNullable<ReturnType<typeof ltrLoops>>) {
  const w = logspace(-1, 4, 600),
    curve = (L: SS | null) => {
      if (!L) return null;
      const F = w.map(x => freq(L, x));
      return {
        re: F.map(f => f.re[0][0]),
        im: F.map(f => f.im[0][0]),
        mag: F.map(f => Math.hypot(f.re[0][0], f.im[0][0])),
      };
    };
  return { w, lqr: curve(d.lqr.L), lqg: d.lqg.map(l => curve(l.L)) };
}

/** The loops of the panel for the plant of the settings (null as ltrLoops, or when a computation fails) */
export function settingsLoops(st: State) {
  try {
    return ltrLoops(plantSys(st), st.lqg);
  } catch {
    return null;
  }
}

/** The margin k_m of the uncertain parameters of the settings with the controller K (null: none, or an unstable loop) */
export function paramMarginOf(st: State, K: SS | null): number | null {
  if (!K) return null;
  const us = ustructure(st, K);
  return 'M' in us && us.stable ? muAnalysis(us, logspace(-1, 4, 30)).margin.margin : null;
}
