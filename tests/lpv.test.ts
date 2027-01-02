// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Gain scheduling and LPV (104-lpv.ts): the polytope of the load inertia (exact, B and C fixed), the bounds of the
// LPV gain against the rate of variation (from the frozen limit to the quadratic design), the frozen norms within the
// bounds, and a bounded simulation while the parameter varies
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readState } from '../src/ts/061-read-state.ts';
import { lpvDesign, lpvPanel, lpvPolytope, lpvRun, pdlfDesign, rateOf } from '../src/ts/104-lpv.ts';

const st = readState({ plant: 'twoMotor' }),
  spec = { key: 'JL', r: 80, rho: 1, w: 1, period: 1 };

test('the polytope of the load inertia is exact, with B and C fixed; the motor inertia changes B', () => {
  const poly = lpvPolytope(st, spec)!;
  assert.ok(poly.same);
  assert.ok(Math.abs(poly.lOf(poly.lo) - 1) < 1e-12 && Math.abs(poly.lOf(poly.hi) + 1) < 1e-12);
  assert.ok(Math.abs(poly.lOf(poly.p0) - (2 * (1 / poly.p0 - 1 / poly.hi)) / (1 / poly.lo - 1 / poly.hi) + 1) < 1e-12);
  assert.equal(lpvPolytope(st, { ...spec, key: 'JM' })!.same, false);
  assert.equal(lpvPolytope(readState({ plant: 'twoMotor' }), { ...spec, key: 'none' }), null);
  assert.ok(Math.abs(rateOf(poly, spec) - rateOf(poly, { ...spec, period: 2 }) * 2) < 1e-6 * rateOf(poly, spec));
});

test('the bound of the LPV gain grows with the rate, from the frozen limit to that of the fixed gain', () => {
  const d = lpvDesign(st, spec)!,
    poly = d.poly,
    b = [0, 10, 100, 1e4].map(nu => pdlfDesign(poly, spec.rho, nu)!.bound);
  for (let i = 1; i < b.length; i++) assert.ok(b[i] >= b[i - 1] * (1 - 1e-4), `${b}`);
  assert.ok(Math.abs(b[3] / d.fixed!.bound - 1) < 0.02, `${b[3]} vs ${d.fixed!.bound}`);
  assert.ok(d.frozen!.bound < d.lpv!.bound && d.lpv!.bound < d.fixed!.bound);
  for (const g of d.grid) {
    assert.ok(g.fixed <= 1.06 * d.fixed!.bound, `fixed ${g.fixed}`);
    assert.ok(g.lpv <= 1.06 * d.lpv!.bound, `lpv ${g.lpv}`);
  }
  assert.ok(d.residual < 1e-12);
});

test('the responses to a step of the disturbance stay bounded while the load inertia varies', () => {
  const d = lpvDesign(st, spec)!,
    run = lpvRun(d.poly, spec, [() => d.fixed!.K, d.lpv!.gainAt], 2);
  assert.equal(run.t.length, run.ys[0].length);
  for (const y of run.ys) assert.ok(y.every(Number.isFinite) && Math.max(...y.map(Math.abs)) < 1);
  assert.ok(Math.min(...run.theta) >= d.poly.lo - 1e-12 && Math.max(...run.theta) <= d.poly.hi + 1e-12);
});

test('lpvPanel: the design, the simulation over two periods and the gains at the ends, as data', () => {
  const d = lpvDesign(st, spec)!,
    p = lpvPanel(st, spec)!;
  assert.deepEqual(structuredClone(p), p);
  assert.equal(p.lpv!.bound, d.lpv!.bound);
  assert.equal(p.frozen!.bound, d.frozen!.bound);
  assert.deepEqual(p.ends, [d.lpv!.gainAt(d.poly.lOf(d.poly.lo)), d.lpv!.gainAt(d.poly.lOf(d.poly.hi))]);
  assert.deepEqual(p.run, lpvRun(d.poly, spec, [() => d.fixed!.K, d.lpv!.gainAt], 2 * spec.period));
  assert.equal(p.poly.lo, d.poly.lo);
});
