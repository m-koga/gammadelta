// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The heavy computations in Web Workers =================
   The page runs the heavy computations of its panels (109-work.ts) by name in Web Workers, one worker for each lane
   (a panel), so that the page stays responsive while they run and a computation can be stopped at once: stopping, or
   a new call on the same lane, ends its worker (a new one is made for the next call). At most one computation fewer
   than the processors runs at once (one at least): the others wait for their turn, so the page keeps a processor. The script of the workers is
   put here by the build (109-work.ts bundled alone); they are told the language of the page and its texts. Where a
   worker cannot be made (or cannot start), the page computes on its own, after it is drawn, as before. */
import { I18N, LANG } from './020-i18n.ts';
import { WORK, type FromWorker, type ToWorker, type WorkName } from './109-work.ts';
import { on } from './401-hooks.ts';

// prettier-ignore
const WORKER_SRC = '@@WORKER@@' as string; // the build puts the script of the worker here (scripts/build.ts)

/** The error of a computation that was stopped (or replaced by a newer one on its lane) */
export class Stopped extends Error {
  constructor() {
    super('stopped');
  }
}
export const isStopped = (e: unknown): e is Stopped => e instanceof Stopped;

interface Pending {
  resolve: (v: { value: unknown; done?: boolean }) => void;
  reject: (e: Error) => void;
  // to compute it on the page instead, if the worker cannot start
  fallback: () => void;
}
interface Lane {
  worker: Worker;
  ready: boolean;
  pending: Map<number, Pending>;
  // the ids of its messages being computed (the others wait in the queue)
  computing: Set<number>;
}
const lanes = new Map<string, Lane>();
let url: string | null = null,
  // workers cannot be made here (or did not start): the page computes on its own
  noWorkers = typeof Worker === 'undefined',
  lastId = 0,
  // the messages being computed in all the workers
  busy = 0;
/** How many computations run at once: one processor is left to the page (so that it stays responsive) */
const AT_ONCE = Math.max(1, Math.min(4, (globalThis.navigator?.hardwareConcurrency ?? 2) - 1));
// the messages waiting for a free processor, in the order they were sent
const queue: { lane: string; post: () => void }[] = [];
// sends the messages waiting, as far as processors are free
function pump() {
  while (busy < AT_ONCE && queue.length) queue.shift()!.post();
}

/** The texts of the language of the page, for a worker */
function texts(): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  if (LANG === 'en') return out;
  for (const [k, v] of Object.entries(I18N)) {
    const t = v[LANG];
    if (t) out[k] = { [LANG]: t };
  }
  return out;
}
const langMessage = (): ToWorker => ({ t: 'lang', lang: LANG, dict: texts() });
on('languageChanged', () => {
  const m = langMessage();
  for (const l of lanes.values()) l.worker.postMessage(m);
});

// a new worker (a blob URL of the script, else a data URL), or null where none can be made
function makeWorker(): Worker | null {
  if (noWorkers) return null;
  try {
    url ??= URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
    return new Worker(url);
  } catch {
    try {
      return new Worker('data:text/javascript;charset=utf-8,' + encodeURIComponent(WORKER_SRC));
    } catch {
      noWorkers = true;
      return null;
    }
  }
}

// the worker of a lane, made when it is first needed
function laneOf(name: string): Lane | null {
  const had = lanes.get(name);
  if (had) return had;
  const worker = makeWorker();
  if (!worker) return null;
  const lane: Lane = { worker, ready: false, pending: new Map(), computing: new Set() };
  worker.onmessage = (e: MessageEvent<FromWorker>) => {
    const m = e.data;
    if (m.t === 'ready') return void (lane.ready = true);
    if (lane.computing.delete(m.id)) busy--;
    const p = lane.pending.get(m.id);
    lane.pending.delete(m.id);
    if (p) {
      if (m.t === 'error') p.reject(new Error(m.message));
      else p.resolve({ value: m.value, done: m.done });
    }
    pump();
  };
  // a worker that fails before it is ready: there are none here (the calls waiting are computed on the page)
  worker.onerror = e => {
    if (lane.ready) return;
    e.preventDefault();
    noWorkers = true;
    end(name, false);
    for (const p of lane.pending.values()) p.fallback();
  };
  worker.postMessage(langMessage());
  lanes.set(name, lane);
  return lane;
}

/** Ends the worker of a lane (its computations are stopped: they fail with Stopped, unless quiet) */
function end(name: string, fail = true) {
  const l = lanes.get(name);
  if (!l) return;
  lanes.delete(name);
  l.worker.terminate();
  busy -= l.computing.size;
  for (let i = queue.length - 1; i >= 0; i--) if (queue[i].lane === name) queue.splice(i, 1);
  if (fail) for (const p of l.pending.values()) p.reject(new Stopped());
  pump();
}

// the computations of the page itself (no workers), by lane: stopping one drops its result
const onPage = new Map<string, number>();

// posts a message to the lane's worker for the id; computes on the page where there is no worker
function send(
  lane: string,
  id: number,
  msg: ToWorker,
  local: () => { value: unknown; done?: boolean },
): Promise<{ value: unknown; done?: boolean }> {
  return new Promise((resolve, reject) => {
    const page = () => {
      onPage.set(lane, id);
      setTimeout(() => {
        if (onPage.get(lane) !== id) return reject(new Stopped());
        try {
          resolve(local());
        } catch (e) {
          reject(e instanceof Error ? e : new Error(String(e)));
        }
      }, 0);
    };
    const l = laneOf(lane);
    if (!l) return page();
    l.pending.set(id, { resolve, reject, fallback: page });
    queue.push({
      lane,
      post: () => {
        busy++;
        l.computing.add(id);
        try {
          l.worker.postMessage(msg);
        } catch {
          // data that cannot be sent to a worker: computed on the page
          busy--;
          l.computing.delete(id);
          l.pending.delete(id);
          page();
        }
      },
    });
    pump();
  });
}

/** Runs the computation name with the arguments on the lane (in its worker, kept for the next call), after stopping
 *  any other running on the lane; fails with Stopped if it is stopped */
export function work<N extends WorkName>(
  lane: string,
  name: N,
  ...args: Parameters<(typeof WORK)[N]>
): Promise<ReturnType<(typeof WORK)[N]>> {
  if (lanes.get(lane)?.pending.size) stopWork(lane);
  const id = ++lastId,
    f = WORK[name] as (...a: unknown[]) => unknown;
  return send(lane, id, { t: 'call', id, name, args }, () => ({ value: f(...args) })).then(
    r => r.value as ReturnType<(typeof WORK)[N]>,
  );
}

/** Runs the generator name with the arguments on the lane (in a new worker: any other run of the lane is stopped):
 *  next gives its next value, one at a time (and fails with Stopped if the lane is stopped) */
export function workSteps<N extends WorkName, V>(
  lane: string,
  name: N,
  ...args: Parameters<(typeof WORK)[N]>
): { next(): Promise<IteratorResult<V, void>> } {
  stopWork(lane);
  const id = ++lastId,
    f = WORK[name] as (...a: unknown[]) => Generator<V, void>;
  let gen: Generator<V, void> | null = null;
  const started = send(lane, id, { t: 'call', id, name, args }, () => {
    gen = f(...args);
    return { value: null };
  });
  return {
    next: () =>
      started.then(() =>
        send(lane, id, { t: 'next', id }, () => {
          gen ??= f(...args);
          const n = gen.next();
          return { value: n.value, done: !!n.done };
        }).then(r => (r.done ? { done: true, value: undefined } : { done: false, value: r.value as V })),
      ),
  };
}

/** Stops the computations of a lane (they fail with Stopped) */
export function stopWork(lane: string) {
  onPage.delete(lane);
  end(lane);
}

/** The number of the workers now running (for the tests) */
export const workerCount = () => lanes.size;
/** The number of the computations running or waiting in the workers (for the measures of time) */
export const workBusy = () => busy + queue.length;
