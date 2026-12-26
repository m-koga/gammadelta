// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Design tasks =================
   A task is a kind and a number: the number seeds the parameters of the plant and of its set (a pseudo-random
   sequence), so that each student can be given a task of their own and the same number always gives the same task.
   The specifications bound the overshoot, the settling time and the largest |u| of the step response of every plant
   of the set (the design specifications of 086). They are set from a reference design, a PI controller found by a
   search over a grid of gains, with some slack, so that every task can be met. Any controller may be used.
   Grading checks that the plant, its set, the specifications and the end time of the task are unchanged, and the
   verdicts of the specifications (the results of 090).
   The kinds:
     twoinertia  the two-inertia system (motor speed) with the load inertia in a range (Chapters 8, 12)
     lagdelay    a first-order lag with its gain in a range and a dead time (Chapters 4, 5)
   A new kind is an entry of TASKS. */
import { pid } from './050-models.ts';
import { plantSys } from './051-entered-plant.ts';
import { type TaskKind } from './059-kinds.ts';
import { defaultState, type State } from './060-state.ts';
import { loopStep } from './086-specs.ts';
import { setPlants } from './088-robust.ts';
import { type Result, analyze } from './090-analysis.ts';
import type { SS } from './034-ss.ts';

export type TaskType = Exclude<TaskKind, 'none'>;

/** A task: its kind and number, the state it starts from, its reference design, its goal and values, its
 *  specifications */
interface TaskDef {
  kind: TaskType;
  n: number;
  setup: State;
  reference: State;
  goal: string;
  vars: Record<string, number>;
  specs: { os: number; ts: number; umax: number };
}
interface TaskKindDef {
  name: string;
  goal: string;
  seed: number;
  /** the state of a task from its pseudo-random sequence (no controller), and the grid of PI gains searched */
  make: (rnd: () => number) => { setup: State; vars: Record<string, number>; kp: number[]; ki: number[] };
}

/** A uniform pseudo-random sequence in [0, 1) with a fixed seed (mulberry32) */
function uniformOf(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** x with 2 significant digits */
const sig2 = (x: number): number => Number(x.toPrecision(2));
/** The smallest number of 2 significant digits not below x (x > 0) */
function sig2Up(x: number): number {
  if (!(x > 0) || !Number.isFinite(x)) return x;
  const e = 10 ** (Math.floor(Math.log10(x)) - 1);
  return Number((Math.ceil(x / e - 1e-9) * e).toPrecision(12));
}

// the state of a task without a controller (K = 0): the plant, its set, the end time, the specifications filled later
function setupOf(
  plant: State['plant'],
  params: Record<string, number>,
  unc: Partial<State['unc']>,
  tEnd: number,
): State {
  const st = defaultState();
  st.plant = plant;
  st.p[plant] = { ...st.p[plant], ...params };
  st.unc = { ...st.unc, on: true, mode: 'mult', n: 5, delay: 0, ...unc };
  st.ctrl = 'pid';
  st.pid = { kp: 0, ki: 0, kd: 0, tau: 0.001 };
  st.tEnd = tEnd;
  st.panels = ['task', 'step', 'specs', 'robust'];
  return st;
}

// T: Robust speed control of a two-inertia system
// T: Make the motor speed of the two-inertia system follow a step reference for every plant of the set, with the load inertia J_L from {lo} to {hi} times the nominal one. The overshoot, the settling time and the largest |u| of the worst plant must meet the specifications. Any controller may be used.
const TWO = {
  name: 'Robust speed control of a two-inertia system',
  goal: 'Make the motor speed of the two-inertia system follow a step reference for every plant of the set, with the load inertia J_L from {lo} to {hi} times the nominal one. The overshoot, the settling time and the largest |u| of the worst plant must meet the specifications. Any controller may be used.',
};
// T: Robust control of a first-order lag with a dead time
// T: Make the output of the first-order lag follow a step reference for every plant of the set, with the gain from {lo} to {hi} times the nominal one and a dead time up to {th} s. The overshoot, the settling time and the largest |u| of the worst plant must meet the specifications. Any controller may be used.
const LAG = {
  name: 'Robust control of a first-order lag with a dead time',
  goal: 'Make the output of the first-order lag follow a step reference for every plant of the set, with the gain from {lo} to {hi} times the nominal one and a dead time up to {th} s. The overshoot, the settling time and the largest |u| of the worst plant must meet the specifications. Any controller may be used.',
};

/** The kinds of task */
export const TASKS: Record<TaskType, TaskKindDef> = {
  twoinertia: {
    ...TWO,
    seed: 11,
    make: rnd => {
      const JM = sig2(0.005 + 0.015 * rnd()),
        JL = sig2(0.01 + 0.03 * rnd()),
        k = sig2(5 + 15 * rnd()),
        lo = [0.5, 0.6, 0.7][Math.floor(3 * rnd())],
        hi = [1.5, 1.8, 2][Math.floor(3 * rnd())],
        J = JM + JL;
      return {
        setup: setupOf('twoMotor', { JM, JL, k }, { ranges: [{ key: 'JL', lo, hi }] }, 2),
        vars: { lo, hi },
        // the gains of the PI controller of chapter 8 scaled with the inertia
        kp: [0.1, 0.15, 0.2, 0.3, 0.4, 0.5].map(x => (x * J) / 0.03),
        ki: [0.5, 1, 2, 3, 5].map(x => (x * J) / 0.03),
      };
    },
  },
  lagdelay: {
    ...LAG,
    seed: 23,
    make: rnd => {
      const K = sig2(0.5 + 1.5 * rnd()),
        T = sig2(0.5 + 1.5 * rnd()),
        g = [0.1, 0.2, 0.3][Math.floor(3 * rnd())],
        th = sig2((0.05 + 0.25 * rnd()) * T);
      return {
        setup: setupOf('lag', { K, T }, { ranges: [{ key: 'K', lo: 1 - g, hi: 1 + g }], delay: th }, sig2Up(8 * T)),
        vars: { lo: sig2(1 - g), hi: sig2(1 + g), th },
        kp: [0.2, 0.4, 0.6, 0.8, 1.2, 1.6].map(x => x / K),
        ki: [0.3, 0.5, 0.8, 1.2, 1.6].map(x => x / (K * T)),
      };
    },
  },
};

// the worst measures of a PI controller over the plants of a set (Infinity when a loop is unstable)
function worstPI(plants: SS[], kp: number, ki: number, tEnd: number) {
  const K = pid({ kp, ki, kd: 0, tau: 0.001 });
  let os = 0,
    ts = 0,
    u = 0;
  for (const G of plants) {
    const m = loopStep(G, K, null, tEnd, 600).m;
    os = Math.max(os, m.overshoot);
    ts = Math.max(ts, m.settling);
    u = Math.max(u, m.umax);
  }
  return { os, ts, u };
}

const cache = new Map<string, TaskDef>();
/** The task of a kind and a number (1, 2, …) */
export function taskOf(kind: TaskType, n: number): TaskDef {
  const key = `${kind}:${n}`,
    hit = cache.get(key);
  if (hit) return hit;
  const def = TASKS[kind],
    { setup, vars, kp, ki } = def.make(uniformOf(def.seed * 100003 + n * 7919)),
    params = setup.p[setup.plant],
    G = plantSys(setup),
    plantOf = (f: Record<string, number>) =>
      plantSys(setup, {
        ...params,
        ...Object.fromEntries(Object.entries(f).map(([k, x]) => [k, params[k] * x])),
      }),
    plants = setPlants(G, plantOf, setup.unc.ranges, setup.unc.n, setup.unc.delay);
  // the reference design: the PI controller with the shortest worst settling time, among those whose worst overshoot
  // is at most 25 %
  let best = { kp: kp[0], ki: ki[0], ts: Infinity };
  for (const p of kp)
    for (const i of ki) {
      const w = worstPI(plants, p, i, setup.tEnd);
      if (w.os <= 25 && w.ts < best.ts) best = { kp: p, ki: i, ts: w.ts };
    }
  const reference = structuredClone(setup);
  reference.pid = { kp: sig2(best.kp), ki: sig2(best.ki), kd: 0, tau: 0.001 };
  // the specifications: the worst measures of the reference (as the page computes them) with some slack
  reference.spec = { os: 100, ts: 1e6, umax: 1e6, np: false, rs: false, rp: false, set: true };
  const r = analyze(reference),
    w = r.specs.set ?? r.specs.nominal,
    worst = (k: 'overshoot' | 'settling' | 'umax') => Math.max(r.specs.nominal[k], w[k]),
    specs = {
      os: sig2Up(Math.max(1.2 * worst('overshoot') + 2, 5)),
      ts: sig2Up(1.3 * worst('settling')),
      umax: sig2Up(1.25 * worst('umax')),
    };
  setup.spec = { os: specs.os, ts: specs.ts, umax: specs.umax, np: false, rs: false, rp: false, set: true };
  reference.spec = structuredClone(setup.spec);
  const out: TaskDef = { kind, n, setup, reference, goal: def.goal, vars, specs };
  cache.set(key, out);
  return out;
}

/** The state of a task to start from: the plant, its set and the specifications, no controller */
export function startTask(kind: TaskType, n: number): State {
  const st = structuredClone(taskOf(kind, n).setup);
  st.task = { kind, n };
  return st;
}
/** The state of the reference design of a task */
export function referenceDesign(kind: TaskType, n: number): State {
  const st = structuredClone(taskOf(kind, n).reference);
  st.task = { kind, n };
  return st;
}

/** The grade of the state of a task: whether its conditions are unchanged, the verdicts of the specifications, and
 *  whether the task is met (null without a task) */
export function gradeTask(st: State, r: Result): { def: TaskDef; unchanged: boolean; pass: boolean } | null {
  if (st.task.kind === 'none') return null;
  const def = taskOf(st.task.kind, st.task.n),
    s = def.setup,
    same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b),
    unchanged =
      st.plant === s.plant &&
      same(st.p[st.plant], s.p[s.plant]) &&
      st.unc.on &&
      same(st.unc.ranges, s.unc.ranges) &&
      st.unc.n === s.unc.n &&
      st.unc.delay === s.unc.delay &&
      same(st.spec, s.spec) &&
      st.tEnd === s.tEnd;
  return { def, unchanged, pass: unchanged && r.specs.all && !r.error };
}
