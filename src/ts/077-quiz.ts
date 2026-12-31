// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Self-check exercises: the table of the kinds =================
   Every kind of 052-quiz-kinds.ts with its definition (074-quiz-loops.ts, 075-quiz-design.ts, 076-quiz-robust2.ts): the problem of an
   exercise from its number (the same number, the same problem), what is asked, the answers, the steps and the settings
   that put the problem in the simulator. A new kind is an entry of QUIZ_NAMES and of one of the three tables; the type
   checker asks for it here. */
import type { QuizType } from './052-quiz-kinds.ts';
import { PANEL_IDS, type PanelId } from './057-panels.ts';
import { defaultState, type State } from './060-state.ts';
import { uniformOf } from './072-signals.ts';
import type { QuizAnswer, QuizDef, QuizProblem } from './073-quiz-base.ts';
import { LOOP_QUIZZES } from './074-quiz-loops.ts';
import { DESIGN_QUIZZES } from './075-quiz-design.ts';
import { ROBUST2_QUIZZES } from './076-quiz-robust2.ts';

/** Every kind of self-check exercise with its definition */
export const QUIZZES = { ...LOOP_QUIZZES, ...DESIGN_QUIZZES, ...ROBUST2_QUIZZES } as Record<QuizType, QuizDef>;

/** The problem of exercise n of a kind (the same number always gives the same problem) */
export function quizProblem(kind: QuizType, n: number): QuizProblem {
  return QUIZZES[kind].make(uniformOf(Math.floor(Math.abs(n)) * QUIZZES[kind].seed + 7));
}
/** The true answers of a problem of a kind */
export const quizAnswers = (kind: QuizType, p: QuizProblem): QuizAnswer[] => QUIZZES[kind].answers(p);
/** The panels of a kind: its own and those where its answer is read, in the order of the page */
const quizPanels = (kind: QuizType): PanelId[] =>
  PANEL_IDS.filter(id => id === 'quiz' || id === QUIZZES[kind].panel || (QUIZZES[kind].also ?? []).includes(id));
/** The settings that put the problem in the simulator (the other settings at their defaults; the section of the
 *  settings and the exercise kept; only the panel of the exercise and those where its answer is read shown), and the
 *  panel with the answer */
export function quizSettings(kind: QuizType, n: number, st: State): { st: State; panel: PanelId } {
  const next = defaultState(),
    def = QUIZZES[kind];
  def.use(quizProblem(kind, n), next);
  Object.assign(next, {
    panels: quizPanels(kind),
    card: st.card,
    quiz: { ...st.quiz },
    task: { kind: 'none', n: st.task.n },
  });
  return { st: next, panel: def.panel };
}
