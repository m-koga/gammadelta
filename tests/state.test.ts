// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The settings, the links and the results of the example plants
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODELS } from '../src/ts/050-models.ts';
import { defaultState } from '../src/ts/060-state.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { stepResponse } from '../src/ts/070-response.ts';
import { linkHash, readHash } from '../src/ts/080-scenario.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { tf } from '../src/ts/034-ss.ts';

test('readState keeps the valid values only', () => {
  const st = readState({
    plant: 'lag',
    p: { lag: { K: 3, T: -1 } },
    ctrl: 'pid',
    gammaFactor: 0.4,
    panels: ['step', 'x'],
  });
  assert.equal(st.plant, 'lag');
  assert.equal(st.p.lag.K, 3);
  assert.equal(st.p.lag.T, 1);
  assert.equal(st.ctrl, 'pid');
  assert.equal(st.gammaFactor, 1.1);
  assert.deepEqual(st.panels, ['step']);
  assert.deepEqual(readState('nonsense'), defaultState());
});

test('a link carries the state and the language', () => {
  const st = defaultState();
  st.plant = 'msd';
  st.w.wb = 3;
  const r = readHash('#' + linkHash(st, 'ja'));
  assert.deepEqual(r.state, st);
  assert.equal(r.lang, 'ja');
  assert.deepEqual(readHash('#s=@@@'), { state: null, lang: null });
});

test('step response of a first-order lag is exact at the samples', () => {
  const { t, y } = stepResponse(tf([2], [0.5, 1]), 2, 100);
  t.forEach((x, k) => assert.ok(Math.abs(y[0][k] - 2 * (1 - Math.exp(-x / 0.5))) < 1e-12));
});

test('every example plant: the default H∞ design stabilizes and meets its γ', () => {
  for (const plant of Object.keys(MODELS) as (keyof typeof MODELS)[]) {
    const st = defaultState();
    st.plant = plant;
    const r = analyze(st);
    assert.equal(r.error, null, plant);
    assert.ok(r.stable, plant);
    assert.ok(r.hinf && r.hinf.achieved < r.hinf.gamma * (1 + 1e-6), plant);
    // the weighted functions are each below γ
    assert.ok(Math.max(r.norms.WSS, r.norms.WTT, r.norms.WuKS) < r.hinf!.gamma * (1 + 1e-6), plant);
    // |S| + |T| ≥ 1 at every frequency (S + T = 1)
    r.w.forEach((_, i) => assert.ok(r.gain.S[i] + r.gain.T[i] >= 1 - 1e-9));
  }
});

test('the PID controller of the two-inertia system', () => {
  const st = defaultState();
  st.ctrl = 'pid';
  const r = analyze(st);
  assert.ok(r.stable);
  assert.equal(r.hinf, null);
  assert.equal(r.K.n, 1);
  // integral action: the step response ends near 1
  st.tEnd = 20;
  const r2 = analyze(st);
  assert.ok(Math.abs(r2.step!.y.at(-1)! - 1) < 1e-3);
});

test('a varied parameter keeps the nominal controller', () => {
  const st = defaultState();
  st.vary = { on: true, key: 'JL', factors: [0.5, 1, 2] };
  const r = analyze(st);
  assert.equal(r.variants.length, 3);
  // the factor 1 is the nominal loop
  assert.ok(r.variants[1].stable);
  assert.ok(Math.abs(r.variants[1].maxRe - Math.max(...r.poles.map(z => z.re))) < 1e-9);
  assert.equal(r.variants[0].value, 0.01);
  // the H∞ controller of the nominal two-inertia system (W_T above the resonance) is not robust to J_L
  assert.ok(!r.variants[0].stable && !r.variants[2].stable);
  // a PI controller of the motor speed is
  st.ctrl = 'pid';
  assert.ok(analyze(st).variants.every(v => v.stable));
  // the samples follow the fastest oscillation
  assert.ok(r.stepTimes.length - 1 >= 500 && r.variants[0].y.length === r.stepTimes.length);
});

test('readState of a varied parameter', () => {
  const st = readState({ vary: { on: true, key: 'k', factors: [0.5, -1, 'x', 3] } });
  assert.deepEqual(st.vary, { on: true, key: 'k', factors: [0.5, 3] });
});
