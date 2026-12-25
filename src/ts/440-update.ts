// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= update(): the results of S on the page =================
   Computes the results, draws the panels, shows or hides them, and saves the settings (localStorage). */
import { analyze, type Result } from './090-analysis.ts';
import { PANEL_IDS, S } from './060-state.ts';
import { $, hooks } from './400-dom.ts';
import { drawNorms, drawPanels, drawUncertainty, showResults } from './430-views.ts';
import { drawInterval, drawPerformance, drawRobust, drawSpecs } from './435-robust-views.ts';
import { drawHinf } from './437-hinf-views.ts';
import { drawMix } from './438-mix-views.ts';
import { drawCompare, drawHls } from './439-hls-views.ts';
import { drawImpl } from './436-impl-views.ts';
import { drawTask } from './434-task-views.ts';
import { drawBlock } from './433-block-view.ts';

/** The key under which the page keeps the settings */
export const STATE_KEY = 'gammadelta-settings';
/** The last results (null before the first) */
export let lastResult: Result | null = null;

/** Shows the panels chosen in S.panels */
export function applyPanels() {
  for (const id of PANEL_IDS) $(`panel-${id}`).hidden = !S.panels.includes(id);
}
/** Computes and shows the results of S */
export function update() {
  lastResult = analyze(S);
  applyPanels();
  drawPanels(lastResult);
  drawNorms(lastResult);
  drawUncertainty(lastResult);
  drawRobust(lastResult);
  drawPerformance(lastResult);
  drawInterval(lastResult);
  drawSpecs(lastResult);
  drawHinf(lastResult);
  drawMix(lastResult);
  drawHls(lastResult);
  drawCompare(lastResult);
  drawImpl(lastResult);
  drawTask(lastResult);
  drawBlock(S);
  showResults(lastResult);
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(S));
  } catch (e) {}
}
/** Draws the plots again (after a change of the size or of the language) */
export function redraw() {
  if (lastResult) {
    drawPanels(lastResult);
    drawNorms(lastResult);
    drawUncertainty(lastResult);
    drawRobust(lastResult);
    drawPerformance(lastResult);
    drawInterval(lastResult);
    drawSpecs(lastResult);
    drawHinf(lastResult);
    drawMix(lastResult);
    drawHls(lastResult);
    drawCompare(lastResult);
    drawImpl(lastResult);
    drawTask(lastResult);
    drawBlock(S);
    showResults(lastResult);
  }
}
hooks.update = update;
hooks.result = () => lastResult;
