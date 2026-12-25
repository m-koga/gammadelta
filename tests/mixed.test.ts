// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The evaluation of a mixed-sensitivity design: the weighted gains, the bandwidths, the roll-off and the orders
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { csigmaMax } from '../src/ts/032-svd.ts';
import { freq, loopFunctions, series, tf, type SS } from '../src/ts/034-ss.ts';
import { mixedSensitivity } from '../src/ts/084-mixed.ts';
import { logspace } from '../src/ts/082-controller.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { S as SETTINGS } from '../src/ts/060-state.ts';

const near = (a: number, b: number, rel = 1e-2) => Math.abs(a - b) <= rel * Math.abs(b);

test('the loop 1/s: S and T have the bandwidth 1 rad/s, and the weighted gains are the products of the gains', () => {
  const G = tf([1], [1, 0]),
    K = tf([1], [1]),
    { S, T, KS } = loopFunctions(G, K),
    w = logspace(-2, 2, 801),
    g = (H: SS) => w.map(x => csigmaMax(freq(H, x))),
    WS = tf([1], [1, 0.1]),
    WT = tf([1, 1], [0.1, 10]),
    Wu = tf([0.5], [1]),
    m = mixedSensitivity({ S: g(S), T: g(T), K: g(K) }, KS, WS, WT, Wu, G, w);
  assert.ok(m.wbS !== null && near(m.wbS, 1, 1e-3), `ω_B of S ${m.wbS}`);
  assert.ok(m.wbT !== null && near(m.wbT, 1, 1e-3), `ω_B of T ${m.wbT}`);
  const i = 300;
  assert.ok(near(m.wss[i], csigmaMax(freq(series(S, WS), w[i])), 1e-9));
  assert.ok(near(m.wtt[i], csigmaMax(freq(series(T, WT), w[i])), 1e-9));
  assert.ok(near(m.wuks[i], 0.5 * csigmaMax(freq(KS, w[i])), 1e-9));
  // the stacked norm is at least each term, and K = 1 does not roll off
  for (const k of ['S', 'u', 'T'] as const) assert.ok(m.stacked >= m.peak[k].value);
  assert.ok(Math.abs(m.rolloff) < 1e-9);
  assert.deepEqual(m.orders, { G: 1, WS: 1, WT: 1, Wu: 0 });
});

test('the H∞ mixed-sensitivity design: the stacked norm on the grid is its ‖F_l(P, K)‖∞, below γ, and its order is the sum of the orders', () => {
  const st = structuredClone(SETTINGS);
  st.ctrl = 'mixsyn';
  const r = analyze(st);
  assert.ok(r.hinf);
  assert.ok(r.mix.stacked <= r.hinf.gamma, `${r.mix.stacked} ≤ ${r.hinf.gamma}`);
  assert.ok(near(r.mix.stacked, r.hinf.achieved, 2e-2), `${r.mix.stacked} ≈ ${r.hinf.achieved}`);
  const o = r.mix.orders;
  assert.equal(o.G + o.WS + o.WT + o.Wu, r.hinf.order);
  // the term that sets γ for the default weights is |W_T T| at low frequencies (|W_T(0) T(0)| = 1/M_T)
  assert.equal(r.mix.top, 'T');
  assert.ok(near(r.mix.peak.T.value, 1 / st.w.MT, 1e-2));
});
