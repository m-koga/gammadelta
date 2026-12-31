// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The self-check exercises: every kind in exactly one topic and in the dictionary, the same number gives the same
// problem, the answers agree with what the simulator computes for the settings of Try it in the simulator, and the
// checking of an entry
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUIZ_NAMES, type QuizType } from '../src/ts/052-quiz-kinds.ts';
import { EXER_TOPICS } from '../src/ts/059-kinds.ts';
import { S } from '../src/ts/060-state.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { parseEntry, quizOk } from '../src/ts/073-quiz-base.ts';
import { QUIZZES, quizProblem, quizSettings } from '../src/ts/077-quiz.ts';
import { analyze, type Result } from '../src/ts/090-analysis.ts';
import { plantSys } from '../src/ts/051-entered-plant.ts';
import { lmiSolve } from '../src/ts/055-lmi-plane.ts';
import type { State } from '../src/ts/060-state.ts';
import { muPanel, ustructure, type UStructure } from '../src/ts/099-structured.ts';
import { h2Panel, lqrGain } from '../src/ts/102-h2-kalman.ts';
import { settingsLoops } from '../src/ts/103-lqg-ltr.ts';

const KINDS = Object.keys(QUIZ_NAMES) as QuizType[];
// the true answers of a problem as single numbers
const values = (kind: QuizType, n: number) =>
  QUIZZES[kind].answers(quizProblem(kind, n)).map(a => (Array.isArray(a.v) ? a.v[0] : a.v));
const near = (x: number, y: number, rel = 0.01) => Math.abs(x - y) <= rel * Math.max(1, Math.abs(y));

test('every kind of self-check exercise has a definition, a name and exactly one topic', () => {
  assert.deepEqual(Object.keys(QUIZZES).sort(), [...KINDS].sort());
  const inTopics = EXER_TOPICS.flatMap(t => t.quiz ?? []);
  assert.deepEqual([...inTopics].sort(), [...KINDS].sort());
  assert.equal(new Set(inTopics).size, inTopics.length);
});

test('the same number gives the same problem, other numbers other problems; every answer is finite', () => {
  for (const kind of KINDS) {
    assert.deepEqual(quizProblem(kind, 5), quizProblem(kind, 5), kind);
    const seen = new Set<string>();
    for (let n = 1; n <= 30; n++) {
      const p = quizProblem(kind, n);
      seen.add(JSON.stringify(p.x));
      for (const v of values(kind, n)) assert.ok(Number.isFinite(v), `${kind} ${n}`);
      assert.ok(QUIZZES[kind].steps(p).length >= 2, kind);
    }
    assert.ok(seen.size >= 5, `${kind}: few problems`);
  }
});

// what the simulator shows for each kind, in the order of its answers (NaN: not shown by the simulator): from the
// results, or as the panel of the kind computes it from the settings
const SHOWN: Record<QuizType, (r: Result, st: State) => number[]> = {
  sens1: r => [r.step!.r.at(-1)! - r.step!.y.at(-1)!, NaN, r.norms.S],
  margins: r => [r.margins!.wgc, r.margins!.pm],
  norm1: r => [r.norm.hinf, r.norm.h2],
  peak2: r => [r.norm.hinf, r.norm.hinfFreq],
  svd: r => [r.norm.svd.s[0], r.norm.svd.s[1], r.norm.svd.s[0] / r.norm.svd.s[1]],
  delay: () => [NaN, NaN, NaN],
  gainunc: r => [NaN, Math.max(...r.unc!.envelope)],
  smallgain: r => [r.robust!.peak, r.robust!.robust ? 1 : 0, NaN],
  kharitonov: r => {
    assert.ok(!('error' in r.interval));
    return [r.interval.stable.filter(Boolean).length, r.interval.robust ? 1 : 0];
  },
  bode: r => [NaN, r.perf!.integral.formula!],
  rhpzero: r => [r.perf!.boundS!, NaN],
  rga: r => [r.norm.rga!.re[0][0], r.norm.rga!.re[0][1], NaN],
  ws: r => [r.gain.invWS[0], NaN, NaN],
  hankel: r => [r.red!.hsv[0], NaN],
  tustin: r => [r.disc!.Kd.A[0][0], NaN],
  mukm: (r, st) => {
    const d = muPanel(st, ustructure(st, r.K) as UStructure, r.K, r.w[0], r.w[r.w.length - 1]);
    return [d.mu.margin.margin, d.worst.K];
  },
  lmischur: (_r, st) => {
    const s = lmiSolve(st.lmi);
    return [s.x[0], s.x[1], s.cost];
  },
  kalman1: (_r, st) => {
    const k = h2Panel(plantSys(st), st.h2kf)!.kal;
    return [k.P[0][0], k.L[0][0], k.poles[0].re];
  },
  lqr1: (_r, st) => {
    const g = lqrGain(plantSys(st), st.h2kf.rho)!;
    return [g.K[0][0], g.poles[0].re, settingsLoops(st)!.lqr.m.pm];
  },
  zoh: r => [r.disc!.Kd.A[0][0], r.disc!.Kd.B[0][0] * r.disc!.Kd.C[0][0]],
  // the panel shows the spectral radius |z| of the loop
  sdgain: r => [r.disc!.rho, NaN],
};

test('the answers agree with the simulator for the settings of Try it in the simulator', () => {
  for (const kind of KINDS)
    for (const n of [1, 2, 3, 4]) {
      const { st, panel } = quizSettings(kind, n, S);
      // only the panel of the exercise and those where its answer is read
      assert.ok(st.panels.includes(panel) && st.panels.includes('quiz'), kind);
      assert.ok(st.panels.length <= 4, `${kind}: ${st.panels}`);
      const st1 = readState(JSON.parse(JSON.stringify(st))),
        r = analyze(st1),
        // (the gain limit of a sampled loop: the panel shows |z|)
        want = values(kind, n).map((v, i) => (kind === 'sdgain' && i === 0 ? Math.abs(v) : v)),
        got = SHOWN[kind](r, st1);
      assert.equal(got.length, want.length, kind);
      got.forEach((g, i) => {
        if (!Number.isNaN(g)) assert.ok(near(g, want[i], 0.02), `${kind} ${n} answer ${i}: ${g} vs ${want[i]}`);
      });
    }
});

test('an entry: numbers separated by commas or spaces, the minus sign −, a tolerance', () => {
  assert.deepEqual(parseEntry(' 1, −2  3 '), [1, -2, 3]);
  assert.deepEqual(parseEntry(''), []);
  assert.equal(parseEntry('a'), null);
  assert.ok(quizOk({ label: '', v: 2, rel: 0.01 }, [2.01]));
  assert.ok(!quizOk({ label: '', v: 2, rel: 0.01 }, [2.1]));
  assert.ok(quizOk({ label: '', v: [1, 2], abs: 0.01 }, [2, 1]));
  assert.ok(!quizOk({ label: '', v: 1, abs: 0 }, [1, 2]));
});
