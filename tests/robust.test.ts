// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Robust stability by the small-gain theorem, the set checked plant by plant, and interval polynomials
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freq, gain, tf } from '../src/ts/034-ss.ts';
import { weightIGain, pade2, weightISS } from '../src/ts/087-uncertainty.ts';
import { robustStability } from '../src/ts/088-robust.ts';
import { logspace } from '../src/ts/082-controller.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { intervalPolynomial, roots } from '../src/ts/039-kharitonov.ts';

const w = logspace(-2, 3, 300),
  near = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

test('the weight W_I as a state-space system has the gain of the formula', () => {
  const wi = { r0: 0.05, rinf: 3, tau: 0.4 },
    W = weightISS(wi);
  for (const x of [0.01, 0.3, 2.5, 40, 1e3]) {
    const F = freq(W, x);
    assert.ok(near(Math.hypot(F.re[0][0], F.im[0][0]), weightIGain(wi, x), 1e-12));
  }
});

test('a constant weight r and T = k/(s + 1 + k): ‖W_I T‖∞ = r k/(1 + k), robust exactly when it is below 1', () => {
  const G = tf([1], [1, 1]),
    k = 4,
    K = gain([[k]]);
  for (const r of [1, 1.2, 1.3]) {
    const rb = robustStability(G, K, { r0: r, rinf: r, tau: 1 }, w, () => G, [], 2, 0);
    assert.ok(near(rb.peak, (r * k) / (1 + k), 1e-6), `r = ${r}: ${rb.peak}`);
    assert.equal(rb.robust, (r * k) / (1 + k) < 1);
    assert.ok(near(rb.margin, 1 / rb.peak, 1e-12));
  }
});

test('a gain within a factor 1 ± r: the set check agrees with the small-gain condition for a first-order loop', () => {
  // G_p = (1 + δ)/(s + 1) with K = k: stable for every δ > −1, so every plant of the set is stable
  const G = tf([1], [1, 1]),
    rb = robustStability(
      G,
      gain([[4]]),
      { r0: 0.5, rinf: 0.5, tau: 1 },
      w,
      f => tf([f.K], [1, 1]),
      [{ key: 'K', lo: 0.5, hi: 1.5 }],
      5,
      0,
    );
  assert.equal(rb.setCount, 5);
  assert.equal(rb.setStable, 5);
  assert.ok(rb.robust);
});

test('a dead time with a high gain: the set check (Padé) finds unstable plants, and the small-gain condition fails', () => {
  // L = 10/(s + 1) with a dead time up to 0.5 s: the phase crossover of 10 e^{−θs}/(s + 1) is below |L| = 1
  const G = tf([1], [1, 1]),
    rb = robustStability(G, gain([[10]]), { r0: 0.01, rinf: 2.1, tau: 1.1 }, w, () => G, [], 5, 0.5);
  assert.ok(rb.setStable < rb.setCount);
  assert.equal(rb.robust, false);
  assert.ok(rb.discs.some(d => d.hit));
});

test('the Padé approximation of order 2: unit gain, and nearly the phase −ωθ at low frequencies', () => {
  const P = pade2(0.2);
  for (const x of [0.1, 1, 3]) {
    const F = freq(P, x);
    assert.ok(near(Math.hypot(F.re[0][0], F.im[0][0]), 1, 1e-12));
    assert.ok(Math.abs(Math.atan2(F.im[0][0], F.re[0][0]) + x * 0.2) < 1e-3, `ω = ${x}`);
  }
});

test('roots of a polynomial from its companion matrix', () => {
  const z = roots([6, 11, 6, 1])
    .map(v => v.re)
    .sort((a, b) => a - b);
  [-3, -2, -1].forEach((x, i) => assert.ok(near(z[i], x, 1e-9)));
});

test('an interval polynomial: stable exactly when Kharitonov’s polynomials are, and the zero exclusion principle', () => {
  // a₂a₁ > a₃a₀ decides a cubic: min a₂a₁ = 6 > max a₀a₃ = 2
  const ok = intervalPolynomial([1, 3, 2, 1], [2, 5, 4, 1], 3);
  assert.ok(ok.robust && !ok.zeroIn);
  assert.equal(ok.sets.length, 31);
  // a₀ up to 1.5 > a₂a₁ = 1: the polynomial with a₀ = 1.5 is unstable, and a value set holds the origin near ω = 1
  const bad = intervalPolynomial([0.5, 1, 1, 1], [1.5, 1, 1, 1], 3);
  assert.equal(bad.robust, false);
  assert.ok(bad.zeroIn);
  assert.throws(() => intervalPolynomial([1, 2], [0.5, 3], 1));
});

test('the results: robust stability of the set of the state and the interval polynomial of the settings', () => {
  const st = readState({ ctrl: 'pid', pid: { kp: 0.2, ki: 1, kd: 0, tau: 0.001 }, unc: { on: true } }),
    r = analyze(st);
  assert.ok(r.robust && 'polys' in r.interval);
  assert.equal(r.robust.setCount, 5);
  // the small-gain condition is sufficient: when it holds, every plant of the set is stable
  if (r.robust.robust) assert.equal(r.robust.setStable, r.robust.setCount);
  const bad = analyze(readState({ kh: { lo: [1, 2], hi: [0.5, 3], wmax: 1 } }));
  assert.ok('error' in bad.interval);
});
