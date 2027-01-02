// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// What the panels show, computed in the computing layer (the panels only draw it): μ, the responses of an LMI design,
// the loops of loop transfer recovery, the controllers of sampled-data control, the weights of the settings
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freq } from '../src/ts/034-ss.ts';
import { defaultState } from '../src/ts/060-state.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { c2d } from '../src/ts/071-discrete.ts';
import { logspace } from '../src/ts/082-controller.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { weightsOf } from '../src/ts/093-genplant.ts';
import { muAnalysis, muPanel, ustructure, type UStructure } from '../src/ts/099-structured.ts';
import { lmiDesign, lmiDesignSteps } from '../src/ts/101-lmi-design.ts';
import { ltrCurves, settingsLoops } from '../src/ts/103-lqg-ltr.ts';
import { sdController, sdProblem } from '../src/ts/106-sampled.ts';

test('muPanel: μ on 40 frequencies, the responses at the vertices, robust performance only when asked for', () => {
  const st = readState({ plant: 'msd', ctrl: 'pid', upar: { pct: { msd: { m: 15, k: 20 } } } }),
    r = analyze(st),
    us = ustructure(st, r.K) as UStructure,
    lo = r.w[0],
    hi = r.w[r.w.length - 1],
    d = muPanel(st, us, r.K, lo, hi);
  assert.equal(d.mu.w.length >= 40, true);
  assert.ok(Math.abs(d.mu.w[0] - lo) < 1e-9 * lo);
  assert.equal(d.mu.peakUpper.value, muAnalysis(us, logspace(Math.log10(lo), Math.log10(hi), 40)).peakUpper.value);
  assert.equal(d.steps.steps.length, 4);
  assert.equal(d.rp, null);
  assert.deepEqual(Object.keys(d.worst).sort(), Object.keys(st.p.msd).sort());
  const rp = muPanel({ ...st, upar: { ...st.upar, rp: true } }, us, r.K, lo, hi).rp;
  assert.ok(rp && rp.upper.length === rp.w.length && rp.w.length >= d.mu.w.length && rp.added.length === rp.w.length);
  assert.equal(d.mu.added.length, d.mu.w.length);
});

test('lmiDesignSteps: the nominal response first, then one at each vertex, all over the same time', () => {
  const st = readState({ plant: 'twoMotor', lmides: { obj: 'h2', rho: 0.1, robust: true } }),
    d = lmiDesign(st, analyze(st).G)!,
    s = lmiDesignSteps(d.nominal!, d.vertices);
  assert.equal(s.length, 1 + d.vertices.length);
  for (const x of s) {
    assert.equal(x.t.length, s[0].t.length);
    assert.equal(x.y.length, x.t.length);
  }
  assert.ok(s[0].t[s[0].t.length - 1] >= 0.5 && s[0].t[s[0].t.length - 1] <= 50);
});

test('ltrCurves: the frequency responses of the LQR and LQG loops', () => {
  const st = readState({ plant: 'twoLoad', lqg: { q: [0, 1e4] } }),
    d = settingsLoops(st)!,
    c = ltrCurves(d);
  assert.equal(c.w.length, 600);
  assert.equal(c.lqg.length, 2);
  const F = freq(d.lqr.L!, c.w[100]);
  assert.ok(
    Math.abs(c.lqr!.re[100] - F.re[0][0]) < 1e-12 &&
      Math.abs(c.lqr!.mag[100] - Math.hypot(F.re[0][0], F.im[0][0])) < 1e-12,
  );
});

test('sdController: Tustin of the continuous controller, and the designs at the samples and with fast samples', () => {
  const st = readState({ plant: 'twoMotor' }),
    r = analyze(st),
    P = sdProblem(r.G, st.w, st.sdata.wr),
    h = 0.05;
  assert.deepEqual(sdController(P, r.K, h, 'tustin', 4), c2d(r.K, h, 'tustin'));
  for (const kind of ['discrete', 'sampled'] as const) {
    const K = sdController(P, r.K, h, kind, 2);
    assert.ok(K && K.n >= 1, kind);
  }
});

test('weightsOf: W_S, W_T and W_u always, W_I with a set of plants, W_1 when the controller shapes the loop', () => {
  const st = defaultState(),
    names = (s = st) => weightsOf(s, analyze(s).G).map(w => w.name);
  assert.deepEqual(names(), ['W_S', 'W_T', 'W_u']);
  assert.deepEqual(names({ ...st, unc: { ...st.unc, on: true } }), ['W_S', 'W_T', 'W_u', 'W_I']);
  assert.deepEqual(names({ ...st, ctrl: 'hinfls' }), ['W_S', 'W_T', 'W_u', 'W_1']);
});
