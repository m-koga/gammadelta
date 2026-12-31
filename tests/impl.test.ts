// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The reduction of a controller by balanced truncation and its digital implementation (discretization, the sampled
// loop and its margins)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tf } from '../src/ts/034-ss.ts';
import { balred, hankelSV } from '../src/ts/038-balred.ts';
import { c2d, dfreq, dmargins, dstep, spectralRadius } from '../src/ts/071-discrete.ts';
import { margins } from '../src/ts/085-margins.ts';
import { series } from '../src/ts/034-ss.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { readState } from '../src/ts/061-read-state.ts';

const near = (a: number, b: number, rel = 1e-9) => Math.abs(a - b) <= rel * Math.max(1, Math.abs(b));

test('the discretization of 1/(s + 1): zero-order hold and Tustin', () => {
  const G = tf([1], [1, 1]),
    T = 0.1,
    z = c2d(G, T, 'zoh'),
    b = c2d(G, T, 'tustin');
  assert.ok(near(z.A[0][0], Math.exp(-T)));
  // the step response of the ZOH model is exact at the samples
  const y = dstep(z, 10)[0];
  assert.ok(near(y[10], 1 - Math.exp(-1)));
  // Tustin: the pole (1 − T/2)/(1 + T/2) and the steady-state gain 1
  assert.ok(near(b.A[0][0], (1 - T / 2) / (1 + T / 2)));
  const F = dfreq(b, 0, T);
  assert.ok(near(F.re[0][0], 1, 1e-12));
  assert.ok(spectralRadius(b) < 1);
});

test('a fine sampling keeps the margins of the continuous loop; a coarse one loses phase', () => {
  const G = tf([1], [1, 1, 0]),
    K = tf([2, 1], [0.01, 1]),
    L = series(K, G),
    m = margins(L),
    fine = dmargins(series(c2d(K, 0.001, 'tustin'), c2d(G, 0.001, 'zoh')), 0.001),
    coarse = dmargins(series(c2d(K, 0.1, 'tustin'), c2d(G, 0.1, 'zoh')), 0.1);
  assert.ok(Math.abs(fine.pm - m.pm) < 0.5, `${fine.pm} ${m.pm}`);
  assert.ok(coarse.pm < m.pm - 3);
});

test('balanced truncation: the bound 2 Σ σᵢ holds and the Hankel singular values agree', () => {
  const G = tf([1, 3, 2], [1, 6, 11, 6, 0.5]),
    hsv = hankelSV(G),
    b = balred(G, 2);
  hsv.forEach((s, i) => assert.ok(near(s, b.hsv[i], 1e-8)));
  assert.ok(near(b.bound, 2 * (hsv[2] + hsv[3]), 1e-8));
});

test('the reduction of the H∞ loop-shaping controller of the two-inertia system and the sampled loop', () => {
  const base = { ctrl: 'hinfls', shape: { k: 0.3, wi: 1 }, tEnd: 2 },
    full = analyze(readState(base)),
    r2 = analyze(readState({ ...base, red: { order: 2 } }));
  assert.ok(full.red && r2.red);
  assert.equal(full.red.part, 'Kinf');
  assert.equal(r2.red.order, 2);
  // the actual error within the bound, and below the error that keeps the loop stable for sure
  assert.ok(r2.red.err <= r2.red.bound * (1 + 1e-6));
  assert.ok(r2.red.err < r2.red.allowed && r2.stable);
  // sampling: 0.01 s keeps the loop stable with less phase margin, 0.1 s destabilizes it
  const s1 = analyze(readState({ ...base, disc: { Ts: 0.01, method: 'tustin' } })),
    s2 = analyze(readState({ ...base, disc: { Ts: 0.1, method: 'tustin' } }));
  assert.ok(s1.disc && s1.disc.stable && s1.disc.margins && full.margins);
  assert.ok(s1.disc.margins.pm < full.margins.pm);
  assert.ok(s2.disc && !s2.disc.stable);
  // the sampled step settles at 1
  assert.ok(Math.abs(s1.disc.y.at(-1)! - 1) < 0.02);
});

test('the sampled loop of a set of plants: the plants whose sampled loop is stable', () => {
  const unc = { on: true, mode: 'mult', ranges: [{ key: 'K', lo: 0.8, hi: 1.2 }], n: 3, delay: 0 },
    pi = { kp: 1, ki: 1, kd: 0, tau: 0.001 },
    fine = analyze(readState({ plant: 'lag', ctrl: 'pid', pid: pi, unc, disc: { Ts: 0.01, method: 'tustin' } })).disc!,
    coarse = analyze(
      readState({ plant: 'lag', ctrl: 'pid', pid: { ...pi, kp: 5 }, unc, disc: { Ts: 0.6, method: 'zoh' } }),
    ).disc!;
  assert.equal(fine.setCount, 3);
  assert.equal(fine.setStable, 3);
  assert.ok(coarse.setStable! < 3);
});
