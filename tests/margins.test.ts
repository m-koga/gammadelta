// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The stability margins against loops whose margins are known in closed form
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tf } from '../src/ts/034-ss.ts';
import { margins, unwrappedPhase } from '../src/ts/085-margins.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { defaultState } from '../src/ts/060-state.ts';

test('L = 4/(s + 1)^3: gain margin 2 at sqrt(3), phase margin and vector margin', () => {
  const m = margins(tf([4], [1, 3, 3, 1]));
  assert.ok(Math.abs(m.gm - 2) < 1e-9 && Math.abs(m.wpc - Math.sqrt(3)) < 1e-9);
  assert.ok(Math.abs(m.gmDb - 20 * Math.log10(2)) < 1e-8);
  // |L| = 1 at w^2 = 4^(2/3) - 1, phase -3 atan(w)
  const wg = Math.sqrt(4 ** (2 / 3) - 1);
  assert.ok(Math.abs(m.wgc - wg) < 1e-9);
  assert.ok(Math.abs(m.pm - (180 - (3 * Math.atan(wg) * 180) / Math.PI)) < 1e-7);
  // the vector margin is the smallest |1 + L| over a fine grid
  let best = Infinity;
  for (let k = 0; k <= 200000; k++) {
    const w = 10 ** (-2 + (4 * k) / 200000),
      re = 1 - 3 * w * w,
      im = 3 * w - w ** 3,
      d2 = re * re + im * im,
      L = { re: (4 * re) / d2, im: (-4 * im) / d2 };
    best = Math.min(best, Math.hypot(1 + L.re, L.im));
  }
  assert.ok(Math.abs(m.vm - best) < 1e-8, `${m.vm} vs ${best}`);
});

test('a pole at zero sets the upper or lower gain limit even outside the positive frequency grid', () => {
  for (const [L, k] of [
    [tf([-1], [1, 2]), 2],
    [tf([2], [1, -1]), 0.5],
  ] as const) {
    const m = margins(L);
    assert.equal(m.wpc, 0);
    assert.equal(m.gm, k);
    assert.equal(m.gmDb, 20 * Math.log10(k));
  }
});

test('L = 1/s: phase margin 90 at 1, no gain margin', () => {
  const m = margins(tf([1], [1, 0]));
  assert.equal(m.gm, Infinity);
  assert.ok(Math.abs(m.pm - 90) < 1e-9 && Math.abs(m.wgc - 1) < 1e-9);
});

test('the unwrapped phase of 1/(s + 1)^4 is -4 atan(w), down to nearly -360', () => {
  const w = Array.from({ length: 200 }, (_, i) => 10 ** (-2 + (5 * i) / 199)),
    p = unwrappedPhase(tf([1], [1, 4, 6, 4, 1]), w);
  p.forEach((x, i) => assert.ok(Math.abs(x + (4 * Math.atan(w[i]) * 180) / Math.PI) < 1e-9));
  assert.ok(p.every((x, i) => i === 0 || x <= p[i - 1] + 1e-9));
});

test('the results carry the margins: vector margin = 1/||S||inf', () => {
  const st = defaultState();
  st.ctrl = 'pid';
  st.pid = { kp: 0.2, ki: 1, kd: 0, tau: 0.001 };
  const r = analyze(st);
  assert.ok(Math.abs(r.margins!.vm - 1 / r.norms.S) < 1e-6);
  // the motor speed with a PI controller: the phase never reaches -180 degrees
  assert.equal(r.margins!.gm, Infinity);
  assert.equal(r.nyquist.re.length, 2000);
});
