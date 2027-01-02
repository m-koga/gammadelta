// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The worst point of a box (081-box-search.ts, vertexSteps) ================= */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boxWorst } from '../src/ts/081-box-search.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { ustructure, vertexSteps, type UStructure } from '../src/ts/099-structured.ts';

const corners = (n: number) =>
  Array.from({ length: 1 << n }, (_, m) => Array.from({ length: n }, (_, i) => (m & (1 << i) ? 1 : -1)));

test('boxWorst: a peak inside the box is found, a largest value at a vertex is kept there', () => {
  // a smooth peak of height 2 at (0.3, −0.6); the vertices are near 0
  const bump = (d: number[]) => 2 * Math.exp(-4 * ((d[0] - 0.3) ** 2 + (d[1] + 0.6) ** 2)),
    tilt = (d: number[]) => d[0] - 2 * d[1],
    [b, t] = boxWorst(2, d => d, [bump, tilt], corners(2));
  assert.ok(
    b.value > 1.99 && !b.vertex && Math.abs(b.d[0] - 0.3) < 0.05 && Math.abs(b.d[1] + 0.6) < 0.05,
    JSON.stringify(b),
  );
  assert.deepEqual(t, { d: [1, -1], value: 3, vertex: true });
});

test('boxWorst: each point is evaluated once, within the budget, and an unstable point ends the search', () => {
  let calls = 0;
  const f = (d: number[]) => (calls++, d[0] * d[1]),
    r = boxWorst(3, f, [v => v, v => -v], corners(3), 120);
  assert.ok(calls <= 120, `${calls}`);
  assert.equal(r[0].value, 1);
  const u = boxWorst(1, d => (d[0] > 0.2 ? Infinity : d[0]), [v => v], corners(1));
  assert.equal(u[0].value, Infinity);
});

test('vertexSteps with search: the overshoot of the two-inertia system measured at the load peaks inside the box', () => {
  const st = readState({ plant: 'twoLoad', ctrl: 'pid' }),
    r = analyze(st),
    us = ustructure(st, r.K) as UStructure,
    v = vertexSteps(st, us, r.K, null, 600, true),
    atVertices = Math.max(...v.steps.map(s => ('m' in s ? s.m.overshoot : Infinity))),
    o = v.inside!.overshoot;
  assert.ok(o.value > atVertices * 1.005 && !o.vertex, `${o.value} ${atVertices}`);
  // its response is that of the plant at its parameters
  assert.ok(Math.abs(o.m.overshoot - o.value) < 1e-12 && o.y.length === 601);
  assert.deepEqual(
    Object.keys(o.d).sort(),
    Object.keys(o.params)
      .filter(k => k in o.d)
      .sort(),
  );
  // the settling time is never below that of the vertices, and no search without search
  const s = Math.max(...v.steps.map(x => ('m' in x ? x.m.settling : Infinity)));
  assert.ok(v.inside!.settling.value >= s);
  assert.equal(vertexSteps(st, us, r.K, null, 600).inside, null);
});
