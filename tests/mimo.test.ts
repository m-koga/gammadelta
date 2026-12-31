// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Multivariable robustness: the relative gain array, the decoupler, gain errors at the input or the output
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/ts/090-analysis.ts';
import { readState } from '../src/ts/061-read-state.ts';

const DIST = { plant: 'distill', tEnd: 60, norm: { sys: 'G', w0: 1e-4, theta: 0 } },
  INV = { ...DIST, ctrl: 'decouple', pid: { kp: 52.5, ki: 0.7, kd: 0, tau: 0.001 } },
  peak = (y: number[]) => Math.max(...y.map(Math.abs));

test('the relative gain array of the distillation column at steady state: λ₁₁ = 35.1 (Skogestad and Postlethwaite)', () => {
  const g = analyze(readState(DIST)).norm.rga!;
  assert.ok(Math.abs(g.re[0][0] - 35.07) < 0.01, String(g.re[0][0]));
  // every row and column of Λ sums to 1
  assert.ok(Math.abs(g.re[0][0] + g.re[0][1] - 1) < 1e-9 && Math.abs(g.re[0][0] + g.re[1][0] - 1) < 1e-9);
});

test('the decoupler K = (0.7/s)(75s + 1) G(0)⁻¹: decoupled nominal responses, ruined by gain errors at the input', () => {
  const r = analyze(readState(INV));
  assert.ok(r.stable && r.step);
  assert.ok(Math.abs(r.step.ys[0].at(-1)! - 1) < 1e-3 && peak(r.step.ys[1]) < 1e-6);
  const e = analyze(readState({ ...INV, gerr: { on: true, where: 'input', e: [0.2, -0.2] } })).gerr!;
  assert.ok(e.stable && peak(e.ys[0]) > 5 && peak(e.ys[1]) > 5);
  // the same errors at the output leave the loops decoupled: (I + E)L stays diagonal
  const o = analyze(readState({ ...INV, gerr: { on: true, where: 'output', e: [0.2, -0.2] } })).gerr!;
  assert.ok(o.stable && peak(o.ys[0]) < 1.001 && peak(o.ys[1]) < 1e-6);
});

test('a PID loop on each channel takes the sign of the diagonal element of G(0); S_I and T_I of a SISO loop', () => {
  const r = analyze(readState({ ...DIST, ctrl: 'pid', pid: { kp: 2, ki: 0.05, kd: 0, tau: 0.001 } }));
  assert.ok(r.stable);
  const s = analyze(readState({ plant: 'lag', ctrl: 'pid', norm: { sys: 'TI', w0: 1, theta: 0 } })),
    t = analyze(readState({ plant: 'lag', ctrl: 'pid', norm: { sys: 'T', w0: 1, theta: 0 } }));
  assert.ok(Math.abs(s.norm.hinf - t.norm.hinf) < 1e-9);
});
