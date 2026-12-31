// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The example plants with uncertain parameters (054-umodels.ts) and the loop M–Δ of the settings (099-structured.ts)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freq, lft, series, stack, tf } from '../src/ts/034-ss.ts';
import { hinfnorm } from '../src/ts/035-norms.ts';
import { dkSteps } from '../src/ts/049-dk.ts';
import { weightS, weightU } from '../src/ts/050-models.ts';
import { hasUModel, uplant } from '../src/ts/054-umodels.ts';
import { defaultState, type State } from '../src/ts/060-state.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { logspace } from '../src/ts/082-controller.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import {
  boxBounds,
  lftCheck,
  muAnalysis,
  paramPlane,
  paramsAt,
  rpAnalysis,
  rpPlant,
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

test('the plant of robust performance: its block of Δ is the loop M–Δ, its block of performance [W_S S; W_u KS]', () => {
  const st = stateOf('msd', 'pid'),
    { r, us } = loopOf(st),
    WS = weightS(st.w),
    rp = rpPlant(us, WS, st.w.wu),
    M = lft(rp.P, r.K),
    q = us.blocks.length;
  assert.deepEqual(
    rp.blocks.map(b => `${b.name}:${b.kind}`),
    ['m:real', 'k:real', 'perf:full'],
  );
  for (const om of [0.3, 2, 20]) {
    const a = freq(M, om),
      b = freq(us.M, om);
    for (let i = 0; i < q; i++)
      for (let j = 0; j < q; j++)
        assert.ok(Math.abs(a.re[i][j] - b.re[i][j]) + Math.abs(a.im[i][j] - b.im[i][j]) < 1e-9);
  }
  const perf = hinfnorm(stack(series(r.S, WS), series(r.KS, weightU(st.w)))).norm,
    a = rpAnalysis(us, WS, st.w.wu, r.K, logspace(-2, 3, 25));
  assert.ok(Math.abs(a.nominal - perf) < 1e-6 * perf, `${a.nominal} vs ${perf}`);
  // μ of robust performance is at least that of each part: nominal performance and robust stability
  const rs = muAnalysis(us, logspace(-2, 3, 25));
  assert.ok(a.peak.value >= a.nominal * (1 - 2e-3) && a.peak.value >= rs.peakUpper.value * (1 - 2e-3));
});

test('D–K iteration on the lag with uncertain gain and time constant: one step at a time, the peak of μ falls', () => {
  const st = stateOf('lag', 'pid'),
    { us } = loopOf(st),
    rp = rpPlant(us, weightS(st.w), st.w.wu),
    gen = dkSteps(rp.P, rp.blocks, { w: logspace(-2, 3, 20), order: 1, maxIter: 2 }),
    a = gen.next(),
    b = gen.next();
  assert.ok(!a.done && !b.done && a.value.iteration === 1 && b.value.iteration === 2);
  assert.ok(b.value.muPeak < 0.5 * a.value.muPeak, `${b.value.muPeak} vs ${a.value.muPeak}`);
  assert.ok(gen.next().done);
});

test('D–K iteration on the mass-spring-damper: the scalings held within a range, the peak of μ falls below 1', () => {
  const st = stateOf('msd', 'mixsyn'),
    { r, us } = loopOf(st),
    rp = rpPlant(us, weightS(st.w), st.w.wu),
    steps = [
      ...dkSteps(rp.P, rp.blocks, {
        w: logspace(Math.log10(r.w[0]), Math.log10(r.w[r.w.length - 1]), 30),
        order: 1,
        maxIter: 3,
      }),
    ];
  assert.equal(steps.length, 3);
  for (let i = 1; i < steps.length; i++) assert.ok(steps[i].muPeak < steps[i - 1].muPeak);
  assert.ok(steps[2].muPeak < 1, `${steps[2].muPeak}`);
});

test('the dynamics left out at the input W_I Δ_I: a full block after the real parameters, which leaves k_m as it was', () => {
  const st = stateOf('twoMotor', 'mixsyn'),
    without = loopOf(st);
  st.upar.unmod = true;
  const { us } = loopOf(st);
  assert.deepEqual(
    us.blocks.map(b => `${b.name}:${b.kind}`),
    ['c:real', 'k:real', 'JL:real', 'WI:full'],
  );
  assert.equal(us.M.n, without.us.M.n + 1);
  assert.ok(lftCheck(st, us, [1, 10]) < 1e-9);
  assert.ok(Math.abs(boxBounds(us).km - boxBounds(without.us).km) < 1e-6);
  // μ grows with the full block: its upper bound is at least that of the parameters alone
  const w = logspace(-1, 3, 20),
    a = muAnalysis(us, w),
    b = muAnalysis(without.us, w);
  assert.ok(a.peakUpper.value >= b.peakUpper.value * (1 - 2e-3));
  // with the full block only (no parameter uncertain), the loop M–Δ is that of ‖W_I T‖∞
  st.upar.pct.twoMotor = {};
  const only = loopOf(st).us;
  assert.equal(only.blocks.length, 1);
  assert.ok(
    Math.abs(muAnalysis(only, w).sigmaPeak - analyze({ ...st, unc: { ...st.unc, on: true } }).robust!.peak) < 1e-4,
  );
});
