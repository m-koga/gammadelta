// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The comparison of the robust designs (107-robcomp.ts) and the digital design task (092-task.ts)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tf } from '../src/ts/034-ss.ts';
import { defaultState } from '../src/ts/060-state.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { gradeTask, referenceDesign, startTask, taskOf } from '../src/ts/092-task.ts';
import { designMetrics, robFreqs, robustDesign, tustinLimit } from '../src/ts/107-robcomp.ts';

test('the largest period of a Tustin implementation of 1/(s + 1) with a gain of 10: about where the loop pole leaves the disc', () => {
  // the loop z-domain pole of a proportional gain k on ZOH 1/(s + 1): e^{−h} − k(1 − e^{−h}) > −1, so h < ln((k + 1)/(k − 1))
  const h = tustinLimit(tf([1], [1, 1]), tf([10], [1])),
    exact = Math.log(11 / 9);
  assert.ok(h <= exact && h > exact / 1.3, `${h} ${exact}`);
});

test('the designs of mixed sensitivity and LQG for the two-inertia system and their measures', () => {
  const st = defaultState();
  st.plant = 'twoMotor';
  st.ctrl = 'mixsyn';
  const r = analyze(st),
    w = robFreqs(r.w[0], r.w[r.w.length - 1]);
  for (const d of ['mixsyn', 'lqg'] as const) {
    const K = robustDesign(d, st, r.G, w);
    assert.ok(K, d);
    const m = designMetrics(st, r.G, K, null, w);
    assert.ok(m.stable && m.order === K.n && m.hmax > 0, d);
    assert.ok(Number.isNaN(m.muRP));
  }
});

test('the digital task: its reference design meets it, the empty start does not, and the order is checked', () => {
  for (const n of [1, 2, 3]) {
    const def = taskOf('digital', n);
    assert.ok(def.impl && def.setup.disc.Ts === def.impl.Ts);
    const ref = referenceDesign('digital', n),
      g = gradeTask(ref, analyze(ref))!;
    assert.ok(g.pass && g.impl?.orderOk && g.impl.stableOk, `task ${n}`);
    const st = startTask('digital', n);
    assert.equal(gradeTask(st, analyze(st))!.pass, false);
    // a controller of too high an order: the mixed-sensitivity controller, not reduced
    const big = { ...ref, ctrl: 'mixsyn' as const };
    assert.equal(gradeTask(big, analyze(big))!.impl?.orderOk, false);
  }
});
