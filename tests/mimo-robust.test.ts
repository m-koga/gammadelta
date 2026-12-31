// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Multivariable robust control: the four-tank system, the aligned shaping weight of H∞ loop shaping, and the
// comparison of designs over the corners of the input gain errors
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freq } from '../src/ts/034-ss.ts';
import { MODELS, shapeCompensator } from '../src/ts/050-models.ts';
import { controllerOf } from '../src/ts/082-controller.ts';
import { gerrCorners } from '../src/ts/088-robust.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { designOf } from '../src/ts/060-state.ts';
import { readState } from '../src/ts/061-read-state.ts';

test('the four-tank system: the steady-state gains of the linearized model (Johansson) and its RGA', () => {
  const st = readState({ plant: 'fourtank' }),
    G = MODELS.fourtank.sys(st.p.fourtank),
    G0 = freq(G, 0).re;
  // h_i0 from the pump flows; the gain from v_j to h_i is the share of the flow times the time constants
  const g = 981,
    c = 0.1 * Math.sqrt(2 * g),
    q = 3 * 5,
    h1 = (((0.7 + 1 - 0.6) * q) / c) ** 2,
    T1 = (2 * 30 * Math.sqrt(h1)) / c;
  assert.ok(Math.abs(G0[0][0] - (0.7 * 3 * T1) / 30) < 1e-9);
  const l11 = 1 / (1 - (G0[0][1] * G0[1][0]) / (G0[0][0] * G0[1][1]));
  assert.ok(Math.abs(l11 - 1.4) < 1e-6, `λ11 ${l11}`);
  const r = analyze(readState({ plant: 'fourtank', norm: { sys: 'G', w0: 1e-6, theta: 0 } }));
  assert.ok(r.norm.rga && Math.abs(r.norm.rga.re[0][0] - l11) < 1e-3);
});

test('the aligned shaping weight: G W₁ equals the compensator times I at low frequencies', () => {
  const st = readState({ plant: 'distill', ctrl: 'hinfls', shape: { k: 2, wi: 0.05 }, align: true }),
    G = MODELS.distill.sys(st.p.distill),
    c = controllerOf(st, G);
  assert.equal(c.error, null);
  assert.ok(c.hls);
  // G(s) G(0)⁻¹ = I/(τs + 1) for the distillation column: G W₁ is diagonal with equal elements at every frequency
  const mag = (F: { re: number[][]; im: number[][] }, i: number, j: number) => Math.hypot(F.re[i][j], F.im[i][j]);
  for (const w of [1e-4, 0.01, 1]) {
    const Gs = freq(c.hls.Gs, w),
      W = freq(shapeCompensator(st.shape), w),
      want = mag(W, 0, 0) / Math.hypot(75 * w, 1);
    for (let i = 0; i < 2; i++) {
      assert.ok(Math.abs(mag(Gs, i, i) - want) < 1e-6 * want, `${w} ${i}`);
      assert.ok(mag(Gs, i, 1 - i) < 1e-6 * want);
    }
  }
  const w = 1e-4;
  // the diagonal weight: G W₁ = G diag(W)
  const d = controllerOf({ ...st, align: false }, G);
  assert.ok(d.hls);
  const Gd = freq(d.hls.Gs, w),
    want = mag(freq(G, w), 0, 1) * mag(freq(shapeCompensator(st.shape), w), 0, 0);
  assert.ok(Math.abs(mag(Gd, 0, 1) - want) < 1e-6 * want);
});

test('the corners of the input gain errors, and the comparison of designs of a multivariable plant over them', () => {
  const G = MODELS.distill.sys(readState({}).p.distill),
    corners = gerrCorners(G, 'input', [0.2, -0.2]);
  assert.equal(corners.length, 4);
  const items = [
      designOf(readState({ ctrl: 'decouple', pid: { kp: 52.5, ki: 0.7, kd: 0, tau: 0.001 } }), 'inverse'),
      designOf(readState({ ctrl: 'hinfls', shape: { k: 10, wi: 0.05 } }), 'diagonal'),
    ],
    r = analyze(
      readState({
        plant: 'distill',
        tEnd: 100,
        gerr: { on: true, where: 'input', e: [0.2, -0.2] },
        compare: { items, sat: 0 },
      }),
    );
  const [inv, dg] = r.compare;
  assert.equal(inv.set?.count, 4);
  // the inverse-based controller: decoupled nominally, a large interaction with the errors (chapter 7: 5.76 / 6.4)
  assert.ok(inv.cross < 1e-6);
  assert.ok(inv.crossSet !== null && inv.crossSet > 5);
  assert.ok(inv.set && inv.set.overshoot > 300);
  // the diagonal H∞ loop shaping: robust to the errors
  assert.ok(dg.set && dg.set.stable === 4 && dg.set.overshoot < 20);
});
