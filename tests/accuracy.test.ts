// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Numerical accuracy (ACCURACY.md): stability margins, the step response, discretization and balanced truncation
// against python-control (tests/reference/values.json), with bounds far above the errors measured there
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Mat } from '../src/ts/030-matrix.ts';
import { freq, ss } from '../src/ts/034-ss.ts';
import { balred } from '../src/ts/038-balred.ts';
import { stepResponse } from '../src/ts/070-response.ts';
import { c2d, dfreq } from '../src/ts/071-discrete.ts';
import { margins } from '../src/ts/085-margins.ts';

type Sys = { A: Mat; B: Mat; C: Mat; D: Mat };
type Pt = { w: number; re: number; im: number };
const ref = JSON.parse(readFileSync(new URL('./reference/values.json', import.meta.url), 'utf8')) as {
  margins: Record<string, { sys: Sys; gm: number | null; pm: number; wpc: number | null; wgc: number }>;
  step: { sys: Sys; tEnd: number; y: number[] };
  c2d: { sys: Sys; Ts: number; methods: Record<'tustin' | 'zoh', Pt[]> };
  balred: { sys: Sys; r: number; freq: Pt[] };
};
const sysOf = (s: Sys) => ss(s.A, s.B, s.C, s.D);
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);
const crel = (re: number, im: number, p: Pt) => Math.hypot(re - p.re, im - p.im) / Math.hypot(p.re, p.im);

test('stability margins agree with control.stability_margins', () => {
  for (const [name, r] of Object.entries(ref.margins)) {
    const m = margins(sysOf(r.sys));
    assert.ok(Math.abs(m.pm - r.pm) < 1e-8, `${name} PM ${m.pm} vs ${r.pm}`);
    assert.ok(rel(m.wgc, r.wgc) < 1e-8, `${name} ω_gc`);
    if (r.gm === null) assert.equal(m.gm, Infinity, `${name} GM`);
    else {
      assert.ok(rel(m.gm, r.gm) < 1e-8, `${name} GM ${m.gm} vs ${r.gm}`);
      assert.ok(rel(m.wpc, r.wpc!) < 1e-8, `${name} ω_pc`);
    }
  }
});

test('the step response of the closed loop agrees with control.step_response', () => {
  const s = ref.step,
    y = stepResponse(sysOf(s.sys), s.tEnd, s.y.length - 1).y[0],
    yMax = Math.max(...s.y.map(Math.abs));
  for (let k = 0; k < y.length; k++) assert.ok(Math.abs(y[k] - s.y[k]) < 1e-10 * yMax, `t index ${k}`);
});

test('Tustin and zero-order-hold discretizations agree with control.c2d', () => {
  const K = sysOf(ref.c2d.sys);
  for (const m of ['tustin', 'zoh'] as const) {
    const Kd = c2d(K, ref.c2d.Ts, m);
    for (const p of ref.c2d.methods[m]) {
      const F = dfreq(Kd, p.w, ref.c2d.Ts);
      assert.ok(crel(F.re[0][0], F.im[0][0], p) < 1e-10, `${m} at ω = ${p.w}`);
    }
  }
});

test('balanced truncation agrees with control.balred', () => {
  const Gr = balred(sysOf(ref.balred.sys), ref.balred.r).sys;
  assert.equal(Gr.n, ref.balred.r);
  for (const p of ref.balred.freq) {
    const F = freq(Gr, p.w);
    assert.ok(crel(F.re[0][0], F.im[0][0], p) < 1e-9, `ω = ${p.w}`);
  }
});
