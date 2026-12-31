// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Self-check exercises: what a kind is made of, and the checking of an entry =================
   A kind (052-quiz-kinds.ts) makes its problem from random numbers seeded by the number of the exercise (the same
   number, the same problem): the lines of its statement and its values. It says what is asked, gives the true answers
   with how close an entry must be, the steps of the solution, and the settings that put the problem in the simulator
   with the panel that shows its answer. The kinds: 074-quiz-loops.ts, 075-quiz-design.ts and 076-quiz-robust2.ts; their table: 077-quiz.ts.
   The texts are English keys of the dictionary with their values ({name}). */
import type { PanelId } from './057-panels.ts';
import type { State } from './060-state.ts';

/** A line of a statement, or a step of the solution: an English key of the dictionary with its values */
export interface QuizLine {
  t: string;
  v?: Record<string, string>;
}
/** A problem: the lines of its statement and the numbers it is made of */
export interface QuizProblem {
  lines: QuizLine[];
  x: Record<string, number>;
}
/** One answer: the label of its entry (an English key of the dictionary), its true value (a list: entered in any
 *  order, separated by commas) and how close an entry must be (abs: in its own unit, rel: relative) */
export interface QuizAnswer {
  label: string;
  v: number | number[];
  abs?: number;
  rel?: number;
}
/** A kind of exercise: its seed, its problem from random numbers, what is asked (an English key of the dictionary),
 *  its answers, the steps of the solution, and the settings and the panel that show the problem and its answer in the
 *  simulator */
export interface QuizDef {
  seed: number;
  make(r: () => number): QuizProblem;
  ask: string;
  answers(p: QuizProblem): QuizAnswer[];
  steps(p: QuizProblem): QuizLine[];
  use(p: QuizProblem, st: State): void;
  panel: PanelId;
  /** other panels where parts of the answer are read (shown with it) */
  also?: PanelId[];
}

/** A whole number from lo to hi, at random */
export const int = (r: () => number, lo: number, hi: number) => lo + Math.floor((hi - lo + 1) * r());
/** One of a list, at random */
export const pick = <V>(r: () => number, xs: readonly V[]): V =>
  xs[Math.min(xs.length - 1, Math.floor(xs.length * r()))];
/** A number as the statement and the steps write it: 4 significant digits, the minus sign − */
export const n4 = (x: number) => String(Number(x.toPrecision(4)) + 0).replace('-', '−');
/** The values of a line, written as numbers */
export const vals = (v: Record<string, number | string>): Record<string, string> =>
  Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === 'number' ? n4(x) : x]));
/** A line with its values */
export const line = (t: string, v: Record<string, number | string> = {}): QuizLine => ({ t, v: vals(v) });

/** A plant of the problem as an entered transfer function (its text: an expression in s, or a matrix of them) */
export function enteredTf(st: State, text: string) {
  st.plant = 'tf';
  st.entered = { ...st.entered, G: text };
}
/** A controller of the problem: the constant gain k (a PID controller with only its proportional term) */
export function gainController(st: State, k: number) {
  st.ctrl = 'pid';
  st.pid = { ...st.pid, kp: k, ki: 0, kd: 0 };
}
/** A controller of the problem: g/(s + a), as loop shaping with the gain g/a and a low-pass filter at a */
export function lagController(st: State, g: number, a: number) {
  st.ctrl = 'shape';
  st.shape = { ...st.shape, k: g / a, wi: 0, wm: 0, wn: 0, wf: a };
}

// an entry close to the true value
const close = (e: number, v: number, a: QuizAnswer) =>
  Math.abs(e - v) <= Math.max(a.abs ?? 0, (a.rel ?? 0) * Math.abs(v)) + 1e-12;
/** Whether an entry is right: one number, or a list in any order */
export function quizOk(a: QuizAnswer, entry: number[]): boolean {
  if (!Array.isArray(a.v)) return entry.length === 1 && close(entry[0], a.v, a);
  const want = [...a.v].sort((x, y) => x - y),
    got = [...entry].sort((x, y) => x - y);
  return want.length === got.length && want.every((v, i) => close(got[i], v, a));
}
/** An entry as numbers: empty → none; several separated by commas or spaces (null: not numbers) */
export function parseEntry(s: string): number[] | null {
  const t = s.trim();
  if (!t) return [];
  const v = t
    .split(/[,，、\s]+/)
    .filter(Boolean)
    .map(x => Number(x.replace(/[−–]/g, '-')));
  return v.every(x => Number.isFinite(x)) ? v : null;
}
