// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The layout of the panels (as LambdaPhi), the table of the panels, the settings of the panels and the sections, and
// the texts of the exported files
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARD_KEYS } from '../src/ts/059-kinds.ts';
import {
  ANALYSIS_PANELS,
  ANALYSIS_TOPICS,
  analysisTopic,
  FIRST_PANELS,
  menuName,
  PANEL_IDS,
  type PanelId,
  plotGroup,
  PLOT_PANELS,
} from '../src/ts/057-panels.ts';
import {
  canLeaveViews,
  defaultLayout,
  layoutOf,
  movePanel,
  moveUnder,
  presetLayout,
  resetBorder,
  resizeBorder,
  setFolded,
  setHeight,
  setSide,
  stepPanel,
  stepUnder,
  weightOf,
  wideSide,
} from '../src/ts/058-layout.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { genPlantOf } from '../src/ts/093-genplant.ts';
import { freqCSV, matricesText, stepCSV } from '../src/ts/095-export.ts';

test('the table of the panels: every panel in one menu (or the exercises), the block diagram at the top', () => {
  assert.equal(new Set([...PLOT_PANELS, ...ANALYSIS_PANELS, 'task', 'quiz']).size, PANEL_IDS.length);
  // Plots to show in its groups: the control system, the plant, the controller, S and T, the open loop
  assert.deepEqual(PLOT_PANELS, [
    'block',
    'step',
    'input',
    'ssplant',
    'tfplant',
    'unc',
    'ssgen',
    'ssctrl',
    'tfctrl',
    'sens',
    'tfst',
    'tfweights',
    'loop',
    'nyquist',
  ]);
  assert.deepEqual(
    PLOT_PANELS.map(id => plotGroup(id)),
    [
      'system',
      'system',
      'system',
      'plant',
      'plant',
      'plant',
      'plant',
      'ctrl',
      'ctrl',
      'st',
      'st',
      'st',
      'open',
      'open',
    ],
  );
  assert.ok(ANALYSIS_PANELS.every(id => !plotGroup(id)));
  // every panel of Analysis and design under a topic, and every topic with panels
  assert.ok(ANALYSIS_PANELS.every(id => analysisTopic(id) && !plotGroup(id)));
  for (const t of Object.keys(ANALYSIS_TOPICS))
    assert.ok(
      ANALYSIS_PANELS.some(id => analysisTopic(id) === t),
      t,
    );
  // the items of Plots to show without the words of the heading of their group
  assert.deepEqual(
    ['ssplant', 'tfplant', 'unc', 'ssgen', 'ssctrl', 'sens', 'tfst', 'tfweights', 'loop'].map(id =>
      menuName(id as PanelId),
    ),
    [
      'State-space model',
      'Transfer function',
      'Set and weight',
      'State-space model of the generalized plant',
      'State-space model',
      'Bode diagram',
      'Transfer functions',
      'Transfer functions of the weights',
      'Bode diagram of the open loop',
    ],
  );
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

test('the widths of two panels side by side: shared within their smallest widths, and back to equal shares', () => {
  const l = movePanel(defaultLayout(), 'sens', { row: 1 }),
    r = resizeBorder(l, 'step', 'sens', 0.7);
  assert.ok(Math.abs(weightOf(r, 'step') - 1.4) < 1e-12 && Math.abs(weightOf(r, 'sens') - 0.6) < 1e-12);
  // within the bounds lo–hi, and their shares when the bounds do not fit
  assert.ok(Math.abs(weightOf(resizeBorder(l, 'step', 'sens', 0.95, 0.2, 0.8), 'step') - 1.6) < 1e-12);
  assert.ok(Math.abs(weightOf(resizeBorder(l, 'step', 'sens', 0.5, 0.7, 0.4), 'step') - 2 * (0.7 / 1.3)) < 1e-12);
  // never below the smallest weight
  assert.ok(weightOf(resizeBorder(l, 'step', 'sens', 0), 'step') > 0);
  const back = resetBorder(r, 'step', 'sens');
  assert.deepEqual([weightOf(back, 'step'), weightOf(back, 'sens')], [1, 1]);
  // a panel moved into another row takes an equal share again
  assert.equal(weightOf(movePanel(r, 'step', { row: 0 }), 'step'), 1);
});

test('the height of a drawing, the settings folded and their width, within their limits', () => {
  const l = defaultLayout();
  assert.equal(setHeight(l, 'step', 300).heights.step, 300);
  assert.equal(setHeight(l, 'step', 10).heights.step, 120);
  assert.equal(setHeight(l, 'step', 1e5).heights.step, 1200);
  assert.equal(setHeight(setHeight(l, 'step', 300), 'step', null).heights.step, undefined);
  assert.equal(setFolded(l, false), l);
  assert.equal(setFolded(l, true).folded, true);
  assert.equal(setSide(l, 500).side, 500);
  assert.equal(setSide(l, 100).side, 260);
  assert.equal(setSide(l, 800, 600).side, 600);
  assert.equal(setSide(l, 0).side, 0);
  // the widened settings: half the window, at least 480 px, leaving room for the views
  assert.equal(wideSide(1400, 400), 700);
  assert.equal(wideSide(800, 400), 400);
  assert.equal(wideSide(2400, 400), 900);
});

test('the panels under the settings panel: moved up and down among those shown, back into the views', () => {
  const shown = ['block', 'step', 'sens', 'loop'] as const;
  let l = moveUnder(defaultLayout(), 'step', 0, [...shown]);
  l = moveUnder(l, 'sens', 5, [...shown]);
  assert.deepEqual(l.under, ['step', 'sens']);
  l = stepUnder(l, 'sens', 'up', [...shown]);
  assert.deepEqual(l.under, ['sens', 'step']);
  assert.equal(stepUnder(l, 'sens', 'up', [...shown]), l);
  l = stepUnder(l, 'sens', 'down', [...shown]);
  assert.deepEqual(l.under, ['step', 'sens']);
  assert.equal(moveUnder(l, 'loop', null, [...shown]), l);
  assert.deepEqual(moveUnder(l, 'step', null, [...shown]).under, ['sens']);
  // a panel moved in the views leaves the settings panel
  assert.deepEqual(movePanel(l, 'sens', { row: 0 }).under, ['step']);
  assert.ok(canLeaveViews(l, 'block', [...shown]));
  assert.ok(!canLeaveViews(defaultLayout(), 'block', ['block']));
  // a saved layout: weights and heights within their limits, the panels under the settings kept once each
  const saved = layoutOf({
    rows: [['step', 'sens']],
    weights: { step: 2, sens: 99 },
    heights: { step: 400 },
    side: 500,
    folded: true,
    under: ['loop', 'loop', 'nope'],
  });
  assert.deepEqual(
    [saved.weights, saved.heights, saved.side, saved.folded, saved.under],
    [{ step: 2 }, { step: 400 }, 500, true, ['loop']],
  );
});

test('the panels and the section of the settings in a saved or linked state', () => {
  assert.deepEqual(readState({ panels: 'all' }).panels, PANEL_IDS);
  assert.deepEqual(readState({ panels: ['results', 'x', 'block'] }).panels, ['block', 'results']);
  assert.equal(readState({ card: 'uncertainty' }).card, 'uncertainty');
  assert.equal(readState({ card: 'x' }).card, 'plant');
});

test('the exported files: the time response, the frequency responses, the plant and the controller', () => {
  const r = analyze(readState({ ctrl: 'pid' })),
    step = stepCSV(r)!.trim().split('\n');
  assert.equal(step[0], 't,r,y,u');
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
  assert.equal(stepCSV(d)!.split('\n')[0], 't,r,y1,y2,u1,u2');
});

test('the panel Reduction and implementation of earlier versions opens as Model reduction and Digital control', () => {
  const l = layoutOf({ rows: [['block'], ['impl', 'step']], weights: { impl: 2 }, under: ['impl'] });
  assert.deepEqual(l.rows[1], ['red', 'disc', 'step']);
  assert.equal(weightOf(l, 'red'), 2);
  assert.equal(weightOf(l, 'disc'), 2);
  assert.deepEqual(l.under, ['red', 'disc']);
  const st = readState({ panels: ['block', 'impl'] });
  assert.deepEqual(st.panels, ['block', 'red', 'disc']);
});

test('the menu System setup begins with the plant, its uncertainty and its variations, and ends with the interval polynomial', () => {
  assert.deepEqual(CARD_KEYS.slice(0, 3), ['plant', 'uncertainty', 'simulation']);
  assert.equal(CARD_KEYS.at(-1), 'interval');
});

test('the menu Analysis and design ends with the verdicts, the evaluation, the comparison, the reduction, digital control, the interval polynomial and μ', () => {
  assert.deepEqual(ANALYSIS_PANELS, [
    'norms',
    'robust',
    'perf',
    'hinf',
    'mix',
    'hls',
    'specs',
    'results',
    'compare',
    'red',
    'disc',
    'interval',
    'ulft',
    'uplane',
    'mu',
    'dk',
    'lmi',
    'lmian',
    'lmides',
    'h2kf',
    'lqg',
    'lpv',
    'kred',
    'sdata',
    'robcomp',
  ]);
});
