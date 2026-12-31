// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Classical loop shaping: the compensator and the bounds of the loop from the weights
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freq } from '../src/ts/034-ss.ts';
import { shapeCompensator } from '../src/ts/050-models.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { readState } from '../src/ts/061-read-state.ts';

const at = (p: Record<string, number>, w: number) => {
  const F = freq(shapeCompensator({ k: 1, wi: 0, wm: 0, alpha: 4, wn: 0, zz: 0.05, zp: 0.7, wf: 0, ...p }), w);
  return { mag: Math.hypot(F.re[0][0], F.im[0][0]), ph: (Math.atan2(F.im[0][0], F.re[0][0]) * 180) / Math.PI };
};

test('the elements of the compensator: gain, PI, lead, notch and low-pass filter', () => {
  assert.ok(Math.abs(at({ k: 2.5 }, 3).mag - 2.5) < 1e-12);
  // PI: |1 + ω_I/(jω)| = √2 at ω = ω_I, phase −45°
  const pi = at({ wi: 2 }, 2);
  assert.ok(Math.abs(pi.mag - Math.SQRT2) < 1e-12 && Math.abs(pi.ph + 45) < 1e-9);
  // lead: the largest phase asin((α − 1)/(α + 1)) at ω_m, gain √α there
  const ld = at({ wm: 10, alpha: 4 }, 10);
  assert.ok(Math.abs(ld.ph - (Math.asin(3 / 5) * 180) / Math.PI) < 1e-9 && Math.abs(ld.mag - 2) < 1e-12);
  // notch: the gain ζ_z/ζ_p at ω_n
  assert.ok(Math.abs(at({ wn: 40, zz: 0.05, zp: 0.7 }, 40).mag - 0.05 / 0.7) < 1e-12);
  // low-pass: 1/√2 at ω_f
  assert.ok(Math.abs(at({ wf: 100 }, 100).mag - Math.SQRT1_2) < 1e-12);
});

test('a notch at the resonance lets the gain of the loop at the load rise (two-inertia system, load speed)', () => {
  const p = analyze(readState({ plant: 'twoLoad', ctrl: 'shape', shape: { k: 0.2 } })),
    n = analyze(readState({ plant: 'twoLoad', ctrl: 'shape', shape: { k: 0.2, wn: 38.73, zz: 0.05, zp: 0.7 } }));
  assert.equal(p.stable, false);
  assert.ok(n.stable && n.margins!.gmDb > 6);
  // the bounds are drawn where the weights exceed 1, and are |W_S| + 1 and 1/(|W_T| + 1) there
  const i = n.bounds.low.findIndex(Number.isFinite);
  assert.ok(Math.abs(n.bounds.low[i] - (1 / n.gain.invWS[i] + 1)) < 1e-12);
});
