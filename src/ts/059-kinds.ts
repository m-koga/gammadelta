// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The kinds of the settings =================
   The lists the settings choose from (the kinds of controller with what each uses, the sections of the settings panel, the systems of the
   panel Norms and singular values, the kinds of design task) and the most items of their lists, apart from the
   settings themselves (060-state.ts), so that the files that only need a kind do not depend on the settings. */
import type { QuizType } from './052-quiz-kinds.ts';
/** The most parameters of the set of plants */
export const MAX_RANGES = 2;
/** The most factors of a varied parameter */
export const MAX_FACTORS = 8;
// T: Plant
// T: Uncertainty of the plant
// T: Variations of the plant (simulation)
// T: Controller
// T: Reference
// T: Disturbance
// T: Measurement noise
// T: Actuator saturation
// T: Design specifications
// T: Interval polynomial
// T: Uncertain parameters
/** The sections of the settings (the cards; one shown at a time, chosen in the menu System setup), in the order of
 *  the menu: their names, the headings of their sections in the page (a section of the page has data-card="key") */
export const CARD_NAMES = {
  plant: 'Plant',
  uncertainty: 'Uncertainty of the plant',
  simulation: 'Variations of the plant (simulation)',
  params: 'Uncertain parameters',
  controller: 'Controller',
  reference: 'Reference',
  disturbance: 'Disturbance',
  noise: 'Measurement noise',
  saturation: 'Actuator saturation',
  spec: 'Design specifications',
  interval: 'Interval polynomial',
} as const;
export type CardKey = keyof typeof CARD_NAMES;
export const CARD_KEYS = Object.keys(CARD_NAMES) as CardKey[];
// T: Plant G
// T: Loop L = GK
// T: Sensitivity S
// T: Complementary sensitivity T
// T: KS (r to u)
// T: Input sensitivity S_I = (I + KG)⁻¹
// T: Input complementary sensitivity T_I = KG(I + KG)⁻¹
/** The systems whose norms the panel Norms and singular values shows, with their names */
export const NORM_NAMES = {
  G: 'Plant G',
  L: 'Loop L = GK',
  S: 'Sensitivity S',
  T: 'Complementary sensitivity T',
  KS: 'KS (r to u)',
  SI: 'Input sensitivity S_I = (I + KG)⁻¹',
  TI: 'Input complementary sensitivity T_I = KG(I + KG)⁻¹',
};
export type NormSys = keyof typeof NORM_NAMES;
/** The kinds of design task (060 keeps the kind and number; 092 makes the task) */
export const TASK_KINDS = ['none', 'twoinertia', 'lagdelay', 'upole', 'msd', 'digital'] as const;
export type TaskKind = (typeof TASK_KINDS)[number];

// T: Sensitivity, norms and uncertainty
// T: Robust stability and performance
// T: Design and implementation
// T: μ and LMIs
// T: H2 control, LQG and sampled data
// T: Design tasks
/** The topics of the menu Exercises, in the order of the chapters of the textbooks: their headings */
export const TOPIC_NAMES = {
  basics: 'Sensitivity, norms and uncertainty',
  robust: 'Robust stability and performance',
  design: 'Design and implementation',
  mulmi: 'μ and LMIs',
  h2sd: 'H2 control, LQG and sampled data',
  task: 'Design tasks',
} as const;
/** The topics and their self-check exercises (052) or design tasks (092): each kind in exactly one topic
 *  (tests/quiz.test.ts) */
export const EXER_TOPICS: {
  topic: keyof typeof TOPIC_NAMES;
  quiz?: QuizType[];
  task?: Exclude<TaskKind, 'none'>[];
}[] = [
  // the first textbook: chapters 2 to 4, 5 to 7, 9 to 14
  { topic: 'basics', quiz: ['sens1', 'margins', 'norm1', 'peak2', 'svd', 'delay', 'gainunc'] },
  { topic: 'robust', quiz: ['smallgain', 'kharitonov', 'bode', 'rhpzero', 'rga'] },
  { topic: 'design', quiz: ['ws', 'hankel', 'tustin'] },
  // the second textbook: parts I and II, parts III and IV
  { topic: 'mulmi', quiz: ['mukm', 'lmischur'] },
  { topic: 'h2sd', quiz: ['kalman1', 'lqr1', 'zoh', 'sdgain'] },
  { topic: 'task', task: ['lagdelay', 'upole', 'msd', 'twoinertia', 'digital'] },
];
/** What the page knows of a kind of controller */
interface CtrlDef {
  /** its name in the menu of the card Controller */
  name: string;
  /** its shorter name in the block diagram */
  short: string;
  /** it uses the parameters of the PID */
  pid?: true;
  /** it uses the compensator of loop shaping (as itself, or as the shaping weight W₁ with w1) */
  shape?: true;
  /** the compensator is the shaping weight W₁ (with the choice to align it at low frequencies) */
  w1?: true;
  /** an H∞ design with its γ set as a factor of the optimal one (the label of the factor) */
  gamma?: string;
  /** designed with the weights of mixed sensitivity (else they only evaluate the performance) */
  weights?: true;
}
// T: PID controller
// T: H∞ mixed sensitivity
// T: Decoupler G(0)⁻¹ with PID
// T: Loop shaping (gain, PI, lead, notch, filter)
// T: H∞ loop shaping (Glover–McFarlane)
// T: Loop shaping
// T: H∞ loop shaping
/** The kinds of controller, in the order of their menu: a new kind is an entry here and its design in DESIGNS of
 *  082-controller.ts (the type of DESIGNS asks for it); its parameters and its block diagram, if new, in 050 and
 *  096 */
export const CONTROLLERS = {
  pid: { name: 'PID controller', short: 'PID controller', pid: true },
  mixsyn: { name: 'H∞ mixed sensitivity', short: 'H∞ mixed sensitivity', gamma: 'γ / γ_opt', weights: true },
  decouple: { name: 'Decoupler G(0)⁻¹ with PID', short: 'Decoupler G(0)⁻¹ with PID', pid: true },
  shape: { name: 'Loop shaping (gain, PI, lead, notch, filter)', short: 'Loop shaping', shape: true },
  hinfls: {
    name: 'H∞ loop shaping (Glover–McFarlane)',
    short: 'H∞ loop shaping',
    shape: true,
    w1: true,
    gamma: 'γ / γ_min',
  },
} satisfies Record<string, CtrlDef>;
export type CtrlKind = keyof typeof CONTROLLERS;
/** The kinds of controller, in the order of their menu */
export const CTRL_KINDS = Object.keys(CONTROLLERS) as CtrlKind[];
/** What the page knows of a kind of controller */
export const ctrlDef = (k: CtrlKind): CtrlDef => CONTROLLERS[k];
