// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel Design task =================
   The goal of the task, whether its conditions (the plant, its set, the specifications, the end time) are unchanged,
   the verdict of each specification on the worst plant of the set, and the verdict of the task; its inputs (the kind
   and the number of the task, Start the task and the reference design). */
import { T } from './020-i18n.ts';
import { TASK_KINDS } from './059-kinds.ts';
import { S, setState } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { gradeTask, referenceDesign, startTask, TASKS, type TaskType } from './092-task.ts';
import { $, el, hooks } from './400-dom.ts';
import { num } from './412-view-kit.ts';
import { addView } from './408-panel-views.ts';
import { buildSettings } from './420-settings.ts';
import { options } from './419-setting-inputs.ts';

// T: Overshoot (%)
// T: Settling time (s)
// T: Largest |u|
// T: Stable loops of the set
const ROW_NAMES: Record<string, string> = {
  os: 'Overshoot (%)',
  ts: 'Settling time (s)',
  umax: 'Largest |u|',
  setStable: 'Stable loops of the set',
};

/** The panel Design task */
function drawTask(r: Result) {
  const box = $('taskInfo'),
    g = gradeTask(S, r);
  if (!g) {
    box.replaceChildren(el('p', 'note', T('Choose a kind of task and a number, and press Start the task.')));
    return;
  }
  const goal = el('p', 'task-goal', T(g.def.goal, g.def.vars)),
    t = el('table', 'variants'),
    head = el('tr');
  // T: Item
  // T: Limit
  // T: Worst of the set
  // T: Met
  for (const k of ['Item', 'Limit', 'Worst of the set', 'Met']) head.append(el('th', '', T(k)));
  t.append(head);
  const mark = (ok: boolean) => el('td', 'v ' + (ok ? 'ok' : 'err'), ok ? '✓' : '×');
  const cond = el('tr');
  cond.append(
    el('td', '', T('The plant, its set, the specifications and the end time of the task')),
    el('td', 'v', '—'),
  );
  cond.append(el('td', 'v', g.unchanged ? T('unchanged') : T('changed')), mark(g.unchanged));
  t.append(cond);
  for (const row of r.specs.rows) {
    if (!(row.key in ROW_NAMES)) continue;
    const tr = el('tr'),
      worst = row.key === 'setStable' ? `${row.set} / ${row.limit}` : num(row.set ?? row.nominal, 3),
      limit = row.key === 'setStable' ? String(row.limit) : `≤\u00a0${num(row.limit, 3)}`;
    tr.append(el('td', '', T(ROW_NAMES[row.key])), el('td', 'v', limit), el('td', 'v', worst), mark(row.ok));
    t.append(tr);
  }
  if (g.impl && g.def.impl) {
    // T: Order of the controller
    // T: Sampled loops (Tustin, h = {h} s) stable
    const a = el('tr'),
      b = el('tr');
    a.append(
      el('td', '', T('Order of the controller')),
      el('td', 'v', `≤\u00a0${g.def.impl.order}`),
      el('td', 'v', String(g.impl.order)),
      mark(g.impl.orderOk),
    );
    b.append(
      el('td', '', T('Sampled loops (Tustin, h = {h} s) stable', { h: g.def.impl.Ts })),
      el('td', 'v', '—'),
      el('td', 'v', g.impl.stable),
      mark(g.impl.stableOk),
    );
    t.append(a, b);
  }
  const verdict = el(
    'p',
    'task-verdict ' + (g.pass ? 'ok' : 'err'),
    g.pass ? T('The task is met.') : T('The task is not met yet.'),
  );
  box.replaceChildren(goal, t, verdict);
}

// the design task: start it (the plant, its set and the specifications of the task, no controller) or show its
// reference design; only the panels the task needs are shown (the others closed)
function initTask() {
  const openTask = (make: (k: TaskType, n: number) => ReturnType<typeof startTask>) => {
    const kind = $<HTMLSelectElement>('taskKind').value as (typeof TASK_KINDS)[number],
      n = Math.round(Number($<HTMLInputElement>('taskNo').value));
    if (kind === 'none' || !(n >= 1 && n <= 9999)) {
      S.task = { kind: 'none', n: n >= 1 && n <= 9999 ? n : 1 };
      hooks.update();
      return;
    }
    const st = make(kind, n);
    st.card = S.card;
    setState(st);
    buildSettings();
    hooks.update();
  };
  $('taskStart').addEventListener('click', () => openTask(startTask));
  $('taskRef').addEventListener('click', () => openTask(referenceDesign));
}

addView('task', {
  draw: drawTask,
  build: () => {
    // T: (none)
    options(
      'taskKind',
      TASK_KINDS.map(k => [k, T(k === 'none' ? '(none)' : TASKS[k].name)]),
      S.task.kind,
    );
    $<HTMLInputElement>('taskNo').value = String(S.task.n);
  },
  init: initTask,
});
