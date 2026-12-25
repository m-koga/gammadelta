// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The layout of the panels (as LambdaPhi), the table of the panels, the settings of the panels and the sections, and
// the texts of the exported files
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANALYSIS_PANELS, FIRST_PANELS, PANEL_IDS, PLOT_PANELS } from '../src/ts/057-panels.ts';
import { defaultLayout, layoutOf, movePanel, moveUnder, presetLayout, stepPanel } from '../src/ts/058-layout.ts';
import { readState } from '../src/ts/060-state.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { genPlantOf } from '../src/ts/093-genplant.ts';
import { freqCSV, matricesText, stepCSV } from '../src/ts/095-export.ts';

test('the table of the panels: every panel in one menu (or the exercises), the block diagram at the top', () => {
  assert.equal(new Set([...PLOT_PANELS, ...ANALYSIS_PANELS, 'task']).size, PANEL_IDS.length);
  // the models (state space and transfer functions) and the set of plants in Plots to show
  assert.deepEqual(PLOT_PANELS.slice(-6), ['ssplant', 'tfplant', 'ssctrl', 'tfctrl', 'ssgen', 'unc']);
  assert.deepEqual(FIRST_PANELS, ['block', 'step', 'sens', 'loop', 'results']);
  assert.deepEqual(defaultLayout().rows[0], ['block']);
  assert.equal(defaultLayout().rows.length, PANEL_IDS.length);
});

test('moving panels, presets, panels under the settings, and a saved layout read back', () => {
  let l = movePanel(defaultLayout(), 'step', { row: 0 });
  assert.deepEqual(l.rows[0], ['block', 'step']);
  l = stepPanel(l, 'step', 'left');
  assert.deepEqual(l.rows[0], ['step', 'block']);
  const two = presetLayout(defaultLayout(), '2', ['block', 'step', 'sens', 'loop']);
  assert.deepEqual(two.rows.slice(0, 3), [['block'], ['step', 'sens'], ['loop']]);
  const shown = ['block', 'step'] as const;
  assert.deepEqual(moveUnder(defaultLayout(), 'step', 0, [...shown]).under, ['step']);
  // the last panel in the views stays there
  assert.deepEqual(moveUnder(defaultLayout(), 'block', 0, ['block']).under, []);
  const back = layoutOf(JSON.parse(JSON.stringify({ ...l, rows: [['step', 'nope', 'step']], heights: { step: 5 } })));
  assert.deepEqual(back.rows[0], ['step']);
  assert.equal(back.rows.length, PANEL_IDS.length);
  assert.deepEqual(back.heights, {});
});

test('the panels and the section of the settings in a saved or linked state', () => {
  assert.deepEqual(readState({ panels: 'all' }).panels, PANEL_IDS);
  assert.deepEqual(readState({ panels: ['results', 'x', 'block'] }).panels, ['block', 'results']);
  assert.equal(readState({ card: 'uncertainty' }).card, 'uncertainty');
  assert.equal(readState({ card: 'x' }).card, 'plant');
});

test('the exported files: the step response, the frequency responses, the plant and the controller', () => {
  const r = analyze(readState({ ctrl: 'pid' })),
    step = stepCSV(r)!.trim().split('\n');
  assert.equal(step[0], 't,y,u');
  assert.equal(step.length, r.step!.t.length + 1);
  const freq = freqCSV(r).split('\n');
  assert.equal(freq[0], 'omega_rad_s,G_dB,K_dB,L_dB,S_dB,T_dB,L_phase_deg');
  assert.equal(freq[1].split(',').length, 7);
  const m = matricesText(r, 'matlab'),
    py = matricesText(r, 'python');
  assert.match(m, /Ag = \[/);
  assert.match(m, /K = ss\(Ak, Bk, Ck, Dk\);/);
  assert.match(py, /import control as ct/);
  assert.match(py, /Ag = np\.array\(\[\[/);
  // with the generalized plant of the settings and the sizes of its parts
  const g = genPlantOf(readState({}), r)!,
    mp = matricesText(r, 'matlab', g.P),
    pp = matricesText(r, 'python', g.P);
  assert.match(mp, /P = ss\(Ap, Bp, Cp, Dp\);/);
  assert.match(mp, /nw = 1;\nnu = 1;\nnz = 3;\nny = 1;/);
  assert.match(pp, /P = ct\.ss\(Ap, Bp, Cp, Dp\)\n/);
  // a multivariable plant: every output in the step response
  const d = analyze(readState({ plant: 'distill', ctrl: 'decouple', tEnd: 50 }));
  assert.equal(stepCSV(d)!.split('\n')[0], 't,y1,y2,u1');
});
