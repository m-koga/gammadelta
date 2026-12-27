// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* Every item of the tables of kinds works, so that an item added to a table is checked at once: each kind of
   controller (CONTROLLERS of 059-kinds.ts) on each example plant, with its design, its loop and its block diagram. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODELS, statesOf } from '../src/ts/050-models.ts';
import { CTRL_KINDS, ctrlDef } from '../src/ts/059-kinds.ts';
import { defaultState } from '../src/ts/060-state.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { partsOf } from '../src/ts/094-block-diagram.ts';
import { diagramOf } from '../src/ts/098-diagram.ts';
import { plantSketch } from '../src/ts/415-plant-sketch.ts';

test('every kind of controller is designed for every example plant, and drawn with its name', () => {
  for (const plant of Object.keys(MODELS) as (keyof typeof MODELS)[])
    for (const ctrl of CTRL_KINDS) {
      const st = { ...defaultState(), plant, ctrl },
        r = analyze(st),
        at = `${ctrl} on ${plant}`;
      // a design may fail (as the decoupler on a plant with G(0) singular), but says why and leaves K = 0
      if (r.error) assert.equal(typeof r.error, 'string', at);
      assert.equal(r.K.p, r.G.m, at);
      assert.ok(r.K.D.flat().every(Number.isFinite), at);
      assert.ok(diagramOf(partsOf(st)).svg.includes(ctrlDef(ctrl).short), at);
    }
});

test('the kinds of controller say what they use consistently', () => {
  for (const k of CTRL_KINDS) {
    const d = ctrlDef(k);
    // the shaping weight W₁ is the compensator of loop shaping
    if (d.w1) assert.ok(d.shape, k);
    // the weights design only an H∞ controller
    if (d.weights) assert.ok(d.gamma, k);
  }
});

test('every example plant has a sketch in the card Plant, and an entered plant none', () => {
  for (const k of Object.keys(MODELS)) assert.match(plantSketch(k), /^<svg[\s\S]*<\/svg>$/, k);
  assert.equal(plantSketch('tf'), '');
  assert.equal(plantSketch('ss'), '');
});

// the default parameters of an example plant
const defaultsOf = (k: string) => Object.fromEntries(MODELS[k as keyof typeof MODELS].params.map(p => [p.key, p.def]));

test('the states of every physical model: one for each state of its state-space model, with a name and a unit', () => {
  for (const k of Object.keys(MODELS)) {
    const states = statesOf(k);
    if (!states.length) continue;
    assert.equal(states.length, MODELS[k as keyof typeof MODELS].sys(defaultsOf(k)).n, k);
    for (const s of states) assert.ok(s.sym && s.name && typeof s.unit === 'string', k);
  }
  assert.deepEqual(statesOf('tf'), []);
});

test('the parameters of every physical model have their units, those of the other examples none', () => {
  for (const [k, m] of Object.entries(MODELS))
    for (const p of m.params as { key: string; unit?: string }[])
      assert.equal(typeof p.unit === 'string', statesOf(k).length > 0, `${k} ${p.key}`);
});
