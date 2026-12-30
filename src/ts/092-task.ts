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
     upole       an unstable first-order system with an actuator lag, its gain in a range (Chapters 6, 8)
     msd         a mass-spring-damper with its mass and its damping in ranges (Chapters 4, 8)
     digital     the two-inertia system with its load inertia and its stiffness in ranges, implemented digitally: the
                 controller of at most a given order (reduced if need be), its loop discretized by Tustin with the
                 period of the task stable for every plant of the set (the second textbook, Chapter 14)
   A new kind is an entry of TASKS. */
import { pid } from './050-models.ts';
import { plantSys } from './051-entered-plant.ts';
import { type TaskKind } from './059-kinds.ts';
import { defaultState, type State } from './060-state.ts';
import { uniformOf } from './072-signals.ts';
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
  /** the digital implementation: the largest order of the controller and the sampling period */
  impl?: { order: number; Ts: number };
}
interface TaskKindDef {
  name: string;
  goal: string;
  seed: number;
  /** the state of a task from its pseudo-random sequence (no controller), and the grid of PI gains searched (and of
   *  derivative gains with the time constant of their filter: a PID controller; none: 0) */
  make: (rnd: () => number) => {
    setup: State;
    vars: Record<string, number>;
    kp: number[];
    ki: number[];
    kd?: number[];
    tau?: number;
    impl?: { order: number; Ts: number };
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
  // the panels the task needs: the task, the responses of the output and the input, the verdicts and robust stability
  st.panels = ['task', 'step', 'input', 'specs', 'robust'];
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

// T: Robust stabilization of an unstable first-order system
// T: Stabilize the unstable first-order system (unstable pole p = {p}, an actuator lag of {T} s) and make its output follow a step reference for every plant of the set, with the gain from {lo} to {hi} times the nominal one. The overshoot, the settling time and the largest |u| of the worst plant must meet the specifications. Any controller may be used.
const UPOLE = {
  name: 'Robust stabilization of an unstable first-order system',
  goal: 'Stabilize the unstable first-order system (unstable pole p = {p}, an actuator lag of {T} s) and make its output follow a step reference for every plant of the set, with the gain from {lo} to {hi} times the nominal one. The overshoot, the settling time and the largest |u| of the worst plant must meet the specifications. Any controller may be used.',
};
// T: Robust position control of a mass-spring-damper
// T: Make the position of the mass-spring-damper follow a step reference for every plant of the set, with the mass from {mlo} to {mhi} times the nominal one and the damping from {clo} to {chi} times the nominal one. The overshoot, the settling time and the largest |u| of the worst plant must meet the specifications. Any controller may be used.
const MSD = {
  name: 'Robust position control of a mass-spring-damper',
  goal: 'Make the position of the mass-spring-damper follow a step reference for every plant of the set, with the mass from {mlo} to {mhi} times the nominal one and the damping from {clo} to {chi} times the nominal one. The overshoot, the settling time and the largest |u| of the worst plant must meet the specifications. Any controller may be used.',
};
// T: Robust digital control of a two-inertia system
// T: Make the motor speed of the two-inertia system follow a step reference for every plant of the set, with the load inertia J_L from {lo} to {hi} times the nominal one and the stiffness k within ±{kp} %, with a digital controller: its order at most {order} (reduce it if need be) and its loop, discretized by Tustin with the period {Ts} s, stable for every plant of the set. The overshoot, the settling time and the largest |u| of the worst plant must meet the specifications.
const DIGITAL = {
  name: 'Robust digital control of a two-inertia system',
  goal: 'Make the motor speed of the two-inertia system follow a step reference for every plant of the set, with the load inertia J_L from {lo} to {hi} times the nominal one and the stiffness k within ±{kp} %, with a digital controller: its order at most {order} (reduce it if need be) and its loop, discretized by Tustin with the period {Ts} s, stable for every plant of the set. The overshoot, the settling time and the largest |u| of the worst plant must meet the specifications.',
};
// one of a list, at random
const pickOf = <V>(rnd: () => number, xs: V[]): V => xs[Math.floor(xs.length * rnd())];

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
  upole: {
    ...UPOLE,
    seed: 37,
    make: rnd => {
      const K = sig2(0.5 + 1.5 * rnd()),
        p = sig2(0.5 + 1.5 * rnd()),
        T = pickOf(rnd, [0.02, 0.03, 0.05]),
        g = pickOf(rnd, [0.2, 0.3, 0.4]);
      return {
        setup: setupOf('upole', { K, p, T }, { ranges: [{ key: 'K', lo: 1 - g, hi: 1 + g }] }, sig2Up(6 / p)),
        vars: { p, T, lo: sig2(1 - g), hi: sig2(1 + g) },
        // the proportional gain above p/K (stable without the lag), the integral gain with p²/K
        kp: [2, 3, 4, 6, 8, 12].map(x => (x * p) / K),
        ki: [0.5, 1, 2, 4, 8].map(x => (x * p * p) / K),
      };
    },
  },
  digital: {
    ...DIGITAL,
    seed: 53,
    make: rnd => {
      const JM = sig2(0.005 + 0.015 * rnd()),
        JL = sig2(0.01 + 0.03 * rnd()),
        k = sig2(5 + 15 * rnd()),
        lo = pickOf(rnd, [0.5, 0.7]),
        hi = pickOf(rnd, [1.5, 2]),
        kp = pickOf(rnd, [10, 20]),
        order = pickOf(rnd, [2, 3]),
        Ts = pickOf(rnd, [0.005, 0.01]),
        J = JM + JL,
        setup = setupOf(
          'twoMotor',
          { JM, JL, k },
          {
            ranges: [
              { key: 'JL', lo, hi },
              { key: 'k', lo: 1 - kp / 100, hi: 1 + kp / 100 },
            ],
            n: 3,
          },
          2,
        );
      // with the panels of the reduction and of the digital implementation
      setup.panels.push('red', 'disc');
      return {
        setup,
        vars: { lo, hi, kp, order, Ts },
        kp: [0.1, 0.15, 0.2, 0.3, 0.4, 0.5].map(x => (x * J) / 0.03),
        ki: [0.5, 1, 2, 3, 5].map(x => (x * J) / 0.03),
        impl: { order, Ts },
      };
    },
  },
  msd: {
    ...MSD,
    seed: 41,
    make: rnd => {
      const m = sig2(0.5 + 1.5 * rnd()),
        c = sig2(0.2 + 0.8 * rnd()),
        k = sig2(1 + 4 * rnd()),
        mr = pickOf(rnd, [
          [0.8, 1.25],
          [0.7, 1.5],
        ]),
        cr = pickOf(rnd, [
          [0.5, 2],
          [0.7, 1.5],
        ]),
        wn = Math.sqrt(k / m);
      return {
        setup: setupOf(
          'msd',
          { m, c, k },
          {
            ranges: [
              { key: 'm', lo: mr[0], hi: mr[1] },
              { key: 'c', lo: cr[0], hi: cr[1] },
            ],
            n: 3,
          },
          sig2Up(15 / wn),
        ),
        vars: { mlo: mr[0], mhi: mr[1], clo: cr[0], chi: cr[1] },
        // a PID controller: the gains with the stiffness and the natural frequency
        kp: [0.5, 1, 2, 4].map(x => x * k),
        ki: [0.2, 0.5, 1, 2].map(x => x * k * wn),
        kd: [0.5, 1, 2].map(x => (x * k) / wn),
        tau: sig2(0.1 / wn),
      };
    },
  },
};

// the worst measures of a PI(D) controller over the plants of a set (Infinity when a loop is unstable)
function worstPI(plants: SS[], kp: number, ki: number, kd: number, tau: number, tEnd: number) {
  const K = pid({ kp, ki, kd, tau });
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
    { setup, vars, kp, ki, kd = [0], tau = 0.001, impl } = def.make(uniformOf(def.seed * 100003 + n * 7919)),
    params = setup.p[setup.plant],
    G = plantSys(setup),
    plantOf = (f: Record<string, number>) =>
      plantSys(setup, {
        ...params,
        ...Object.fromEntries(Object.entries(f).map(([k, x]) => [k, params[k] * x])),
      }),
    plants = setPlants(G, plantOf, setup.unc.ranges, setup.unc.n, setup.unc.delay);
  // the reference design: the PI(D) controller with the shortest worst settling time, among those whose worst
  // overshoot is at most 25 %
  let best = { kp: kp[0], ki: ki[0], kd: kd[0], ts: Infinity };
  for (const p of kp)
    for (const i of ki)
      for (const d of kd) {
        const w = worstPI(plants, p, i, d, tau, setup.tEnd);
        if (w.os <= 25 && w.ts < best.ts) best = { kp: p, ki: i, kd: d, ts: w.ts };
      }
  // the digital implementation: the period of the task for the sampled loops (Tustin)
  if (impl) setup.disc = { Ts: impl.Ts, method: 'tustin' };
  const reference = structuredClone(setup);
  reference.pid = { kp: sig2(best.kp), ki: sig2(best.ki), kd: sig2(best.kd), tau };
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
  const out: TaskDef = { kind, n, setup, reference, goal: def.goal, vars, specs, ...(impl ? { impl } : {}) };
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

/** The grade of the state of a task: whether its conditions are unchanged, the verdicts of the specifications and of
 *  the digital implementation (the order of the controller, the sampled loops of the set), and whether the task is met
 *  (null without a task) */
export function gradeTask(
  st: State,
  r: Result,
): {
  def: TaskDef;
  unchanged: boolean;
  pass: boolean;
  impl: { order: number; orderOk: boolean; stable: string; stableOk: boolean } | null;
} | null {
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
      st.tEnd === s.tEnd &&
      (!def.impl || (st.disc.Ts === s.disc.Ts && st.disc.method === s.disc.method));
  let impl = null;
  if (def.impl) {
    const d = r.disc,
      ok = !!d && d.stable && d.setStable === d.setCount;
    impl = {
      order: r.K.n,
      orderOk: r.K.n <= def.impl.order,
      stable: d ? `${d.setStable ?? 0} / ${d.setCount ?? 0}` : '—',
      stableOk: ok,
    };
  }
  const implOk = !impl || (impl.orderOk && impl.stableOk);
  return { def, unchanged, pass: unchanged && r.specs.all && !r.error && implOk, impl };
}
