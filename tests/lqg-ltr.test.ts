// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// LQG and loop transfer recovery (103-lqg-ltr.ts): the margins of a known loop, Doyle's example against its closed
// form (gains 2 + √(4 + q)) and its vanishing margins, the guaranteed margins of the LQR, and the recovery of the LQR
// loop as q grows
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { series, ss, tf } from '../src/ts/034-ss.ts';
import { plantSys } from '../src/ts/051-entered-plant.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { lqgGeneral, loopMargins, ltrLoops } from '../src/ts/103-lqg-ltr.ts';

test('the margins of L = 2/(s + 1)³: gains up to 4, the phase margin and the least |1 + L|', () => {
  const m = loopMargins(tf([2], [1, 3, 3, 1]));
  assert.equal(m.low, 0);
  assert.ok(Math.abs(m.high - 4) < 1e-6, `high ${m.high}`);
  assert.ok(m.pm > 0 && m.pm < 90 && m.vm > 0 && m.vm < 1);
});

test("Doyle's example: the gains of its closed form, and margins that vanish as the weights grow", () => {
  const A = [
      [1, 1],
      [0, 1],
    ],
    B = [[0], [1]],
    C = [[1, 0]],
    G = ss(A, B, C, [[0]]);
  let prevPm = Infinity;
  for (const q of [0, 100, 10000]) {
    const d = lqgGeneral(
        { A, B, C },
        {
          Q: [
            [q, q],
            [q, q],
          ],
          R: [[1]],
          Bw: [[1], [1]],
          W: [[q]],
          V: [[1]],
        },
      )!,
      f = 2 + Math.sqrt(4 + q);
    assert.ok(Math.abs(d.K[0][0] - f) < 1e-8 && Math.abs(d.K[0][1] - f) < 1e-8, `K ${d.K}`);
    assert.ok(Math.abs(d.L[0][0] - f) < 1e-8 && Math.abs(d.L[1][0] - f) < 1e-8, `L ${d.L}`);
    const lqr = loopMargins(ss(A, B, d.K, [[0]])),
      lqg = loopMargins(series(G, d.ctrl));
    assert.ok(lqr.low <= 0.5 + 1e-9 && lqr.high === Infinity && lqr.pm >= 60 - 1e-6 && lqr.vm >= 1 - 1e-6);
    assert.ok(lqg.pm < prevPm && lqg.low > 0.9);
    prevPm = lqg.pm;
  }
  assert.ok(prevPm < 0.1);
});

test('loop transfer recovery: the least |1 + L| of the LQG loop of the two-inertia system (load speed) grows with q', () => {
  const r = ltrLoops(plantSys(readState({ plant: 'twoLoad' })), { W: 0.01, V: 0.01, rho: 0.1, q: [0, 1e4, 1e6] })!;
  assert.ok(Math.abs(r.lqr.m.vm - 1) < 1e-6 && r.lqr.m.pm >= 60);
  const vm = r.lqg.map(l => l.m!.vm);
  assert.ok(vm[0] < vm[1] && vm[1] < vm[2] && vm[2] > 0.95, `${vm}`);
  assert.equal(ltrLoops(plantSys(readState({ plant: 'distill' })), { W: 1, V: 1, rho: 1, q: [0] }), null);
});
