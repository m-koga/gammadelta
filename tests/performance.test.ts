// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Robust performance, Bode's sensitivity integral and the bounds from unstable zeros and poles
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freq, tf } from '../src/ts/034-ss.ts';
import { MODELS } from '../src/ts/050-models.ts';
import { evalAt, polyFromRoots, zerosSISO } from '../src/ts/089-performance.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { readState } from '../src/ts/061-read-state.ts';

const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

test('a polynomial from its roots, the zeros of a system and its value at a complex point', () => {
  assert.deepEqual(
    polyFromRoots([
      { re: 1, im: 0 },
      { re: 2, im: 0 },
    ]),
    [2, -3, 1],
  );
  const c = polyFromRoots([
    { re: -1, im: 2 },
    { re: -1, im: -2 },
  ]);
  [5, 2, 1].forEach((x, i) => assert.ok(near(c[i], x, 1e-12)));
  const G = MODELS.nmp.sys({ K: 1, z: 3, T: 0.5 }),
    z = zerosSISO(G);
  assert.equal(z.length, 1);
  assert.ok(near(z[0].re, 3, 1e-9));
  // two zeros of a second-order numerator
  const z2 = zerosSISO(tf([1, 0, 4], [1, 3, 3, 1]))
    .map(v => Math.abs(v.im))
    .sort();
  z2.forEach(x => assert.ok(near(x, 2, 1e-8)));
  const H = tf([1, 2], [1, 3, 5]),
    a = evalAt(H, { re: 0, im: 1.7 }),
    F = freq(H, 1.7);
  assert.ok(near(a.re, F.re[0][0], 1e-12) && near(a.im, F.im[0][0], 1e-12));
  const b = evalAt(H, { re: 2, im: 0 });
  assert.ok(near(b.re, 4 / 15, 1e-12) && Math.abs(b.im) < 1e-12);
});

test('Bode’s sensitivity integral: −(π/2) lim sL(s) for a stable L, π p for an unstable pole p', () => {
  const lag = analyze(readState({ plant: 'lag', ctrl: 'pid', pid: { kp: 2, ki: 1, kd: 0, tau: 0.001 } })).perf!;
  assert.ok(near(lag.integral.value, -Math.PI, 1e-7), String(lag.integral.value));
  assert.ok(near(lag.integral.formula!, -Math.PI, 1e-12));
  const up = analyze(readState({ plant: 'upole', ctrl: 'pid', pid: { kp: 3, ki: 1, kd: 0, tau: 0.001 } }));
  assert.ok(up.stable);
  assert.ok(near(up.perf!.integral.value, Math.PI, 1e-7), String(up.perf!.integral.value));
  assert.equal(up.perf!.rhpPoles.length, 1);
  assert.ok(up.perf!.boundT !== null && up.perf!.rs >= up.perf!.boundT - 1e-9);
});

test('the sensitivity integral follows a sharp resonance, an integrator and a slow decay of ln|S|', () => {
  // the start-up settings (H∞ mixed sensitivity), a PID controller on the two-inertia system (resonance, integrator)
  // and H∞ loop shaping: the integral is (π/2)·0 or −(π/2) lim sL(s) to 10⁻⁷
  for (const s of [{}, { ctrl: 'pid' }, { ctrl: 'hinfls' }, { plant: 'msd', ctrl: 'pid' }]) {
    const it = analyze(readState(s)).perf!.integral;
    assert.ok(near(it.value, it.formula!, 1e-7), `${JSON.stringify(s)}: ${it.value} vs ${it.formula}`);
  }
});

test('an unstable zero bounds ‖W_S S‖∞ from below by |W_S(z)|; the robust performance lies between', () => {
  for (const wb of [0.5, 2, 5]) {
    const p = analyze(readState({ plant: 'nmp', w: { wb } })).perf!;
    assert.ok(p.boundS !== null && p.np >= p.boundS - 1e-6, `ω_B = ${wb}`);
    assert.ok(p.rp >= Math.max(p.np, p.rs) - 1e-6 && p.rp <= p.np + p.rs + 1e-6);
  }
  // the weight of T is W_I of the set when the set is on
  const st = readState({ plant: 'lag', ctrl: 'pid', unc: { on: true, wI: { r0: 0.3, rinf: 0.3, tau: 1 } } }),
    r = analyze(st);
  assert.ok(near(r.perf!.rs, r.robust!.peak, 1e-9));
});
