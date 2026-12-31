// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The reference, the disturbance and the measurement noise: the responses to them against exact solutions, the noise,
// and the responses of a closed loop
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loopFunctions, tf } from '../src/ts/034-ss.ts';
import { pid } from '../src/ts/050-models.ts';
import { DIST_PLACES, type Signals } from '../src/ts/056-signal-kinds.ts';
import { defaultState } from '../src/ts/060-state.ts';
import { readState } from '../src/ts/061-read-state.ts';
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
      sat: 0,
    },
    run = (s: Partial<Signals>) => loopResponse(G, K, lf, null, { ...base, ...s }, 20, 2000);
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

test('the saturation of the input: |u| limited, the linear response when the limit is not reached, every input', () => {
  const G = tf([1], [1, 1]),
    K = pid({ kp: 5, ki: 5, kd: 0, tau: 0.01 }),
    lf = loopFunctions(G, K),
    sig: Signals = {
      ref: { kind: 'step', amp: 1, freq: 1 },
      dist: { kind: 'none', where: 'input', ch: 0, amp: 1, t0: 1, freq: 1 },
      noise: 0,
      sat: 0,
    },
    lin = loopResponse(G, K, lf, null, sig, 10, 4000),
    // a limit far above the input: the step-by-step simulation is close to the exact response
    wide = loopResponse(G, K, lf, null, { ...sig, sat: 1e3 }, 10, 4000),
    // a limit of 1.5 (the input starts at 5): limited, slower, and still at the reference in the end
    tight = loopResponse(G, K, lf, null, { ...sig, sat: 1.5 }, 10, 4000);
  assert.ok(maxErr(wide.ys[0], lin.ys[0]) < 0.01);
  assert.ok(Math.max(...tight.us[0].map(Math.abs)) <= 1.5 + 1e-12);
  assert.equal(tight.us[0][0], 1.5);
  assert.ok(tight.ys[0][400] < lin.ys[0][400]);
  assert.ok(Math.abs(tight.ys[0].at(-1)! - 1) < 0.02);
  // a disturbance at the input and noise go through the same simulation
  const d = loopResponse(
    G,
    K,
    lf,
    null,
    { ...sig, sat: 1.5, dist: { ...sig.dist, kind: 'step', amp: 0.5, t0: 5 }, noise: 0.01 },
    10,
    4000,
  );
  assert.ok(d.ys[0].every(Number.isFinite) && Math.max(...d.us[0].map(Math.abs)) <= 1.5 + 1e-12);
  // a 2 × 2 plant: every input limited
  const st = {
      ...defaultState(),
      plant: 'distill' as const,
      ctrl: 'pid' as const,
      tEnd: 50,
      sat: { on: true, max: 0.3 },
    },
    r = analyze(st);
  assert.equal(r.step!.us.length, 2);
  assert.ok(r.step!.us.flat().every(u => Math.abs(u) <= 0.3 + 1e-12));
  assert.deepEqual(readState({ sat: { on: true, max: 2 } }).sat, { on: true, max: 2 });
  assert.deepEqual(readState({ sat: { on: 'yes', max: -1 } }).sat, defaultState().sat);
});

test('the initial state of a physical model: the free response of the loop is added to the response to the signals', () => {
  // the mass-spring-damper 1/(s² + 0.4 s + 4) with K = 1: y'' + 0.4 y' + 5 y = 0 from y(0) = 1, y'(0) = 0
  const base = { ...defaultState(), plant: 'msd' as const, ctrl: 'pid' as const, tEnd: 10 };
  base.pid = { kp: 1, ki: 0, kd: 0, tau: 0.001 };
  const a = analyze(readState(JSON.parse(JSON.stringify(base)))),
    b = analyze(readState(JSON.parse(JSON.stringify({ ...base, x0: { msd: { x1: 1, x2: 0 } } })))),
    wd = Math.sqrt(5 - 0.04);
  b.step!.t.forEach((t, k) => {
    const free = Math.exp(-0.2 * t) * (Math.cos(wd * t) + (0.2 / wd) * Math.sin(wd * t));
    assert.ok(Math.abs(b.step!.y[k] - a.step!.y[k] - free) < 1e-6, `t = ${t}`);
    // u = −K y for the free part
    assert.ok(Math.abs(b.step!.u[k] - a.step!.u[k] + free) < 1e-6);
  });
  // a state that does not fit the plant is ignored; an entered plant has none
  const c = analyze(readState(JSON.parse(JSON.stringify({ ...base, x0: { twoMotor: { x1: 1 } } }))));
  assert.deepEqual(c.step!.y, a.step!.y);
});

test('the initial state of a plant that is not a physical model: the states of its state-space model', () => {
  // the first-order lag 1/(s + 1) with K = 1: the free response decays as e^(−2t) from C x(0)
  const base = { ...defaultState(), plant: 'lag' as const, ctrl: 'pid' as const, tEnd: 3 };
  base.pid = { kp: 1, ki: 0, kd: 0, tau: 0.001 };
  const a = analyze(readState(JSON.parse(JSON.stringify(base)))),
    b = analyze(readState(JSON.parse(JSON.stringify({ ...base, x0: { lag: { x1: 1 } } })))),
    y0 = b.step!.y[0] - a.step!.y[0];
  assert.ok(Math.abs(y0) > 1e-3);
  b.step!.t.forEach((t, k) => assert.ok(Math.abs(b.step!.y[k] - a.step!.y[k] - y0 * Math.exp(-2 * t)) < 1e-6));
  // the matrices entered: y = x1 of [0 1; -10 -2] from x(0) = (1, 0), without the controller (K = 0)
  const ss = { ...base, plant: 'ss' as const, x0: { ss: { x1: 1 } } };
  ss.pid = { kp: 0, ki: 0, kd: 0, tau: 0.001 };
  const c = analyze(readState(JSON.parse(JSON.stringify(ss)))),
    wd = 3;
  c.step!.t.forEach((t, k) => {
    const free = Math.exp(-t) * (Math.cos(wd * t) + Math.sin(wd * t) / wd);
    assert.ok(Math.abs(c.step!.y[k] - free) < 1e-6, `t = ${t}`);
  });
});

test('no reference: the zero-input response from the initial state alone (zero from rest)', () => {
  const base = { ...defaultState(), plant: 'msd' as const, ctrl: 'pid' as const, tEnd: 10 };
  base.pid = { kp: 1, ki: 0, kd: 0, tau: 0.001 };
  base.ref = { ...base.ref, kind: 'none' };
  const rest = analyze(readState(JSON.parse(JSON.stringify(base))));
  assert.ok(rest.step!.y.every(v => v === 0) && rest.step!.r.every(v => v === 0));
  const b = analyze(readState(JSON.parse(JSON.stringify({ ...base, x0: { msd: { x1: 1 } } })))),
    wd = Math.sqrt(5 - 0.04);
  b.step!.t.forEach((t, k) =>
    assert.ok(Math.abs(b.step!.y[k] - Math.exp(-0.2 * t) * (Math.cos(wd * t) + (0.2 / wd) * Math.sin(wd * t))) < 1e-6),
  );
});
