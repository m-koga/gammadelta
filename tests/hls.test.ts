// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// H∞ loop shaping as a controller of the page, the prefilter of two degrees of freedom, the step response with a
// limited control input, and the comparison of designs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isStable } from '../src/ts/035-norms.ts';
import { lft, loopFunctions, tf } from '../src/ts/034-ss.ts';
import { ncfPlant } from '../src/ts/037-loopshaping.ts';
import { MODELS } from '../src/ts/050-models.ts';
import { saturatedStep } from '../src/ts/070-response.ts';
import { controllerOf, prefilter } from '../src/ts/082-controller.ts';
import { loopStep } from '../src/ts/086-specs.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { designOf } from '../src/ts/060-state.ts';
import { readState } from '../src/ts/061-read-state.ts';

const unc = { on: true, mode: 'mult', ranges: [{ key: 'JL', lo: 0.5, hi: 2 }], n: 5, delay: 0 };

test('H∞ loop shaping of the two-inertia system: the controller W₁K∞ stabilizes, and achieves its γ for the shaped plant', () => {
  const st = readState({ ctrl: 'hinfls', shape: { k: 0.3, wi: 1 } }),
    r = analyze(st);
  assert.equal(r.error, null);
  assert.ok(r.hls && r.stable);
  assert.ok(r.hls.epsMax > 0.25 && r.hls.epsMax < 1, `ε_max ${r.hls.epsMax}`);
  assert.ok(Math.abs(r.hls.eps - r.hls.epsMax / 1.1) < 1e-9);
  // the order of K = W₁K∞: K∞ has the order of G_s = G W₁, and W₁ adds its own
  assert.equal(r.hls.order, r.G.n + 2 * 1);
  const G = MODELS.twoMotor.sys(st.p.twoMotor),
    c = controllerOf(st, G);
  assert.ok(isStable(loopFunctions(G, c.K).T));
  const Gs = r.hls.Gs;
  assert.ok(Gs.n === G.n + 1);
  // γ_min ≥ 1 always (ε_max ≤ 1)
  assert.ok(r.hls.gammaMin >= 1);
  // the whole loop of the generalized plant of the normalized coprime factors for G with K is stable
  assert.ok(isStable(lft(ncfPlant(G), c.K)));
});

test('H∞ loop shaping below γ_min: no controller, and the reason', () => {
  const r = analyze(readState({ ctrl: 'hinfls', gammaFactor: 0.9 }));
  assert.match(r.error ?? '', /γ_min/);
});

test('the prefilter changes the reference response only: S and T are the same, the step is the filtered one', () => {
  const base = { ctrl: 'pid', pid: { kp: 0.3, ki: 1, kd: 0, tau: 0.001 }, tEnd: 2 },
    a = analyze(readState(base)),
    b = analyze(readState({ ...base, pre: { wf: 5, order: 1 } }));
  assert.deepEqual(a.gain.S, b.gain.S);
  assert.ok(b.step && a.step);
  // the filtered response starts slower and has a smaller overshoot
  assert.ok(Math.max(...b.step.y) < Math.max(...a.step.y));
  assert.ok(b.step.uPeak < a.step.uPeak);
  // F(0) = 1: the same final value
  assert.ok(Math.abs(b.step.y.at(-1)! - a.step.y.at(-1)!) < 1e-3);
  const F2 = prefilter({ wf: 4, order: 2 }, 1)!;
  assert.equal(F2.n, 2);
  assert.equal(prefilter({ wf: 0, order: 1 }, 1), null);
});

test('the step with a limited input: a large limit gives the linear response, a small one keeps |u| within it', () => {
  const G = tf([1], [1, 1]),
    K = tf([2, 2], [1, 0]),
    lin = loopStep(G, K, null, 5, 2000),
    big = saturatedStep(G, K, null, 5, 2000, 1e9),
    small = saturatedStep(G, K, null, 5, 2000, 1.2);
  // K = 2(s + 1)/s cancels the plant: T = 2/(s + 2)
  for (const k of [200, 800, 1600]) assert.ok(Math.abs(big.y[k] - lin.y[k]) < 5e-3, `${big.y[k]} ${lin.y[k]}`);
  assert.ok(Math.max(...small.u.map(Math.abs)) <= 1.2 + 1e-12);
  assert.ok(!small.diverged);
  // an unstable loop diverges
  const bad = saturatedStep(tf([1], [1, -1]), tf([0.5], [1]), null, 30, 3000, 1e9);
  assert.ok(bad.diverged);
});

test('the comparison of designs: each kept design is evaluated on the plant and the set of the state', () => {
  const items = [
      designOf(readState({ ctrl: 'pid', pid: { kp: 0.3, ki: 1, kd: 0, tau: 0.001 } }), 'PI'),
      designOf(readState({ ctrl: 'hinfls', shape: { k: 0.3, wi: 1 } }), 'H∞ LS'),
    ],
    st = readState({ tEnd: 2, unc, compare: { items, sat: 0 } }),
    r = analyze(st);
  assert.equal(r.compare.length, 2);
  assert.deepEqual(
    r.compare.map(d => d.name),
    ['PI', 'H∞ LS'],
  );
  for (const d of r.compare) {
    assert.equal(d.set?.count, 5);
    assert.equal(d.ys.length, 5);
  }
  assert.equal(r.compare[0].eps, null);
  assert.ok(r.compare[1].eps !== null && r.compare[1].eps > 0.25);
  // with a limit of |u|, no response exceeds it
  const rs = analyze({ ...st, compare: { items, sat: 0.15 } });
  for (const d of rs.compare) assert.ok(d.nominal.umax <= 0.15 + 1e-12);
  // the kept designs come back from a saved state
  assert.equal(readState(JSON.parse(JSON.stringify(st))).compare.items[1].ctrl, 'hinfls');
});
