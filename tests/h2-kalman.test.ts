// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// H2 control and the Kalman filter (102-h2-kalman.ts): the filter of a first-order plant against its closed form, the
// H2 norm of the LQG loop against the sum of its two parts, the separation of the poles, and the simulation against
// the steady covariance
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ss } from '../src/ts/034-ss.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { plantSys } from '../src/ts/051-entered-plant.ts';
import {
  errorRms,
  h2Control,
  h2Panel,
  kalmanFilter,
  lqrGain,
  noisyEnd,
  noisyRun,
  samePoles,
} from '../src/ts/102-h2-kalman.ts';

test('the Kalman filter and the LQR of ẋ = −ax + b(u + w), y = x have their closed forms', () => {
  const a = 2,
    b = 3,
    W = 0.5,
    V = 0.1,
    rho = 0.2,
    G = ss([[-a]], [[b]], [[1]], [[0]]),
    // −2aP − P²/V + b²W = 0, L = P/V; −2aX − b²X²/ρ + 1 = 0, K = bX/ρ
    P = V * (-a + Math.sqrt(a * a + (b * b * W) / V)),
    X = ((rho * rho) / (b * b)) * (-a + Math.sqrt(a * a + (b * b) / (rho * rho))),
    kal = kalmanFilter(G, W, V)!,
    reg = lqrGain(G, rho)!;
  assert.ok(Math.abs(kal.P[0][0] - P) < 1e-10, `P ${kal.P[0][0]} vs ${P}`);
  assert.ok(Math.abs(kal.L[0][0] - P / V) < 1e-9);
  assert.ok(Math.abs(reg.K[0][0] - (b * X) / (rho * rho)) < 1e-9);
  assert.ok(Math.abs(kal.poles[0].re - (-a - P / V)) < 1e-9);
});

test('the H2 norm of the LQG loop is √(tr(CᵀCP) + tr(XLVLᵀ)) and its poles are those of A − BK and A − LC', () => {
  for (const plant of ['twoMotor', 'msd', 'lag']) {
    const G = plantSys(readState({ plant })),
      h = h2Control(G, 0.01, 0.01, 0.1)!;
    assert.ok(Math.abs(h.h2 ** 2 - (h.est + h.con)) < 1e-8 * h.h2 ** 2, `${plant}: ${h.h2 ** 2} vs ${h.est + h.con}`);
    assert.ok(samePoles(h.poles, h.reg.poles, h.kal.poles), plant);
  }
  assert.equal(h2Control(ss([[-1]], [[1]], [[1]], [[1]]), 1, 1, 1), null);
});

test('in the simulation the RMS of the estimation errors is close to √P_ii, and the LQG loop lowers the RMS of y', () => {
  const G = plantSys(readState({ plant: 'twoMotor' })),
    d = h2Panel(G, { W: 0.01, V: 0.01, rho: 0.1, seed: 1, loop: 'est', state: 1 })!;
  d.rms.forEach((r, i) => assert.ok(Math.abs(r / d.sd[i] - 1) < 0.25, `state ${i}: ${r} vs ${d.sd[i]}`));
  const h = h2Control(G, 0.01, 0.01, 0.1)!,
    run = noisyRun(G, h.kal.L, h.reg.K, { W: 0.01, V: 0.01, seed: 1, loop: 'lqg' }, noisyEnd(G), 2000),
    rms = (v: number[]) => Math.sqrt(v.slice(1000).reduce((s, x) => s + x * x, 0) / (v.length - 1000));
  assert.ok(rms(run.y[0]) < 0.5 * rms(run.yOpen![0]));
  assert.deepEqual(errorRms(run).length, 3);
});
