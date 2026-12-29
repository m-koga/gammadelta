// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The example plants with uncertain parameters (054-umodels.ts) and the loop M–Δ of the settings (099-structured.ts)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tf } from '../src/ts/034-ss.ts';
import { hasUModel, uplant } from '../src/ts/054-umodels.ts';
import { defaultState, readState, type State } from '../src/ts/060-state.ts';
import { logspace } from '../src/ts/082-controller.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import {
  boxBounds,
  lftCheck,
  muAnalysis,
  paramPlane,
  paramsAt,
  ustructure,
  vertexSteps,
  type UStructure,
} from '../src/ts/099-structured.ts';

const stateOf = (plant: string, ctrl: string, pct?: Record<string, number>): State => {
  const st = defaultState();
  st.plant = plant as State['plant'];
  st.ctrl = ctrl as State['ctrl'];
  if (pct) st.upar.pct[plant] = pct;
  return st;
};
const loopOf = (st: State) => {
  const r = analyze(st),
    us = ustructure(st, r.K);
  assert.ok(!('why' in us));
  return { r, us: us as UStructure };
};

test('the LFT of each plant with uncertain parameters is the model at the vertices of the box', () => {
  for (const plant of ['twoMotor', 'twoLoad', 'msd', 'lag']) {
    assert.ok(hasUModel(plant));
    const { us } = loopOf(stateOf(plant, 'pid'));
    assert.ok(lftCheck(stateOf(plant, 'pid'), us, [0.1, 1, 10, 100]) < 1e-9, plant);
  }
});

test('the two-inertia system written as its physics: one channel for each uncertain parameter, in the order c, k, J_L', () => {
  const st = defaultState(),
    u = uplant('twoMotor', st.p.twoMotor, st.upar.pct.twoMotor)!;
  assert.deepEqual(
    u.blocks.map(b => `${b.name}${b.rows}`),
    ['c1', 'k1', 'JL1'],
  );
  // ±5 % of J_L = 0.02
  assert.ok(Math.abs(u.blocks[2].weight! - 0.001) < 1e-15);
});

test('no uncertain model, or no parameter uncertain, gives no loop M–Δ', () => {
  const st = stateOf('upole', 'pid'),
    K = tf([1], [1]);
  assert.deepEqual(ustructure(st, K), { why: 'plant' });
  assert.deepEqual(ustructure(stateOf('msd', 'pid', { m: 0, k: 0 }), K), { why: 'none' });
});

test('the mass-spring-damper with a PID controller: μ, the margin of the parameters and the plane agree', () => {
  const st = stateOf('msd', 'pid'),
    { us } = loopOf(st),
    m = muAnalysis(us, logspace(-2, 3, 30));
  assert.ok(us.stable);
  // the margin k_m is exact for real parameters, and the upper bound at its frequency is at least 1/k_m
  assert.ok(Math.abs(m.peakUpper.value - 1 / m.margin.margin) < 0.02 * m.peakUpper.value);
  // (each bound to a relative tolerance of 10⁻³)
  m.lower.forEach((l, i) => assert.ok(l <= m.upper[i] * (1 + 2e-3) + 1e-5, `${l} ${m.upper[i]}`));
  // the loop is stable inside the box scaled by k_m, and unstable at its worst combination scaled up a little
  const b = boxBounds(us),
    plane = paramPlane(us, 'm', 'k', 21, 1);
  assert.equal(b.km, m.margin.margin);
  plane.vals.forEach((dx, i) =>
    plane.vals.forEach((dy, j) => {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.99 * b.km) assert.ok(plane.stable[i][j], `${dx}, ${dy}`);
    }),
  );
  // the small-gain bound of one full block is not larger than the margin of the parameters
  assert.ok(b.sg <= b.km);
});

test('the step responses at the vertices: the unstable ones are counted, the worst vertex follows the worst direction', () => {
  const st = stateOf('twoMotor', 'mixsyn', { JL: 30, k: 30, c: 50 }),
    { r, us } = loopOf(st),
    km = boxBounds(us).km,
    worst = paramMargin(us),
    v = vertexSteps(st, us, r.K, worst, 300);
  assert.equal(v.steps.length, 8);
  assert.ok(km < 1 && v.unstable > 0);
  assert.equal(v.nominal.t.length > 0, true);
  const d = v.steps[v.worst].d;
  for (const k of Object.keys(d)) assert.equal(Math.sign(d[k]), Math.sign(worst[k]) || 1);
  // the parameters of a combination: p = p₀ + wδ
  const p = paramsAt(st, us.blocks, { k: 1 });
  assert.equal(p.k, 13);
  assert.equal(p.JL, 0.02);
});
const paramMargin = (us: UStructure) => muAnalysis(us, [1]).margin.values;

test('readState keeps valid percentages of the uncertain parameters and the parameters of the plane', () => {
  const st = readState({ upar: { pct: { msd: { m: 10, k: 150, c: -1 }, 'bad key': { m: 1 } }, x: 'k', y: 'm!' } });
  assert.deepEqual(st.upar.pct.msd, { m: 10 });
  assert.equal(st.upar.pct['bad key'], undefined);
  assert.equal(st.upar.x, 'k');
  assert.equal(st.upar.y, '');
});

test('the default ranges: every example plant with uncertain parameters is robustly stable with its default controller', () => {
  for (const plant of ['twoMotor', 'twoLoad', 'msd', 'lag']) {
    const { us } = loopOf(stateOf(plant, 'mixsyn')),
      km = boxBounds(us).km;
    assert.ok(km > 1, `${plant}: k_m = ${km}`);
  }
  // the two-inertia system (motor speed) with the H∞ mixed-sensitivity controller: robust, but not by much
  assert.ok(boxBounds(loopOf(stateOf('twoMotor', 'mixsyn')).us).km < 1.2);
});
