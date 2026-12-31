// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= update(): the results of S on the page =================
   Computes the results, draws the panels (each registered by its view: 408-panel-views.ts), shows or hides them, and saves the settings
   (localStorage), which loadSaved() reads back at start-up. */
import { analyze, type Result } from './090-analysis.ts';
import { PANEL_IDS } from './057-panels.ts';
import { S, setState } from './060-state.ts';
import { readState } from './061-read-state.ts';
import { $, hooks } from './400-dom.ts';
import { on } from './401-hooks.ts';
import { showCard } from './424-settings-cards.ts';
import { drawViews } from './408-panel-views.ts';

// the key under which the page keeps the settings
const STATE_KEY = 'gammadelta-settings';
/** The last results (null before the first) */
export let lastResult: Result | null = null;

/** Shows the section of the settings of S.card and the panels chosen in S.panels (the others have the class off) */
function applyPanels() {
  showCard();
  for (const id of PANEL_IDS) $(`panel-${id}`).classList.toggle('off', !S.panels.includes(id));
}
// keeps the settings in the browser
function save() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(S));
  } catch (e) {}
}
/** Puts the settings kept in the browser (their valid values) into S, if there are any */
export function loadSaved() {
  try {
    const sv = localStorage.getItem(STATE_KEY);
    if (sv) setState(readState(JSON.parse(sv)));
  } catch (e) {}
}
/** Computes and shows the results of S */
export function update() {
  lastResult = analyze(S);
  applyPanels();
  drawViews(lastResult, S);
  save();
}
/** Draws the plots again (after a change of the size or of the language) */
export function redraw() {
  if (lastResult) drawViews(lastResult, S);
}
hooks.update = update;
hooks.result = () => lastResult;
hooks.save = save;
// the panels shown, hidden, moved or resized: drawn again at their sizes
on('viewsChanged', redraw);
