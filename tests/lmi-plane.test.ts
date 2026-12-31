// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// LMIs of two variables (055-lmi-plane.ts): the feasible sets, the solutions against their closed forms, the path and
// the dual cost of the interior-point method, the errors of the entered matrices, and the settings read back
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { InputError } from '../src/ts/040-parser.ts';
import { LMI_RANGES, type LmiSettings, lmiPlane, lmiSolve } from '../src/ts/055-lmi-plane.ts';
import { defaultState } from '../src/ts/060-state.ts';
import { readState } from '../src/ts/061-read-state.ts';

const settings = (o: Partial<LmiSettings>): LmiSettings => ({ ...defaultState().lmi, ...o });
const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('the Schur complement [[x₁, 1], [1, x₂]] ⪰ 0: min x₁ + x₂ = 2 at (1, 1), dual cost 2, gap near 0', () => {
  const r = lmiSolve(settings({ ex: 'schur', c: [1, 1], range: LMI_RANGES.schur }));
  assert.equal(r.status, 'optimal');
  near(r.x[0], 1);
  near(r.x[1], 1);
  near(r.cost, 2);
  near(r.dual, 2);
  assert.ok(r.gap < 1e-6);
  // the path starts at x = 0 (not feasible) and ends at the solution
  assert.deepEqual(r.path![0].x, [0, 0]);
  near(r.path![r.path!.length - 1].x[0], 1, 1e-3);
  // the feasible set is the set x₁ > 0, x₁x₂ > 1
  const pl = lmiPlane(settings({ ex: 'schur', range: [0, 4, 0, 4] }), 41, 41);
  pl.xs.forEach((x, i) =>
    pl.ys.forEach((y, j) => {
      if (Math.abs(x * y - 1) > 1e-9) assert.equal(pl.feasible[i][j], x > 0 && x * y > 1);
    }),
  );

  assert.equal(pl.feasible[20][20], true);
  assert.equal(pl.feasible[5][5], false);
});

test('the Lyapunov inequality of a stable A: min X₁₁ with X₂₂ = 1 on the boundary; none of an unstable A', () => {
  const r = lmiSolve(settings({ ex: 'lyap', A: '[0 1; -2 -1]', c: [1, 0], range: LMI_RANGES.lyap }));
  assert.equal(r.status, 'optimal');
  near(r.x[0], 1, 1e-5);
  near(r.x[1], 1 / 3, 1e-5);
  assert.ok(Math.abs(r.minEigs[1]) < 1e-6 && r.minEigs[0] > 0.5);
  assert.ok(r.eigA!.every(z => z.re < 0));
  const pl = lmiPlane(settings({ ex: 'lyap', A: '[0 1; 2 -1]', range: [-5, 5, -5, 5] }));
  assert.equal(pl.feasible.flat().filter(Boolean).length, 0);
});

test('an entered LMI: the disk x₁² + x₂² ≤ 1, min x₁ + x₂ = −√2', () => {
  const r = lmiSolve(settings({ ex: 'custom', c: [1, 1], range: LMI_RANGES.custom }));
  near(r.x[0], -Math.SQRT1_2, 1e-5);
  near(r.x[1], -Math.SQRT1_2, 1e-5);
  near(r.dual, -Math.SQRT2, 1e-5);
});

test('entered matrices that cannot make an LMI are errors of the input', () => {
  assert.throws(() => lmiSolve(settings({ ex: 'lyap', A: '[1 2 3]' })), InputError);
  assert.throws(() => lmiSolve(settings({ ex: 'custom', F: ['[1 0; 0 1]', '[0 1; 1 0]', '[1]'] })), InputError);
  assert.throws(() => lmiSolve(settings({ ex: 'custom', F: ['[1 0; 0 1]', '[0 1; 0 0]', '[1 0; 0 0]'] })), InputError);
});

test('the settings of the LMI are read back, and invalid ones are left out', () => {
  const st = readState({ lmi: { ex: 'lyap', A: '[0 1; -1 -1]', c: [2, 1], range: [0, 3, -1, 1] } });
  assert.equal(st.lmi.ex, 'lyap');
  assert.equal(st.lmi.A, '[0 1; -1 -1]');
  assert.deepEqual(st.lmi.c, [2, 1]);
  assert.deepEqual(st.lmi.range, [0, 3, -1, 1]);
  const bad = readState({ lmi: { ex: 'other', c: [1], range: [3, 0, 0, 1], F: ['[1]'] } });
  assert.deepEqual(bad.lmi, defaultState().lmi);
});
