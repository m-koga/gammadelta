// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The kinds of self-check exercise and their names =================
   The kinds of the menu Exercises under the headings of the topics (059-kinds.ts), in the order of the chapters of the
   textbooks. Each makes a problem from its number, small whole numbers chosen so that it is solved by hand, checks the
   entries and shows the steps of the solution (073–077). A new kind is an entry of QUIZ_NAMES, of QUIZZES (077) and of
   a topic (059); the type checker and tests/quiz.test.ts ask for them. */

// T: Sensitivity of a first-order loop
// T: Gain crossover and phase margin
// T: H∞ and H2 norms of a first-order system
// T: Resonance peak of a second-order system
// T: Singular values of a matrix
// T: Relative error of a dead time
// T: Nominal gain of an uncertain gain
// T: Small-gain theorem
// T: Kharitonov's theorem
// T: Bode's sensitivity integral
// T: Limit of an unstable zero
// T: Relative gain array
// T: Weight of the sensitivity
// T: Hankel singular value of a first-order controller
// T: Discretization by Tustin's method
// T: Stability margin of an uncertain gain
// T: An LMI of two variables
// T: Kalman filter of a first-order plant
// T: LQR of a first-order plant
// T: Discretization by the zero-order hold
// T: Gain limit of a sampled loop
/** The kinds of self-check exercise and their names */
export const QUIZ_NAMES = {
  sens1: 'Sensitivity of a first-order loop',
  margins: 'Gain crossover and phase margin',
  norm1: 'H∞ and H2 norms of a first-order system',
  peak2: 'Resonance peak of a second-order system',
  svd: 'Singular values of a matrix',
  delay: 'Relative error of a dead time',
  gainunc: 'Nominal gain of an uncertain gain',
  smallgain: 'Small-gain theorem',
  kharitonov: "Kharitonov's theorem",
  bode: "Bode's sensitivity integral",
  rhpzero: 'Limit of an unstable zero',
  rga: 'Relative gain array',
  ws: 'Weight of the sensitivity',
  hankel: 'Hankel singular value of a first-order controller',
  tustin: "Discretization by Tustin's method",
  // the second textbook (076-quiz-robust2.ts)
  mukm: 'Stability margin of an uncertain gain',
  lmischur: 'An LMI of two variables',
  kalman1: 'Kalman filter of a first-order plant',
  lqr1: 'LQR of a first-order plant',
  zoh: 'Discretization by the zero-order hold',
  sdgain: 'Gain limit of a sampled loop',
} as const;
export type QuizType = keyof typeof QUIZ_NAMES;
/** The kinds of self-check exercise ('none': no exercise) */
export const QUIZ_KINDS = ['none', ...(Object.keys(QUIZ_NAMES) as QuizType[])] as const;
export type QuizKind = 'none' | QuizType;
