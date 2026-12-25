// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= update(): the results of S on the page =================
   Computes the results, draws the panels, shows or hides them, and saves the settings (localStorage). */
import { analyze, type Result } from './090-analysis.ts';
import { PANEL_IDS } from './057-panels.ts';
import { S } from './060-state.ts';
import { $, hooks } from './400-dom.ts';
import { on } from './401-hooks.ts';
import { showCard } from './424-settings-cards.ts';
import { drawNorms, drawPanels, drawUncertainty, showResults } from './430-views.ts';
import { drawInterval, drawPerformance, drawRobust, drawSpecs } from './435-robust-views.ts';
import { drawHinf } from './437-hinf-views.ts';
import { drawMix } from './438-mix-views.ts';
import { drawCompare, drawHls } from './439-hls-views.ts';
import { drawImpl } from './436-impl-views.ts';
import { drawTask } from './434-task-views.ts';
import { drawSsCtrl, drawSsGen, drawSsPlant, drawTfCtrl, drawTfPlant } from './432-ss-views.ts';
import { drawBlock } from './433-block-view.ts';

/** The key under which the page keeps the settings */
export const STATE_KEY = 'gammadelta-settings';
/** The last results (null before the first) */
export let lastResult: Result | null = null;

/** Shows the section of the settings of S.card and the panels chosen in S.panels (the others have the class off) */
export function applyPanels() {
  showCard();
  for (const id of PANEL_IDS) $(`panel-${id}`).classList.toggle('off', !S.panels.includes(id));
}
// keeps the settings in the browser
function save() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(S));
  } catch (e) {}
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
  drawSsPlant(lastResult);
  drawSsGen(lastResult);
  drawTfPlant(lastResult);
  drawSsCtrl(lastResult);
  drawTfCtrl(lastResult);
  showResults(lastResult);
  save();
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
    drawSsPlant(lastResult);
    drawSsGen(lastResult);
    drawTfPlant(lastResult);
    drawSsCtrl(lastResult);
    drawTfCtrl(lastResult);
    drawTfPlant(lastResult);
    drawSsCtrl(lastResult);
    drawTfCtrl(lastResult);
    showResults(lastResult);
  }
}
hooks.update = update;
hooks.result = () => lastResult;
hooks.save = save;
// the panels shown, hidden, moved or resized: drawn again at their sizes
on('viewsChanged', redraw);
