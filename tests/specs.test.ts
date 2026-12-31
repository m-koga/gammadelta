// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Design specifications: the measures of a step response and the verdicts, over the set of plants too
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gain, tf } from '../src/ts/034-ss.ts';
import { checkSpecs, loopMeasures, stepMeasures, worstOf } from '../src/ts/086-specs.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { readState } from '../src/ts/061-read-state.ts';

test('the measures of known responses: a first-order lag and a second-order system with ζ = 0.5', () => {
  const t = Array.from({ length: 20001 }, (_, i) => i * 0.001),
    y = t.map(x => 1 - Math.exp(-x));
  const m = stepMeasures(
    t,
    y,
    t.map(() => 1),
  );
  assert.equal(m.overshoot, 0);
  // y reaches the band 2 % of its final value (1 − e^{−20}) at t = ln 50
  assert.ok(Math.abs(m.settling - Math.log(50)) < 2e-3, String(m.settling));
  // the loop of 1/(s(s + 1)) with K = 1: T = 1/(s² + s + 1), ζ = 0.5, overshoot exp(−πζ/√(1 − ζ²)) = 16.3 %
  const lm = loopMeasures(tf([1], [1, 1, 0]), gain([[1]]), 30, 6000);
  assert.ok(Math.abs(lm.overshoot - 100 * Math.exp((-Math.PI * 0.5) / Math.sqrt(0.75))) < 0.05, String(lm.overshoot));
  assert.equal(lm.umax, 1);
  // an unstable loop
  assert.equal(loopMeasures(tf([1], [1, -1]), gain([[0.5]]), 5, 500).overshoot, Infinity);
});

test('a stable loop whose output does not rise (K = 0) counts as stable but has not settled', () => {
  const m = loopMeasures(tf([1], [1, 1]), gain([[0]]), 5, 500);
  assert.deepEqual([m.overshoot, m.settling, m.umax], [Infinity, Infinity, 0]);
  const w = worstOf([
    m,
    loopMeasures(tf([1], [1, 1]), gain([[1]]), 5, 500),
    loopMeasures(tf([1], [1, -1]), gain([[0.5]]), 5, 500),
  ]);
  assert.deepEqual([w.stable, w.count], [2, 3]);
});

test('the verdicts: limits of 0 are not asked for; the worst of the set decides', () => {
  const nominal = { overshoot: 10, settling: 1, umax: 0.3 },
    set = { overshoot: 25, settling: 1.1, umax: 0.3, stable: 5, count: 5 },
    sp = { os: 20, ts: 0, umax: 0.4, np: true, rs: false, rp: false, set: true },
    c = checkSpecs(sp, nominal, set, { np: 0.5, rs: 2, rp: 2 });
  assert.deepEqual(
    c.rows.map(r => [r.key, r.ok]),
    [
      ['os', false],
      ['umax', true],
      ['setStable', true],
      ['np', true],
    ],
  );
  assert.equal(c.all, false);
  assert.equal(checkSpecs({ ...sp, set: false }, nominal, set, null).all, true);
});

test('the design task of chapter 8: a PI controller of the two-inertia system meets every specification', () => {
  const unc = { on: true, ranges: [{ key: 'JL', lo: 0.5, hi: 2 }], n: 5 },
    spec = { os: 20, ts: 1.2, umax: 0.4, np: true, set: true },
    ok = analyze(readState({ tEnd: 2, unc, spec, ctrl: 'pid', pid: { kp: 0.3, ki: 1, kd: 0, tau: 0.001 } }));
  assert.ok(ok.specs.all, JSON.stringify(ok.specs.rows));
  const first = analyze(readState({ tEnd: 2, unc, spec, ctrl: 'pid', pid: { kp: 0.2, ki: 1, kd: 0, tau: 0.001 } }));
  assert.equal(first.specs.all, false);
});
