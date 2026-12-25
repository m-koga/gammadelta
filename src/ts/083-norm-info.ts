// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Norms and singular values of a system =================
   normInfo computes what the panel Norms and singular values shows of a system: its singular values on a grid of
   frequencies, its H∞ and H2 norms, the relative gain array and the singular value decomposition at one frequency
   (the singular vectors made unique), and the gain in a direction of its two inputs. */
import { eye } from './030-matrix.ts';
import { cmat, csolve } from './031-complex.ts';
import { csvd, type CVec } from './032-svd.ts';
import { freq, type SS } from './034-ss.ts';
import { h2norm, hinfnorm, isStable } from './035-norms.ts';
import type { NormSys } from './059-kinds.ts';

export interface NormInfo {
  /** the system (G, L, S, T or KS), its numbers of inputs and outputs */
  sys: NormSys;
  m: number;
  p: number;
  /** every singular value on the frequencies w (sv[i][k]: the i-th largest at w[k]) */
  sv: number[][];
  /** the H∞ norm and its frequency (Infinity when the system is unstable), the H2 norm */
  hinf: number;
  hinfFreq: number;
  h2: number;
  /** the relative gain array Λ = G(jw0) ∘ (G(jw0)⁻¹)ᵀ of a square system with two or more inputs (null otherwise) */
  rga: { re: number[][]; im: number[][] } | null;
  /** the singular value decomposition at the frequency w0: G(jw0) V[i] = s[i] U[i] */
  w0: number;
  svd: { s: number[]; U: CVec[]; V: CVec[] };
  /** for two inputs: the gain |G(jw0) v| in the direction v = [cos θ; sin θ] */
  dirGain: number | null;
}

/** The norms and singular values of a system on the frequencies w, its SVD at w0 and its gain in the direction θ
 *  (degrees) of its two inputs */
export function normInfo(H: SS, sys: NormSys, w: number[], w0: number, theta: number): NormInfo {
  const k = Math.min(H.m, H.p),
    svs = w.map(x => csvd(freq(H, x)).s),
    stable = isStable(H),
    hn = stable ? hinfnorm(H) : { norm: Infinity, freq: NaN },
    F0 = freq(H, w0),
    d = csvd(F0);
  let dirGain: number | null = null;
  if (H.m === 2) {
    const c = Math.cos((theta * Math.PI) / 180),
      s = Math.sin((theta * Math.PI) / 180);
    dirGain = Math.sqrt(
      F0.re.reduce((acc, r, i) => acc + (r[0] * c + r[1] * s) ** 2 + (F0.im[i][0] * c + F0.im[i][1] * s) ** 2, 0),
    );
  }
  // a pair of singular vectors is unique up to a common factor e^{jφ}: the one whose largest input component is real
  // and positive
  const rot = (v: CVec, c: number, sn: number): CVec => ({
    re: v.re.map((x, i) => x * c + v.im[i] * sn),
    im: v.im.map((y, i) => y * c - v.re[i] * sn),
  });
  d.V.forEach((v, i) => {
    let j = 0;
    v.re.forEach((x, l) => (Math.hypot(x, v.im[l]) > Math.hypot(v.re[j], v.im[j]) + 1e-12 ? (j = l) : 0));
    const phi = Math.atan2(v.im[j], v.re[j]),
      c = Math.cos(phi),
      sn = Math.sin(phi);
    d.V[i] = rot(v, c, sn);
    d.U[i] = rot(d.U[i], c, sn);
  });
  let rga: NormInfo['rga'] = null;
  if (H.m === H.p && H.m >= 2) {
    try {
      const X = csolve(F0, cmat(eye(H.m)));
      // Λ_ij = G_ij (G⁻¹)_ji
      rga = {
        re: F0.re.map((r, i) => r.map((g, j) => g * X.re[j][i] - F0.im[i][j] * X.im[j][i])),
        im: F0.re.map((r, i) => r.map((g, j) => g * X.im[j][i] + F0.im[i][j] * X.re[j][i])),
      };
    } catch (e) {
      rga = null;
    }
  }
  return {
    rga,
    sys,
    m: H.m,
    p: H.p,
    sv: Array.from({ length: k }, (_, i) => svs.map(v => v[i])),
    hinf: hn.norm,
    hinfFreq: hn.freq,
    h2: stable ? h2norm(H) : Infinity,
    w0,
    svd: { s: d.s, U: d.U, V: d.V },
    dirGain,
  };
}
