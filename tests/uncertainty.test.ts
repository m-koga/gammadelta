// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Models of uncertainty: the set of plants, its errors and the weight that covers it
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tf } from '../src/ts/034-ss.ts';
import { fitWeightI, setPoints, uncertainty, weightIGain } from '../src/ts/087-uncertainty.ts';
import { logspace } from '../src/ts/082-controller.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { readState } from '../src/ts/061-read-state.ts';

const w = logspace(-2, 2, 300),
  lag = (K: number, T = 1) => tf([K], [T, 1]);

test('the points of a set: a grid of factors for each range, times the dead times', () => {
  assert.equal(setPoints([{ key: 'a', lo: 0.5, hi: 2 }], 5, 0).length, 5);
  assert.equal(
    setPoints(
      [
        { key: 'a', lo: 0.5, hi: 2 },
        { key: 'b', lo: 1, hi: 3 },
      ],
      3,
      0.1,
    ).length,
    27,
  );
  const p = setPoints([{ key: 'a', lo: 0.5, hi: 2 }], 3, 0).map(x => x.factors.a);
  assert.deepEqual(
    p.map(x => +x.toFixed(12)),
    [0.5, 1, 2],
  );
});

test('a gain within ±20 %: the relative error is 0.2 at every frequency, the additive one 0.2 |G|', () => {
  const ranges = [{ key: 'K', lo: 0.8, hi: 1.2 }],
    wi = { r0: 0.25, rinf: 2, tau: 0.01 },
    u = uncertainty(lag(1), f => lag(f.K), ranges, 5, 0, 'mult', wi, w);
  u.envelope.forEach(e => assert.ok(Math.abs(e - 0.2) < 1e-12));
  assert.ok(u.covers);
  const a = uncertainty(lag(1), f => lag(f.K), ranges, 5, 0, 'add', wi, w);
  a.envelope.forEach((e, i) => assert.ok(Math.abs(e - 0.2 * a.nominal[i]) < 1e-12));
});

test('a dead time up to theta: the relative error is 2 sin(w theta / 2) up to w theta = pi', () => {
  const th = 0.5,
    u = uncertainty(lag(1), () => lag(1), [], 9, th, 'mult', { r0: 1, rinf: 2, tau: 1 }, w);
  w.forEach((x, i) => {
    if (x * th <= Math.PI) assert.ok(Math.abs(u.envelope[i] - 2 * Math.sin((x * th) / 2)) < 1e-9);
  });
  assert.equal(u.count, 9);
});

test('the fitted weight covers the envelope and is tight somewhere', () => {
  const u = uncertainty(
      lag(1),
      f => lag(f.K, f.T),
      [{ key: 'K', lo: 0.8, hi: 1.2 }],
      5,
      0.2,
      'mult',
      { r0: 1, rinf: 2, tau: 1 },
      w,
    ),
    wi = fitWeightI(u.envelope, w),
    ratios = u.envelope.map((e, i) => e / weightIGain(wi, w[i]));
  assert.ok(Math.max(...ratios) <= 1 + 1e-9);
  assert.ok(Math.max(...ratios) > 0.99);
});

test('the results carry the set of the plant of the state', () => {
  const r = analyze(readState({ unc: { on: true, ranges: [{ key: 'JL', lo: 0.5, hi: 2 }], n: 3 } }));
  assert.equal(r.unc!.count, 3);
  assert.equal(analyze(readState({ plant: 'distill', unc: { on: true } })).unc, null);
});
