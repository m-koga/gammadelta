// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The heavy computations of a panel, after the page is drawn =================
   Run after the page is drawn (in a worker, 411-worker.ts) so that the page answers at once: a result kept for the
   settings it was computed for (later), a long computation run one step at a time (stepLater); each is stopped by a
   button of the panel (busyLine), and computed again or goes on by another (stoppedLine). */
import { T } from './020-i18n.ts';
import { S, type State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { el, hooks } from './400-dom.ts';
import { isStopped, stopWork } from './411-worker.ts';

/** How long a computation waits after the page is asked to draw (ms): long enough for the page to be drawn first */
const AFTER_DRAW = 20;
/** The settings a panel's result depends on, as a key */
type KeyOf = (r: Result, st: State) => string;

/** A result of a panel computed after the page is drawn (in a worker: compute gives a promise of work, 411-worker.ts)
 *  and kept for the settings it was computed for (its key by keyOf): get gives it for the settings of a drawing, or
 *  undefined; run computes it once, after the page is drawn, unless the settings of the page have changed meanwhile
 *  (their drawing then asks for their own), and gives it to then. A second run for the same settings before the
 *  first is done does nothing; a run for other settings replaces it (the computation of its lane is stopped).
 *  stop stops the computation (its settings are then not computed again until again), running and stopped say so. */
export function later<V>(lane: string, keyOf: KeyOf) {
  let done: { key: string; v: V } | null = null,
    pending = '',
    stopped = '';
  return {
    get: (r: Result, st: State): V | undefined => (done?.key === keyOf(r, st) ? done.v : undefined),
    running: (r: Result, st: State) => pending !== '' && pending === keyOf(r, st),
    stopped: (r: Result, st: State) => stopped !== '' && stopped === keyOf(r, st),
    run(r: Result, st: State, compute: () => V | Promise<V>, then: (v: V) => void) {
      const key = keyOf(r, st);
      if (pending === key || stopped === key) return;
      pending = key;
      setTimeout(async () => {
        const now = hooks.result();
        if (pending !== key || !now || keyOf(now, S) !== key) return;
        let v: V;
        try {
          v = await compute();
        } catch (e) {
          if (pending === key) pending = '';
          if (isStopped(e)) return;
          throw e;
        }
        if (pending !== key) return;
        pending = '';
        done = { key, v };
        then(v);
      }, AFTER_DRAW);
    },
    stop() {
      if (!pending) return;
      stopped = pending;
      pending = '';
      stopWork(lane);
      hooks.update();
    },
    again() {
      stopped = '';
      hooks.update();
    },
  };
}

// the runs with a step being computed, and those stopped
const running = new WeakSet<object>(),
  halted = new WeakSet<object>();
/** Whether a step of a run of a panel is being computed (its drawing says so) */
export const isRunning = (run: object) => running.has(run);
/** Whether a run of a panel was stopped (its drawing says so, and computes no more steps of it until it goes on) */
export const isHalted = (run: object) => halted.has(run);
/** One step of a long computation of a panel (its run, an object) after the page is drawn, at most one step of a run
 *  at a time: job computes the step (in a worker: a promise, 411-worker.ts) and says whether another follows at once.
 *  The page is then drawn again (with the next step, if any, already running). A run that is no longer the panel's
 *  (current) or that was stopped computes nothing more. */
export function stepLater(run: object, job: () => boolean | Promise<boolean>, current: () => object | null) {
  if (running.has(run) || halted.has(run)) return;
  running.add(run);
  setTimeout(async () => {
    if (current() !== run) return void running.delete(run);
    let more: boolean;
    try {
      more = await job();
    } catch (e) {
      running.delete(run);
      if (isStopped(e)) return hooks.update();
      throw e;
    }
    running.delete(run);
    if (more && current() === run && !halted.has(run)) stepLater(run, job, current);
    hooks.update();
  }, AFTER_DRAW);
}
/** Stops the run of a panel: the computation of its lane now, and the steps after it */
export function haltSteps(run: object, lane: string) {
  halted.add(run);
  running.delete(run);
  stopWork(lane);
  hooks.update();
}
/** Lets a stopped run of a panel go on (its next step is asked for by its drawing) */
export function goOn(run: object) {
  halted.delete(run);
  hooks.update();
}

// T: Stop
// T: Stopped
// T: Compute again
// T: Continue
/** The line of a panel while it computes: a text and the button that stops it */
export function busyLine(text: string, stop: () => void): HTMLElement {
  const p = el('div', 'work-line'),
    b = el('button', 'btn work-stop', T('Stop'));
  b.type = 'button';
  b.addEventListener('click', stop);
  p.append(el('span', '', text), b);
  return p;
}
/** The line of a panel whose computation was stopped: a text and the button that computes again */
export function stoppedLine(again: () => void, text = T('Stopped'), button = T('Compute again')): HTMLElement {
  const p = el('div', 'work-line'),
    b = el('button', 'btn work-again', button);
  b.type = 'button';
  b.addEventListener('click', again);
  p.append(el('span', '', text), b);
  return p;
}
