// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The block diagram: the parts follow the settings, and the drawing has a part (that goes to its settings) for each
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagramOf, partsOf } from '../src/ts/094-block-diagram.ts';
import { readState } from '../src/ts/060-state.ts';

// the inputs of the settings the parts of a drawing go to
const goes = (svg: string) => [...svg.matchAll(/data-go="(\w+)"/g)].map(m => m[1]);

test('the default: the loop of the controller and the plant only', () => {
  const p = partsOf(readState({}));
  assert.deepEqual(
    { ctrl: p.ctrl, p: p.p, m: p.m, pre: p.pre, unc: p.unc, gerr: p.gerr, vary: p.vary, red: p.red, Ts: p.Ts },
    { ctrl: 'mixsyn', p: 1, m: 1, pre: 0, unc: 'none', gerr: 'none', vary: null, red: 0, Ts: 0 },
  );
  const d = diagramOf(p);
  assert.deepEqual(new Set(goes(d.svg)), new Set(['ctrlSel', 'plantSel']));
  assert.ok(d.w > 0 && d.h > 0 && d.svg.startsWith('<svg'));
});

test('every part the settings use is drawn, and the diagram gets longer with them', () => {
  const unc = { on: true, mode: 'mult', ranges: [{ key: 'JL', lo: 0.5, hi: 2 }], n: 5, delay: 0 },
    st = readState({
      ctrl: 'hinfls',
      pre: { wf: 5, order: 2 },
      unc,
      gerr: { on: true, where: 'input', e: [0.2] },
      vary: { on: true, key: 'JL', factors: [0.5, 2] },
      red: { order: 3 },
      disc: { Ts: 0.01, method: 'tustin' },
    }),
    p = partsOf(st),
    d = diagramOf(p);
  assert.equal(p.unc, 'mult');
  assert.deepEqual(p.vary, { sym: 'J_L', factors: [0.5, 2] });
  for (const id of ['preWf', 'ctrlSel', 'uncOn', 'gerrOn', 'plantSel', 'varyOn', 'redOrder', 'discTs'])
    assert.ok(goes(d.svg).includes(id), id);
  // K∞ then W₁, the uncertainty W_I Δ
  assert.ok(d.svg.indexOf('∞') < d.svg.indexOf('>1</tspan>'));
  assert.ok(d.svg.includes('W<tspan font-size="11" dy="4">I</tspan>'));
  assert.ok(d.w > diagramOf(partsOf(readState({}))).w);
  // an additive error is drawn after the plant with W_A
  assert.ok(diagramOf(partsOf(readState({ unc: { ...unc, mode: 'add' } }))).svg.includes('>A</tspan>'));
});

test('a multivariable plant: no uncertainty, the decoupler, the numbers of signals', () => {
  const p = partsOf(readState({ plant: 'distill', ctrl: 'decouple', unc: { on: true } }));
  assert.equal(p.p, 2);
  assert.equal(p.m, 2);
  assert.equal(p.unc, 'none');
  const svg = diagramOf(p).svg;
  assert.ok(svg.includes('G(0)'));
  assert.ok(svg.includes('2 signals'));
});
