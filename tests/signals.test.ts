// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The reference, the disturbance and the measurement noise: the responses to them against exact solutions, the noise,
// and the responses of a closed loop
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loopFunctions, tf } from '../src/ts/034-ss.ts';
import { pid } from '../src/ts/050-models.ts';
import { DIST_PLACES, type Signals } from '../src/ts/056-signal-kinds.ts';
import { defaultState, readState } from '../src/ts/060-state.ts';
import { stepResponse } from '../src/ts/070-response.ts';
import { forcedResponse, heldResponse, loopResponse, normalSequence, signalAt } from '../src/ts/072-signals.ts';
import { analyze } from '../src/ts/090-analysis.ts';

const lag = tf([1], [1, 1]),
  times = (tEnd: number, N: number) => Array.from({ length: N + 1 }, (_, k) => (k * tEnd) / N),
  maxErr = (a: number[], b: number[]) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));

test('the responses of 1/(s + 1) to a ramp, a sine and a delayed step are exact at the samples', () => {
  const t = times(5, 100);
  // a ramp 2t: 2(t − 1 + e^{−t})
  const ramp = forcedResponse(lag, 0, 'ramp', 2, 0, 0, 5, 100)[0];
  assert.ok(
    maxErr(
      ramp,
      t.map(x => 2 * (x - 1 + Math.exp(-x))),
    ) < 1e-12,
  );
  // sin ωt: (sin ωt − ω cos ωt + ω e^{−t})/(1 + ω²)
  const w = 3,
    sine = forcedResponse(lag, 0, 'sine', 1, w, 0, 5, 100)[0];
  assert.ok(
    maxErr(
      sine,
      t.map(x => (Math.sin(w * x) - w * Math.cos(w * x) + w * Math.exp(-x)) / (1 + w * w)),
    ) < 1e-12,
  );
  // a step from t₀ = 1 (on the grid): 0 before, 1 − e^{−(t − 1)} after
  const late = forcedResponse(lag, 0, 'step', 1, 0, 1, 5, 100)[0];
  assert.ok(
    maxErr(
      late,
      t.map(x => (x < 1 - 1e-9 ? 0 : 1 - Math.exp(-(x - 1)))),
    ) < 1e-12,
  );
  // a step from 0: the step response of 070 itself
  assert.deepEqual(forcedResponse(lag, 0, 'step', 1, 0, 0, 5, 100), stepResponse(lag, 5, 100).y);
  assert.equal(signalAt('sine', 2, Math.PI, 1.5, 1), 2);
  assert.equal(signalAt('ramp', 1, 0, 0.5, 1), 0);
});

test('the noise: the same numbers from the same seed, a normal distribution; held inputs', () => {
  const a = normalSequence(7, 20000),
    mean = a.reduce((s, x) => s + x, 0) / a.length,
    sd = Math.sqrt(a.reduce((s, x) => s + (x - mean) ** 2, 0) / a.length);
  assert.deepEqual(normalSequence(7, 5), a.slice(0, 5));
  assert.ok(Math.abs(mean) < 0.03 && Math.abs(sd - 1) < 0.03, `${mean} ${sd}`);
  // a constant input held over every step is a step
  const held = heldResponse(lag, [new Array<number>(101).fill(1)], 5, 100)[0];
  assert.ok(maxErr(held, stepResponse(lag, 5, 100).y[0]) < 1e-12);
});

test('the responses of a closed loop to the reference, the disturbance and the noise', () => {
  // G = 1/(s + 1) with a PI controller: an integrator, so a step disturbance is rejected and a ramp followed with a
  // constant error
  const G = lag,
    K = pid({ kp: 2, ki: 2, kd: 0, tau: 0.01 }),
    lf = loopFunctions(G, K),
    base: Signals = {
      ref: { kind: 'step', amp: 1, freq: 1 },
      dist: { kind: 'none', where: 'input', ch: 0, amp: 1, t0: 1, freq: 1 },
      noise: 0,
    },
    run = (s: Partial<Signals>) => loopResponse(G, lf, null, { ...base, ...s }, 20, 2000);
  const step = run({});
  assert.ok(Math.abs(step.ys[0].at(-1)! - 1) < 1e-6);
  assert.equal(step.r[10], 1);
  // a step disturbance from t₀ = 5, at the input or at the output: y back to the reference
  for (const where of Object.keys(DIST_PLACES) as (keyof typeof DIST_PLACES)[]) {
    const d = run({ dist: { ...base.dist, kind: 'step', where, amp: 0.5, t0: 5 } });
    assert.ok(maxErr(d.ys[0].slice(0, 500), step.ys[0].slice(0, 500)) < 1e-12, 'nothing before t₀');
    assert.ok(Math.abs(d.ys[0].at(-1)! - 1) < 1e-4, where);
    // (u + d at the input or G u + d at the output, with y = 1 and G(0) = 1: u = 0.5 either way)
    assert.ok(Math.abs(d.us[0].at(-1)! - 0.5) < 1e-3, where);
  }
  // a ramp: the error tends to 1/K_v = 1/(K_I · G(0)) = 0.5
  const ramp = run({ ref: { kind: 'ramp', amp: 1, freq: 1 } });
  assert.ok(Math.abs(ramp.r.at(-1)! - ramp.ys[0].at(-1)! - 0.5) < 1e-3);
  // the noise changes the response, around the response without it
  const noisy = run({ noise: 0.05 }),
    diff = noisy.ys[0].map((x, i) => x - step.ys[0][i]);
  assert.ok(Math.max(...diff.map(Math.abs)) > 1e-3 && Math.abs(diff.reduce((s, x) => s + x, 0) / diff.length) < 0.01);
});

test('the signals of the settings: read back when valid, and in the results', () => {
  const st = readState({
    ref: { kind: 'sine', amp: 2, freq: 5 },
    dist: { kind: 'step', where: 'output', ch: 1, amp: 0.3, t0: 2, freq: 1 },
    noise: 0.01,
  });
  assert.deepEqual(st.ref, { kind: 'sine', amp: 2, freq: 5 });
  assert.equal(st.dist.where, 'output');
  assert.equal(st.noise, 0.01);
  const bad = readState({ ref: { kind: 'square', freq: -1 }, dist: { ch: 9 }, noise: -1 });
  assert.deepEqual(bad.ref, defaultState().ref);
  assert.equal(bad.dist.ch, 0);
  assert.equal(bad.noise, 0);
  // a sine reference in the results: r is the sine, and the samples follow its frequency
  const r = analyze({ ...defaultState(), ctrl: 'pid', ref: { kind: 'sine', amp: 1, freq: 200 }, tEnd: 2 });
  assert.ok(r.step && Math.abs(Math.max(...r.step.r) - 1) < 1e-3 && r.step.t.length > 1200);
});
