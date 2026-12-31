// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panels of the views: one table =================
   As LambdaPhi: every panel of the page is one entry of PANELS, in the order of the page (its section in src/index.html
   is #panel-<id>): its heading (the name its menu gives it), the menu that shows it (Plots to show with its group, or
   Analysis and design with its topic; the design task is shown by the menu Exercises), its smallest width, whether it is shown at first, and
   whether it is at the top of the first layout. The menus, the layout, the settings (S.panels) and the tests follow
   from the table. */

/** What the page knows of a panel */
interface PanelDef {
  /** its heading, and the name of its item in its menu */
  name: string;
  /** its topic in the menu Analysis and design (else in Plots to show) */
  analysis?: AnalysisTopic;
  /** the panels of the exercises (a design task, a self-check exercise): in neither menu, shown by the menu Exercises */
  exercise?: true;
  /** its item in the menu Plots to show, without the words its group heads (else its name) */
  short?: string;
  /** its group in the menu Plots to show (a heading above the first panel of each group) */
  group?: PlotGroup;
  /** the smallest width (px) */
  min: number;
  /** shown at first */
  first?: true;
  /** at the top of the first layout */
  top?: true;
}
// T: Control system
// T: Plant
// T: Controller
// T: Sensitivity and complementary sensitivity
// T: Open loop
/** The groups of the menu Plots to show, in its order (their headings) */
export const PLOT_GROUPS = {
  system: 'Control system',
  plant: 'Plant',
  ctrl: 'Controller',
  st: 'Sensitivity and complementary sensitivity',
  open: 'Open loop',
} as const;
type PlotGroup = keyof typeof PLOT_GROUPS;
// T: Robustness analysis
// T: H∞ control
// T: Structured uncertainty and μ
// T: Linear matrix inequalities
// T: H2 control, LQG and LPV
// T: Model reduction and digital control
// T: Evaluation and comparison
/** The topics of the menu Analysis and design, in its order (their headings, numbered as those of Exercises): the
 *  analyses and designs of the first textbook, then those of the second, then the evaluation of the designs */
export const ANALYSIS_TOPICS = {
  robust: 'Robustness analysis',
  hinf: 'H∞ control',
  mu: 'Structured uncertainty and μ',
  lmi: 'Linear matrix inequalities',
  h2: 'H2 control, LQG and LPV',
  impl: 'Model reduction and digital control',
  eval: 'Evaluation and comparison',
} as const;
type AnalysisTopic = keyof typeof ANALYSIS_TOPICS;
// T: State-space model
// T: Transfer function
// T: Set and weight
// T: Bode diagram
// T: Transfer functions
// T: Design task
// T: Self-check exercise
// T: Block diagram
// T: State-space model of the plant
// T: Transfer function of the plant
// T: State-space model of the controller
// T: Transfer function of the controller
// T: Transfer functions of S and T
// T: Transfer functions of the weights
// T: State-space model of the generalized plant
// T: Bode diagram of the sensitivity and complementary sensitivity
// T: Bode diagram of the open loop
// T: Nyquist plot
// T: Time response of the output
// T: Time response of the input
// T: Norms and singular values
// T: Set of plants and weight
// T: Robust stability
// T: Robust performance and the limits
// T: Interval polynomial and Kharitonov's theorem
// T: Verdicts of the design specifications
// T: H∞ design
// T: Mixed-sensitivity design
// T: H∞ loop shaping
// T: Comparison of designs
// T: Model reduction
// T: Digital control
// T: Performance evaluation
// T: Structure of the uncertainty
// T: Parameter plane
// T: Structured singular value μ
// T: D–K iteration
// T: Linear matrix inequalities (LMI)
// T: Analysis with LMIs
// T: Design with LMIs
// T: H2 control and the Kalman filter
// T: LQG and loop transfer recovery
// T: Gain scheduling and LPV
// T: Controller reduction
// T: Sampled-data control
// T: Comparison of the robust designs
const PANELS = {
  task: { name: 'Design task', min: 320, exercise: true },
  quiz: { name: 'Self-check exercise', min: 300, exercise: true },
  block: { name: 'Block diagram', group: 'system', min: 300, first: true, top: true },
  step: { name: 'Time response of the output', group: 'system', min: 260, first: true },
  input: { name: 'Time response of the input', group: 'system', min: 260 },
  ssplant: { name: 'State-space model of the plant', short: 'State-space model', group: 'plant', min: 300 },
  tfplant: { name: 'Transfer function of the plant', short: 'Transfer function', group: 'plant', min: 300 },
  unc: { name: 'Set of plants and weight', short: 'Set and weight', group: 'plant', min: 260 },
  ssgen: { name: 'State-space model of the generalized plant', group: 'plant', min: 320 },
  ssctrl: { name: 'State-space model of the controller', short: 'State-space model', group: 'ctrl', min: 300 },
  tfctrl: { name: 'Transfer function of the controller', short: 'Transfer function', group: 'ctrl', min: 300 },
  sens: {
    name: 'Bode diagram of the sensitivity and complementary sensitivity',
    short: 'Bode diagram',
    group: 'st',
    min: 260,
    first: true,
  },
  tfst: { name: 'Transfer functions of S and T', short: 'Transfer functions', group: 'st', min: 300 },
  tfweights: { name: 'Transfer functions of the weights', group: 'st', min: 300 },
  loop: { name: 'Bode diagram of the open loop', group: 'open', min: 260, first: true },
  nyquist: { name: 'Nyquist plot', group: 'open', min: 240 },
  norms: { name: 'Norms and singular values', analysis: 'robust', min: 300 },
  robust: { name: 'Robust stability', analysis: 'robust', min: 260 },
  perf: { name: 'Robust performance and the limits', analysis: 'robust', min: 260 },
  hinf: { name: 'H∞ design', analysis: 'hinf', min: 260 },
  mix: { name: 'Mixed-sensitivity design', analysis: 'hinf', min: 260 },
  hls: { name: 'H∞ loop shaping', analysis: 'hinf', min: 260 },
  specs: { name: 'Verdicts of the design specifications', analysis: 'eval', min: 260 },
  results: { name: 'Performance evaluation', analysis: 'eval', min: 240, first: true },
  compare: { name: 'Comparison of designs', analysis: 'eval', min: 320 },
  red: { name: 'Model reduction', analysis: 'impl', min: 300 },
  disc: { name: 'Digital control', analysis: 'impl', min: 300 },
  interval: { name: "Interval polynomial and Kharitonov's theorem", analysis: 'robust', min: 260 },
  ulft: { name: 'Structure of the uncertainty', analysis: 'mu', min: 300 },
  uplane: { name: 'Parameter plane', analysis: 'mu', min: 280 },
  mu: { name: 'Structured singular value μ', analysis: 'mu', min: 300 },
  dk: { name: 'D–K iteration', analysis: 'mu', min: 320 },
  lmi: { name: 'Linear matrix inequalities (LMI)', analysis: 'lmi', min: 320 },
  lmian: { name: 'Analysis with LMIs', analysis: 'lmi', min: 320 },
  lmides: { name: 'Design with LMIs', analysis: 'lmi', min: 320 },
  h2kf: { name: 'H2 control and the Kalman filter', analysis: 'h2', min: 320 },
  lqg: { name: 'LQG and loop transfer recovery', analysis: 'h2', min: 320 },
  lpv: { name: 'Gain scheduling and LPV', analysis: 'h2', min: 320 },
  kred: { name: 'Controller reduction', analysis: 'impl', min: 320 },
  sdata: { name: 'Sampled-data control', analysis: 'impl', min: 320 },
  robcomp: { name: 'Comparison of the robust designs', analysis: 'eval', min: 320 },
} satisfies Record<string, PanelDef>;
export type PanelId = keyof typeof PANELS;
const def = (id: PanelId): PanelDef => PANELS[id];

/** The panels of the page, in their order */
export const PANEL_IDS = Object.keys(PANELS) as PanelId[];
/** The panels shown at first */
export const FIRST_PANELS = PANEL_IDS.filter(id => def(id).first);
/** The panels of the menu Analysis and design, in its order */
export const ANALYSIS_PANELS = PANEL_IDS.filter(id => def(id).analysis);
/** The panels of the menu Plots to show, in its order */
export const PLOT_PANELS = PANEL_IDS.filter(id => !def(id).analysis && !def(id).exercise);
// the panels of earlier versions: Reduction and implementation (before version 0.36) is now two panels
const OLD_PANELS: Record<string, PanelId[]> = { impl: ['red', 'disc'] };
/** A list of panels of a saved layout, the settings or a link, with the panels of earlier versions replaced */
export const renamedPanels = (list: unknown[]): unknown[] =>
  list.flatMap(x => (typeof x === 'string' && Object.hasOwn(OLD_PANELS, x) ? OLD_PANELS[x] : [x]));
/** The item of a panel in its menu: its name without the words of the heading of its group */
export const menuName = (id: PanelId) => def(id).short ?? def(id).name;
/** The topic of a panel in the menu Analysis and design */
export const analysisTopic = (id: PanelId) => def(id).analysis;
/** The group of a panel in the menu Plots to show */
export const plotGroup = (id: PanelId) => def(id).group;
/** The name of a panel (its heading and its item in its menu) */
export const panelName = (id: PanelId) => def(id).name;
/** The smallest width of a panel (px) */
export const minWidth = (id: PanelId) => def(id).min;
/** The rows of the first layout: the panels at the top first, then one panel a row in the order of the page */
export const firstRows = (): PanelId[][] =>
  [...PANEL_IDS.filter(id => def(id).top), ...PANEL_IDS.filter(id => !def(id).top)].map(id => [id]);
