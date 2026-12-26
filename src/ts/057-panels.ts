// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panels of the views: one table =================
   As LambdaPhi: every panel of the page is one entry of PANELS, in the order of the page (its section in src/index.html
   is #panel-<id>): its heading (the name its menu gives it), the menu that shows it (Plots to show or Analysis and
   design; the design task is shown by the menu Exercises), its smallest width, whether it is shown at first, and
   whether it is at the top of the first layout. The menus, the layout, the settings (S.panels) and the tests follow
   from the table. */

/** What the page knows of a panel */
interface PanelDef {
  /** its heading, and the name of its item in its menu */
  name: string;
  /** in the menu Analysis and design (else in Plots to show) */
  analysis?: true;
  /** the panel of the design task: in neither menu, shown by the menu Exercises */
  exercise?: true;
  /** the smallest width (px) */
  min: number;
  /** shown at first */
  first?: true;
  /** at the top of the first layout */
  top?: true;
}
// T: Design task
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
const PANELS = {
  task: { name: 'Design task', min: 320, exercise: true },
  block: { name: 'Block diagram', min: 300, first: true, top: true },
  step: { name: 'Time response of the output', min: 260, first: true },
  input: { name: 'Time response of the input', min: 260 },
  sens: { name: 'Bode diagram of the sensitivity and complementary sensitivity', min: 260, first: true },
  loop: { name: 'Bode diagram of the open loop', min: 260, first: true },
  nyquist: { name: 'Nyquist plot', min: 240 },
  ssplant: { name: 'State-space model of the plant', min: 300 },
  tfplant: { name: 'Transfer function of the plant', min: 300 },
  ssctrl: { name: 'State-space model of the controller', min: 300 },
  tfctrl: { name: 'Transfer function of the controller', min: 300 },
  tfst: { name: 'Transfer functions of S and T', min: 300 },
  tfweights: { name: 'Transfer functions of the weights', min: 300 },
  ssgen: { name: 'State-space model of the generalized plant', min: 320 },
  norms: { name: 'Norms and singular values', analysis: true, min: 300 },
  unc: { name: 'Set of plants and weight', min: 260 },
  robust: { name: 'Robust stability', analysis: true, min: 260 },
  perf: { name: 'Robust performance and the limits', analysis: true, min: 260 },
  interval: { name: "Interval polynomial and Kharitonov's theorem", analysis: true, min: 260 },
  specs: { name: 'Verdicts of the design specifications', analysis: true, min: 260 },
  hinf: { name: 'H∞ design', analysis: true, min: 260 },
  mix: { name: 'Mixed-sensitivity design', analysis: true, min: 260 },
  hls: { name: 'H∞ loop shaping', analysis: true, min: 260 },
  compare: { name: 'Comparison of designs', analysis: true, min: 320 },
  red: { name: 'Model reduction', analysis: true, min: 300 },
  disc: { name: 'Digital control', analysis: true, min: 300 },
  results: { name: 'Performance evaluation', analysis: true, min: 240, first: true },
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
/** The name of a panel (its heading and its item in its menu) */
export const panelName = (id: PanelId) => def(id).name;
/** The smallest width of a panel (px) */
export const minWidth = (id: PanelId) => def(id).min;
/** The rows of the first layout: the panels at the top first, then one panel a row in the order of the page */
export const firstRows = (): PanelId[][] =>
  [...PANEL_IDS.filter(id => def(id).top), ...PANEL_IDS.filter(id => !def(id).top)].map(id => [id]);
