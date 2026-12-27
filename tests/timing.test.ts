// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Time efficiency (PERFORMANCE.md): the computation (analyze) of every case of scripts/performance.ts stays far below
// the time of an interaction (the bound is about ten times the times measured there, so that a slow or busy machine
// does not fail; a change that makes a computation much slower does)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CASES, computeTime } from '../scripts/performance.ts';

test('the computation of each case of the measurements is fast', () => {
  for (const k of CASES) {
    const t = computeTime(k);
    assert.ok(t < 1500, `${k.name}: ${t.toFixed(1)} ms ≥ 1500 ms`);
  }
});
