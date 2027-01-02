// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The heavy computations the page runs in a worker (109-work.ts): what they take and give can be sent between threads
// (structuredClone, as postMessage does), and serveWork answers the messages of the page: calls by name, the steps of
// a generator and errors. The script of the worker is built alone and runs with no page, with the language sent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readState } from '../src/ts/061-read-state.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { ustructure, type UStructure } from '../src/ts/099-structured.ts';
import { sdProblem } from '../src/ts/106-sampled.ts';
import { serveWork, WORK, type FromWorker, type ToWorker } from '../src/ts/109-work.ts';
import { workerScript } from '../scripts/build.ts';

// a stand-in of the worker's scope: the messages it posts, and a way to send it one
function port() {
  const out: FromWorker[] = [];
  const p = {
    postMessage: (m: FromWorker) => out.push(structuredClone(m)),
    onmessage: null as ((e: { data: ToWorker }) => void) | null,
  };
  serveWork(p);
  return { out, send: (m: ToWorker) => p.onmessage!({ data: structuredClone(m) }) };
}

test('serveWork: ready, a call by name, the steps of a generator, an error', () => {
  const { out, send } = port();
  assert.deepEqual(out.shift(), { t: 'ready' });
  const st = readState({ plant: 'msd', ctrl: 'pid', upar: { pct: { msd: { m: 15, k: 20 } } } }),
    r = analyze(st),
    us = ustructure(st, r.K) as UStructure;
  send({ t: 'call', id: 1, name: 'reducedMu', args: [us, st.w, r.K, [0.5, 1, 2]] });
  const m = out.shift()!;
  assert.equal(m.t, 'value');
  assert.equal((m as { value: number }).value, WORK.reducedMu(us, st.w, r.K, [0.5, 1, 2]));
  // D–K iteration: the call keeps the generator, each next gives an iteration
  const dk = readState({ ...st, upar: { ...st.upar, dk: { order: 1, iter: 1 } } });
  send({ t: 'call', id: 2, name: 'dkRun', args: [dk, us, r.w[0], r.w[r.w.length - 1]] });
  assert.deepEqual(out.shift(), { t: 'value', id: 2, value: null });
  send({ t: 'next', id: 2 });
  const first = out.shift() as { t: string; value: { iteration: number }; done: boolean };
  assert.equal(first.t, 'value');
  assert.equal(first.done, false);
  assert.equal(first.value.iteration, 1);
  send({ t: 'next', id: 2 });
  assert.equal((out.shift() as { done: boolean }).done, true);
  // a run that is over, and a computation that fails, answer with an error
  send({ t: 'next', id: 2 });
  assert.equal(out.shift()!.t, 'error');
});

test('WORK: the results of the computations can be sent between threads', () => {
  const st = readState({ plant: 'msd', ctrl: 'pid', upar: { pct: { msd: { m: 15, k: 20 } } } }),
    r = analyze(st),
    us = ustructure(st, r.K) as UStructure,
    two = readState({ plant: 'twoMotor' }),
    r2 = analyze(two);
  const results: unknown[] = [
    WORK.mu(st, us, r.K, r.w[0], r.w[r.w.length - 1]),
    WORK.lmiAnalysis(st, r.G, r.K, !!r.error),
    WORK.lmiPd(us, 1),
    WORK.lmiDesign(two, r2.G),
    WORK.paramMargins(st, [r.K, null]),
    WORK.lpvPanel(two, two.lpv),
    WORK.robustRow('mixsyn', st, r.G, [0.1, 1, 10], null, us),
  ];
  const P = sdProblem(r.G, st.w, 10);
  results.push(WORK.sdController(P, r.K, 0.05, 'discrete', 1), WORK.sweepPoint(P, r.G, r.K, 0.05, 'tustin', 1));
  for (const v of results) assert.deepEqual(structuredClone(v), v);
  // the arguments too: the settings, the plant, the loop of the uncertain parameters
  for (const a of [st, r.G, r.K, us]) assert.deepEqual(structuredClone(a), a);
});

test('workerScript: the script of the worker runs with no page and answers a call', () => {
  const posted: FromWorker[] = [];
  const scope: Record<string, unknown> = {
    postMessage: (m: FromWorker) => posted.push(m),
    onmessage: null,
    performance,
    console,
  };
  scope.self = scope;
  vm.createContext(scope);
  vm.runInContext(workerScript(), scope);
  assert.equal(JSON.stringify(posted.shift()), JSON.stringify({ t: 'ready' }));
  const st = readState({ plant: 'msd', ctrl: 'pid', upar: { pct: { msd: { m: 15, k: 20 } } } }),
    r = analyze(st);
  (scope.onmessage as (e: { data: ToWorker }) => void)({
    data: structuredClone({ t: 'call', id: 7, name: 'paramMargins', args: [st, [r.K]] }) as ToWorker,
  });
  const m = posted.shift() as { t: string; id: number; value: number[] };
  assert.equal(m.t, 'value');
  assert.equal(m.id, 7);
  assert.ok(Math.abs(m.value[0] - WORK.paramMargins(st, [r.K])[0]!) < 1e-12);
  // the texts of the language of the page are taken (they post nothing), and a step of no run is an error
  const send = (d: ToWorker) => (scope.onmessage as (e: { data: ToWorker }) => void)({ data: structuredClone(d) });
  send({ t: 'lang', lang: 'ja', dict: { Stop: { ja: '中止' } } });
  assert.equal(posted.length, 0);
  send({ t: 'next', id: 99 });
  assert.equal(JSON.stringify(posted.shift()), JSON.stringify({ t: 'error', id: 99, message: 'no such run' }));
});
