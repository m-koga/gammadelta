// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The panel Norms and singular values: norms, singular value decomposition and directional gain
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tf } from '../src/ts/034-ss.ts';
import { logspace } from '../src/ts/082-controller.ts';
import { normInfo } from '../src/ts/083-norm-info.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { defaultState } from '../src/ts/060-state.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { MODELS } from '../src/ts/050-models.ts';

const w = logspace(-3, 3, 200);

test('a first-order lag: H-infinity norm 1 at 0, H2 norm sqrt(1/2)', () => {
  const n = normInfo(tf([1], [1, 1]), 'G', w, 1, 0);
  assert.ok(Math.abs(n.hinf - 1) < 1e-9 && n.hinfFreq < 1e-6);
  assert.ok(Math.abs(n.h2 - Math.sqrt(0.5)) < 1e-12);
  assert.ok(Math.abs(n.svd.s[0] - 1 / Math.SQRT2) < 1e-12);
  assert.equal(n.dirGain, null);
});

test('the distillation column: singular values of its steady-state gain and the directional gain', () => {
  const st = defaultState(),
    G = MODELS.distill.sys(st.p.distill),
    n = normInfo(G, 'G', w, 1e-9, 0);
  // the known singular values of [[87.8, -86.4], [108.2, -109.6]]
  assert.ok(Math.abs(n.svd.s[0] - 197.2) < 0.05 && Math.abs(n.svd.s[1] - 1.39) < 0.005);
  // G v_i = s_i u_i, and the input direction of the largest gain gives that gain
  const v = n.svd.V[0],
    theta = (Math.atan2(v.re[1], v.re[0]) * 180) / Math.PI,
    n2 = normInfo(G, 'G', w, 1e-9, theta);
  assert.ok(Math.abs(n2.dirGain! - n.svd.s[0]) < 1e-6);
  // every direction gives a gain between the two singular values
  for (let th = 0; th < 180; th += 15) {
    const g = normInfo(G, 'G', w, 1e-9, th).dirGain!;
    assert.ok(g >= n.svd.s[1] - 1e-9 && g <= n.svd.s[0] + 1e-9);
  }
  // the vectors are normalized: the largest component of v is real and positive
  for (const vi of n.svd.V) {
    const j = vi.re.map((x, i) => Math.hypot(x, vi.im[i])).reduce((a, x, i, arr) => (x > arr[a] ? i : a), 0);
    assert.ok(vi.re[j] > 0 && Math.abs(vi.im[j]) < 1e-12);
  }
});

test('a multivariable plant in the loop: diagonal controller, no margins, every output of the step response', () => {
  const st = readState({ plant: 'distill', norm: { sys: 'S', w0: 0.01, theta: 0 } });
  const r = analyze(st);
  assert.equal(r.margins, null);
  assert.equal(r.norm.m, 2);
  assert.ok(r.stable && r.step && r.step.ys.length === 2);
  // the norm of S in the panel is the one of the results
  assert.ok(Math.abs(r.norm.hinf - r.norms.S) < 1e-6 * r.norms.S);
});
