// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// H∞ synthesis, mixed sensitivity, loop shaping and Kharitonov's theorem, checked by what they must guarantee
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freq, lft, ss, tf, series, loopFunctions, scaled } from '../src/ts/034-ss.ts';
import { hinfnorm, isStable } from '../src/ts/035-norms.ts';
import { hinfLevel, hinfsyn, mixsynPlant } from '../src/ts/036-hinf.ts';
import { ncfController, ncfMargin, ncfPlant } from '../src/ts/037-loopshaping.ts';
import { isHurwitz, kharitonovTest, valueSet } from '../src/ts/039-kharitonov.ts';

// the two-inertia system (motor speed), as in tests/reference/make.py
const twoInertia = (JM = 0.01, JL = 0.02, k = 10, c = 0.002, dM = 0.02, dL = 0.02) =>
  ss(
    [
      [-(c + dM) / JM, c / JM, -k / JM],
      [c / JL, -(c + dL) / JL, k / JL],
      [1, -1, 0],
    ],
    [[1 / JM], [0], [0]],
    [[1, 0, 0]],
    [[0]],
  );

test('mixed sensitivity (W_u needed for D12 of full rank): the controller stabilizes and meets its γ, and γ_opt is the least', () => {
  const G = tf([1], [1, 2, 1]),
    WS = tf([0.5], [1, 0.01]),
    WT = tf([1, 1], [0.1, 1]),
    P = mixsynPlant(G, WS, tf([0.1], [1]), WT),
    r = hinfsyn(P);
  assert.ok(isStable(lft(P, r.K)));
  assert.ok(r.achieved < r.gamma * (1 + 1e-6), `${r.achieved} < ${r.gamma}`);
  // the least γ: a little below fails, a little above passes
  assert.ok(!hinfLevel(P, r.gammaOpt * 0.99).ok);
  assert.ok(hinfLevel(P, r.gammaOpt * 1.01).ok);
  // the closed loop of the plant: the weighted S and T are below γ
  const { S, T } = loopFunctions(G, r.K);
  for (const w of [0.01, 0.3, 1, 3, 30]) {
    const s = freq(series(S, WS), w),
      t = freq(series(T, WT), w);
    assert.ok(Math.hypot(s.re[0][0], s.im[0][0]) < r.gamma && Math.hypot(t.re[0][0], t.im[0][0]) < r.gamma);
  }
});

test('mixed sensitivity of the two-inertia system with W_u', () => {
  const G = twoInertia(),
    WS = tf([20], [1, 0.1]),
    Wu = tf([0.01], [1]),
    WT = tf([1, 20], [0.02, 200]),
    P = mixsynPlant(G, WS, Wu, WT),
    r = hinfsyn(P, { factor: 1.05 });
  assert.ok(isStable(lft(P, r.K)));
  assert.ok(r.achieved < r.gamma * (1 + 1e-6));
  assert.ok(!hinfLevel(P, r.gammaOpt * 0.99).ok);
});

test('H∞ synthesis with D22 ≠ 0 (a biproper plant)', () => {
  const G = tf([1, 2], [1, 1]),
    P = mixsynPlant(G, tf([1], [1, 0.01]), tf([0.1], [1]), tf([1, 1], [0.1, 1])),
    r = hinfsyn(P);
  assert.ok(P.sys.D[P.sys.p - 1][P.sys.m - 1] !== 0);
  assert.ok(isStable(lft(P, r.K)));
  assert.ok(r.achieved < r.gamma * (1 + 1e-6));
});

test('H∞ synthesis rejects D11 ≠ 0', () => {
  const G = tf([1], [1, 1]),
    P = mixsynPlant(G, tf([1, 2], [1, 0.01]), tf([0.1], [1]), null);
  assert.throws(() => hinfsyn(P), /D11/);
  // no W_u and a strictly proper G: D12 = 0
  assert.throws(() => hinfsyn(mixsynPlant(G, tf([1], [1, 0.01]), null, tf([1], [1]))), /D12/);
});

test('H∞ loop shaping: γ_min, and the controller achieves its γ', () => {
  for (const Gs of [scaled(tf([1], [1, 1]), 2), tf([10], [1, 0.5, 4]), series(twoInertia(), tf([1, 2], [1, 0.01]))]) {
    const mg = ncfMargin(Gs);
    assert.ok(mg && mg.gammaMin > 1);
    const { K, gamma } = ncfController(Gs),
      CL = lft(ncfPlant(Gs), K);
    assert.ok(isStable(CL), 'closed loop stable');
    const g = hinfnorm(CL).norm;
    assert.ok(g >= mg.gammaMin * (1 - 1e-6) && g <= gamma * (1 + 1e-6), `γ_min ${mg.gammaMin} ≤ ${g} ≤ ${gamma}`);
  }
  // first-order plant 1/(s+1)·k: γ_min = √(1 + ρ(XZ)) in closed form, here k = 2
  const k = 2;
  const mg = ncfMargin(scaled(tf([1], [1, 1]), k))!;
  // X solves −2X − X²·1 + k² = 0 for B = 1, C = k: X = −1 + √(1 + k²); Z solves −2Z − k²Z² + 1 = 0
  const X = -1 + Math.sqrt(1 + k * k),
    Z = (-1 + Math.sqrt(1 + k * k)) / (k * k);
  assert.ok(Math.abs(mg.gammaMin - Math.sqrt(1 + X * Z)) < 1e-10);
});

test('Kharitonov: interval polynomials', () => {
  assert.ok(isHurwitz([6, 11, 6, 1]));
  assert.ok(!isHurwitz([2, 5, 0.2, 1]));
  assert.ok(!isHurwitz([1, 0, 1]));
  assert.ok(isHurwitz([2, 3, 1]));
  assert.ok(!isHurwitz([-2, 3, 1]));
  // s³ + a₂s² + a₁s + a₀ is stable when a₂a₁ > a₀
  const ok = kharitonovTest([5, 10, 4, 1], [7, 12, 5, 1]);
  assert.ok(ok.robust);
  const bad = kharitonovTest([5, 1, 4, 1], [30, 12, 5, 1]);
  assert.ok(!bad.robust);
  const vs = valueSet([5, 10, 4, 1], [7, 12, 5, 1], 1);
  // p(j) = a₀ − a₂ + j(a₁ − a₃)
  assert.deepEqual(vs, { re: [0, 3], im: [9, 11] });
});

test('the record of the bisection and the test of a level below γ_opt (the results of the page)', async () => {
  const { analyze } = await import('../src/ts/090-analysis.ts');
  const { readState } = await import('../src/ts/061-read-state.ts');
  const r = analyze(readState({}));
  assert.ok(r.hinf && r.hinf.levels.length === r.hinf.steps && r.hinf.at.ok);
  // every level that passes is above every level that fails
  const okMin = Math.min(...r.hinf.levels.filter(l => l.ok).map(l => l.gamma)),
    badMax = Math.max(...r.hinf.levels.filter(l => !l.ok).map(l => l.gamma));
  assert.ok(okMin > badMax && Math.abs(okMin - r.hinf.gammaOpt) < 1e-12);
  assert.ok(r.hinf.at.rho < r.hinf.at.g2 && r.hinf.at.xmin >= -1e-9);
  // the weight W_T makes ‖W_T T‖∞ ≥ |W_T(0)| = 1/M_T = 0.5 with an integrating loop: γ_opt is just above 0.5
  assert.ok(r.hinf.gammaOpt > 0.5 && r.hinf.gammaOpt < 0.52);
  const low = analyze(readState({ gammaFactor: 0.9 }));
  assert.ok(low.error && /γ_opt/.test(low.error) && low.hinf && !low.hinf.at.ok);
});
