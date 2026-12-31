// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Analysis with LMIs (100-lmi-analysis.ts): the norms by the bounded real lemma and the H2 LMI against the Hamiltonian
// bisection and the Gramian, the residualization of fast modes, quadratic stability and the parameter-dependent test
// against their known verdicts, and the scalings of the box of the uncertain parameters against the exact margin
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freq, tf } from '../src/ts/034-ss.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import {
  boxLmi,
  brlNorm,
  h2Lmi,
  largestScaling,
  lmiLoop,
  pdStab,
  quadStab,
  residualize,
} from '../src/ts/100-lmi-analysis.ts';

const near = (a: number, b: number, rel = 1e-6) =>
  assert.ok(Math.abs(a - b) <= rel * Math.max(1, Math.abs(b)), `${a} vs ${b}`);

test('the bounded real lemma and the H2 LMI give the norms of the Hamiltonian bisection and the Gramian', () => {
  for (const G of [tf([1], [1, 1]), tf([1], [1, 0.2, 1]), tf([2, 1], [1, 3, 2])]) {
    const b = brlNorm(G),
      h = h2Lmi(G)!;
    assert.ok(b.ok && h.ok);
    near(b.lmi, b.exact);
    near(h.lmi, h.exact);
  }
  // a system with D ≠ 0 has an infinite H2 norm
  assert.equal(h2Lmi(tf([1, 2], [1, 1])), null);
});

test('residualization replaces a fast real mode by its static gain and keeps the slow response', () => {
  // (s + 1)/((s + 2)(s + 10⁶)) · 10⁶ ≈ (s + 1)/(s + 2) at low frequencies
  const K = tf([1e6, 1e6], [1, 1e6 + 2, 2e6]),
    { K: Kr, removed } = residualize(K, 1e3);
  assert.equal(removed, 1);
  assert.equal(Kr.n, 1);
  for (const w of [0, 0.5, 3, 20]) {
    const a = freq(K, w),
      b = freq(Kr, w);
    near(Math.hypot(a.re[0][0], a.im[0][0]), Math.hypot(b.re[0][0], b.im[0][0]), 1e-3);
  }
});

test('quadratic stability fails for two stable matrices with no common X; a parameter-dependent X need not help there', () => {
  // each matrix is stable, and so is every convex combination, but the classical pair has no common Lyapunov matrix
  const A1 = [
      [-1, 10],
      [0, -1],
    ],
    A2 = [
      [-1, 0],
      [10, -1],
    ];
  assert.ok(quadStab([A1, A2]).t > 0);
  // the same matrix twice: quadratic stability holds, and so does the parameter-dependent test
  assert.ok(quadStab([A1, A1]).t < 0);
  assert.ok(pdStab([A1, A1]).t < 0);
});

test('the box of the mass-spring-damper with the PI controller: k_Q < 1 < k_P ≤ k_m', () => {
  const st = readState({ plant: 'msd', ctrl: 'pid', pid: { kp: 0.2, ki: 1, kd: 0, tau: 0.001 } }),
    L = lmiLoop(st, analyze(st));
  assert.ok(L.us);
  const b = boxLmi(L.us)!;
  assert.equal(b.vertices, 4);
  assert.equal(b.stableVertices, 4);
  assert.ok(b.kQ < 1 && b.quad.t > 0, `k_Q ${b.kQ}`);
  const kP = largestScaling(L.us, pdStab, b.kQ, b.hi);
  assert.ok(kP > 1 && kP <= b.exact * 1.001, `k_P ${kP}, k_m ${b.exact}`);
});
