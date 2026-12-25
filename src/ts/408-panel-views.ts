// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The views of the panels: one table they register in =================
   As LambdaPhi: every panel of the views has its drawing in a file of the views (430–439), which registers it here when
   the page loads (addView). update() and redraw() (440-update.ts) draw every panel (drawViews) without knowing each of
   them: a new panel is an entry of PANELS (057-panels.ts), its section #panel-<id> in src/index.html and an addView in
   the file of its drawing (tests/panels.test.ts checks the three). */
import { PANEL_IDS, type PanelId } from './057-panels.ts';
import type { State } from './060-state.ts';
import type { Result } from './090-analysis.ts';

/** The drawing of a panel from the results and the settings they come from */
type Draw = (r: Result, st: State) => void;
const VIEWS: Partial<Record<PanelId, Draw>> = {};

/** Registers the drawing of a panel (once, when its file loads) */
export function addView(id: PanelId, draw: Draw) {
  if (VIEWS[id]) throw new Error(`the view of ${id} is registered twice`);
  VIEWS[id] = draw;
}
/** Draws every panel, in the order of the page */
export function drawViews(r: Result, st: State) {
  for (const id of PANEL_IDS) VIEWS[id]?.(r, st);
}
/** The panels with no view registered (the tests check that there is none) */
export const missingViews = () => PANEL_IDS.filter(id => !VIEWS[id]);
