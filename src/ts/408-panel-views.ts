// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The views of the panels: one table they register in =================
   As LambdaPhi: every panel of the views has its drawing in a file of the views (430–439), which registers it here when
   the page loads (addView), with the inputs of the panel if it has some: how they show the settings (build, called by
   buildSettings of 420-settings.ts) and how their changes go into the settings (init, once at start-up). update() and
   redraw() (440-update.ts) draw every panel (drawViews), the settings panel and the start-up do the rest, without
   knowing each of them: a new panel is an entry of PANELS (057-panels.ts), its section #panel-<id> in src/index.html and an addView in
   the file of its drawing (tests/panels.test.ts checks the three). */
import { PANEL_IDS, type PanelId } from './057-panels.ts';
import type { State } from './060-state.ts';
import type { Result } from './090-analysis.ts';

/** The view of a panel: its drawing from the results and the settings they come from; the values of its inputs
 *  written from the settings S (after a change of the language or of the whole state); the events of its inputs,
 *  which write into S and call update() (once, at start-up) */
interface PanelView {
  draw: (r: Result, st: State) => void;
  build?: () => void;
  init?: () => void;
}
const VIEWS: Partial<Record<PanelId, PanelView>> = {};

/** Registers the view of a panel (once, when its file loads) */
export function addView(id: PanelId, view: PanelView) {
  if (VIEWS[id]) throw new Error(`the view of ${id} is registered twice`);
  VIEWS[id] = view;
}
/** Draws every panel, in the order of the page */
export function drawViews(r: Result, st: State) {
  for (const id of PANEL_IDS) VIEWS[id]?.draw(r, st);
}
/** Writes the inputs of every panel from the settings */
export function buildViews() {
  for (const id of PANEL_IDS) VIEWS[id]?.build?.();
}
/** Sets up the inputs of every panel (once, at start-up) */
export function initViews() {
  for (const id of PANEL_IDS) VIEWS[id]?.init?.();
}
/** The panels with no view registered (the tests check that there is none) */
export const missingViews = () => PANEL_IDS.filter(id => !VIEWS[id]);
