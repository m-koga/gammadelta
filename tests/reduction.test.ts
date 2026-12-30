// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Model and controller reduction (105-reduction.ts): the stable part, the optimal Hankel norm approximation, the
// normalized coprime factors, the reduction of a controller by the four methods and the stability margin b(G, K)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freq, parallel, scaled, tf, type SS } from '../src/ts/034-ss.ts';
import { hinfnorm, isStable } from '../src/ts/035-norms.ts';
import { balred, hankelSV } from '../src/ts/038-balred.ts';
import {
  hankelApprox,
  hankelNorm,
  leftCoprime,
  reduceController,
  reductionError,
  stabilityMargin,
  stableSplit,
} from '../src/ts/105-reduction.ts';

const at = (G: SS, w: number) => {
  const f = freq(G, w);
  return [f.re[0][0], f.im[0][0]];
};
const conv = (...ps: number[][]) =>
  ps.reduce((a, b) => {
    const r = new Array<number>(a.length + b.length - 1).fill(0);
    a.forEach((x, i) => b.forEach((y, j) => (r[i + j] += x * y)));
    return r;
  });
// a stable system of order 5 with Hankel singular values far apart
const G5 = tf([1, 3, 10, 4, 2], conv([1, 0.5], [1, 2], [1, 5], [1, 1, 4]));

test('the stable part and the unstable part add up to the system', () => {
  const G = parallel(tf([1], [1, -1]), tf([2, 1], [1, 4, 3])),
    s = stableSplit(G);
  assert.equal(s.s.n, 2);
  assert.equal(s.u.n, 1);
  assert.ok(isStable(s.s));
  for (const w of [0.1, 1, 7]) {
    const a = at(G, w),
      b = at(parallel(s.s, s.u), w);
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9);
  }
  // an integrator is unstable
  assert.equal(stableSplit(tf([1, 1], [1, 2, 0])).u.n, 1);
});

test('the optimal Hankel norm approximation: ‖G − G_r‖_H = σ_{r+1} and ‖G − G_r‖∞ ≤ Σ_{i>r} σᵢ', () => {
  const hsv = hankelSV(G5);
  for (let r = 0; r < 5; r++) {
    const h = hankelApprox(G5, r),
      E = parallel(G5, scaled(h.sys, -1));
    assert.equal(h.sys.n, r);
    assert.ok(isStable(h.sys));
    if (r > 0) assert.ok(Math.abs(hankelNorm(E) - hsv[r]) < 1e-6 * hsv[0], `r = ${r}`);
    const tail = hsv.slice(r).reduce((s, x) => s + x, 0);
    assert.ok(Math.abs(h.bound - tail) < 1e-9);
    assert.ok(hinfnorm(E).norm <= tail * (1 + 1e-3), `r = ${r}: ${hinfnorm(E).norm} > ${tail}`);
    // half the bound of balanced truncation, and a Hankel error not above that of balanced truncation
    const b = balred(G5, r);
    assert.ok(Math.abs(b.bound - 2 * tail) < 1e-9);
    if (r > 0) assert.ok(hankelNorm(E) <= hankelNorm(parallel(G5, scaled(b.sys, -1))) + 1e-9);
  }
});

test('the normalized left coprime factors: |Ñ|² + |M̃|² = 1 and G = M̃⁻¹Ñ, also for an unstable G', () => {
  for (const G of [tf([1, 2], [1, -1, 3]), tf([2], [1, 0]), G5]) {
    const F = leftCoprime(G);
    assert.ok(F && isStable(F));
    for (const w of [1e-3, 0.3, 2, 20]) {
      const f = freq(F!, w),
        n = [f.re[0][0], f.im[0][0]],
        m = [f.re[0][1], f.im[0][1]],
        g = at(G, w),
        // M̃ G = Ñ
        mg = [m[0] * g[0] - m[1] * g[1], m[0] * g[1] + m[1] * g[0]];
      assert.ok(Math.abs(n[0] ** 2 + n[1] ** 2 + m[0] ** 2 + m[1] ** 2 - 1) < 1e-8);
      if (Number.isFinite(g[0])) assert.ok(Math.hypot(mg[0] - n[0], mg[1] - n[1]) < 1e-8);
    }
  }
});

test('the stability margin of G = 1/s with K = 1 is 1/√2', () => {
  assert.ok(Math.abs(stabilityMargin(tf([1], [1, 0]), tf([1], [1])) - Math.SQRT1_2) < 1e-6);
  // an unstable loop has none
  assert.equal(stabilityMargin(tf([1], [1, -1]), tf([0.5], [1])), 0);
});

test('a controller with an integrator reduced by the four methods: orders, the kept integrator and the bounds', () => {
  // the plant 1/((s + 1)(0.1 s + 1)) and a PI controller with a filter of order 3
  const G = tf([1], [0.1, 1.1, 1]),
    K = tf(conv([2, 1], [1, 2.2], [1, 9]), conv([1, 0], [1, 2], [1, 10], [0.05, 1]));
  for (const m of ['balanced', 'hankel', 'coprime', 'weighted'] as const) {
    for (let r = 1; r < K.n; r++) {
      const red = reduceController(G, K, m, r);
      assert.ok(red, `${m} ${r}`);
      assert.equal(red.K.n, r, `${m} ${r}`);
      assert.equal(red.kept, m === 'coprime' ? 0 : 1);
      const e = reductionError(G, K, red, m);
      if (m === 'balanced' || m === 'hankel') assert.ok(e.eK <= red.bound * (1 + 1e-3) + 1e-9, `${m} ${r}`);
      if (m === 'coprime' && e.eF < e.b) assert.ok(e.stable, `${m} ${r}`);
      if (m !== 'coprime' && e.eSG < 1) assert.ok(e.stable, `${m} ${r}`);
    }
  }
});
