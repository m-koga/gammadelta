// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Sampled-data systems (106-sampled.ts): the bilinear maps, the lifted plant, the lifted norm against the continuous
// one, the discrete H∞ design of the lifted plant, and the response between the samples against the discrete loop
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freq, loopFunctions, tf, type SS } from '../src/ts/034-ss.ts';
import { hinfnorm } from '../src/ts/035-norms.ts';
import { c2d, dfreq, dstep } from '../src/ts/071-discrete.ts';
import {
  dhinfnorm,
  liftPlant,
  sdDesign,
  sdNorm,
  sdPlant,
  sdStep,
  toContinuous,
  toDiscrete,
} from '../src/ts/106-sampled.ts';

const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const G2 = tf([1, 3], [1, 0.8, 4]);

test('the bilinear maps keep the frequency response and invert each other', () => {
  const h = 0.1,
    alpha = 2 / h,
    Gd = c2d(G2, h, 'zoh'),
    Gc = toContinuous(Gd, alpha),
    back = toDiscrete(Gc, alpha);
  for (const w of [0.3, 3, 20]) {
    // e^{jθ} = (α + jω)/(α − jω): θ = 2 atan(ω/α)
    const th = 2 * Math.atan(w / alpha),
      a = dfreq(Gd, th / h, h),
      b = freq(Gc, w),
      c = dfreq(back, th / h, h);
    assert.ok(near(a.re[0][0], b.re[0][0], 1e-9) && near(a.im[0][0], b.im[0][0], 1e-9));
    assert.ok(near(a.re[0][0], c.re[0][0], 1e-9) && near(a.im[0][0], c.im[0][0], 1e-9));
  }
  assert.ok(near(dhinfnorm(Gd, h), hinfnorm(Gc).norm, 1e-12));
});

test('the lifted plant of one fast sample is the zero-order-hold discretization', () => {
  const P = { sys: { ...G2, B: G2.B.map(r => [r[0], r[0]]), D: [[0, 0]], m: 2 }, nu: 1, ny: 0 },
    L = liftPlant(
      {
        sys: {
          ...P.sys,
          C: [G2.C[0], G2.C[0]],
          D: [
            [0, 0],
            [0, 0],
          ],
          p: 2,
        },
        nu: 1,
        ny: 1,
      },
      0.2,
      1,
    ),
    Z = c2d(G2, 0.2, 'zoh');
  L.sys.A.forEach((r, i) => r.forEach((x, j) => assert.ok(near(x, Z.A[i][j], 1e-12))));
  L.sys.B.forEach((r, i) => assert.ok(near(r[1], Z.B[i][0], 1e-12) && near(r[0], Z.B[i][0], 1e-12)));
});

test('the lifted norm of a stable system tends to its H∞ norm as N grows', () => {
  const G = tf([1], [1, 1]),
    // w → z = G w (no u, no y)
    lifted = (N: number) => {
      const L = liftPlant(
          {
            sys: {
              ...G,
              B: [[1, 0]],
              D: [
                [0, 0],
                [0, 0],
              ],
              C: [[1], [0]],
              m: 2,
              p: 2,
            },
            nu: 1,
            ny: 1,
          },
          0.1,
          N,
        ),
        nz = N;
      const s = L.sys;
      return dhinfnorm(
        {
          ...s,
          B: s.B.map(r => r.slice(0, N)),
          C: s.C.slice(0, nz),
          D: s.D.slice(0, nz).map(r => r.slice(0, N)),
          m: N,
          p: nz,
        } as SS,
        0.1,
      );
    };
  const n4 = lifted(4),
    n32 = lifted(32);
  assert.ok(Math.abs(n32 - 1) < Math.abs(n4 - 1) + 1e-12);
  assert.ok(Math.abs(n32 - 1) < 0.02, `${n32}`);
});

test('the discrete H∞ design of the lifted plant reaches its γ, and its norm is the norm of its loop', () => {
  const G = tf([1], [1, 1]),
    P = sdPlant(G, tf([1], [1, 0.1]), tf([0.1], [1]), tf([0.1], [1]), 5),
    h = 0.2,
    d = sdDesign(P, h, 2);
  assert.ok(Number.isFinite(d.achieved) && d.achieved <= d.gamma * 1.001, `${d.achieved} ${d.gamma}`);
  assert.ok(near(sdNorm(P, d.K, h, 2), d.achieved, 1e-9));
});

test('the response between the samples meets the discrete loop at the samples', () => {
  const G = G2,
    h = 0.1,
    Kd = c2d(tf([1, 1], [1, 0]), h, 'tustin'),
    s = sdStep(G, Kd, h, 3, 10),
    yk = dstep(loopFunctions(c2d(G, h, 'zoh'), Kd).T, s.tk.length - 1)[0];
  s.yk.forEach((y, k) => assert.ok(near(y, yk[k], 1e-9), `${k}: ${y} ${yk[k]}`));
  // the continuous output at the start of each period is the sample
  s.tk.forEach((_, k) => assert.ok(near(s.y[k * 10], s.yk[k], 1e-12)));
});
