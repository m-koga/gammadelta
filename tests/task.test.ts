// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The design tasks: the same number gives the same task, every reference design meets its task, and the grade checks
// the conditions of the task
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/ts/090-analysis.ts';
import { gradeTask, referenceDesign, startTask, taskOf, TASKS, type TaskType } from '../src/ts/092-task.ts';
import { readState } from '../src/ts/061-read-state.ts';

test('every kind: the reference designs of the first numbers meet their tasks, the start does not', () => {
  for (const kind of Object.keys(TASKS) as TaskType[])
    for (const n of [1, 2, 3]) {
      const ref = referenceDesign(kind, n),
        g = gradeTask(ref, analyze(ref));
      assert.ok(g && g.unchanged && g.pass, `${kind} ${n}`);
      const st = startTask(kind, n),
        g0 = gradeTask(st, analyze(st));
      assert.ok(g0 && g0.unchanged && !g0.pass);
    }
});

test('the same number gives the same task; another number another plant; a saved state keeps its task', () => {
  const a = taskOf('twoinertia', 7),
    b = taskOf('twoinertia', 8);
  assert.deepEqual(a.setup.p.twoMotor, structuredClone(taskOf('twoinertia', 7).setup.p.twoMotor));
  assert.notDeepEqual(a.setup.p.twoMotor, b.setup.p.twoMotor);
  const st = readState(JSON.parse(JSON.stringify(referenceDesign('lagdelay', 2))));
  assert.deepEqual(st.task, { kind: 'lagdelay', n: 2 });
});

test('changing the plant, its set or the specifications is reported, and the task is then not met', () => {
  const ref = referenceDesign('twoinertia', 1),
    changed = structuredClone(ref);
  changed.unc.ranges = [{ key: 'JL', lo: 0.9, hi: 1.1 }];
  const g = gradeTask(changed, analyze(changed));
  assert.ok(g && !g.unchanged && !g.pass);
  const looser = structuredClone(ref);
  looser.spec.ts *= 2;
  assert.ok(!gradeTask(looser, analyze(looser))!.unchanged);
});
