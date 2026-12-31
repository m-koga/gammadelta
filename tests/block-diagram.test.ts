// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The block diagram: the parts follow the settings, and the drawing has a part (that goes to its settings) for each
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { partsOf } from '../src/ts/094-block-diagram.ts';
import { diagramOf } from '../src/ts/098-diagram.ts';
import { readState } from '../src/ts/061-read-state.ts';

// the inputs of the settings the parts of a drawing go to
const goes = (svg: string) => [...svg.matchAll(/data-go="(\w+)"/g)].map(m => m[1]);

test('the default: the loop of the controller and the plant only (no disturbance, no noise)', () => {
  const p = partsOf(readState({}));
  assert.deepEqual(
    {
      ctrl: p.ctrl,
      p: p.p,
      m: p.m,
      pre: p.pre,
      unc: p.unc,
      gerr: p.gerr,
      vary: p.vary,
      red: p.red,
      Ts: p.Ts,
      dist: p.dist,
      noise: p.noise,
    },
    {
      ctrl: 'mixsyn',
      p: 1,
      m: 1,
      pre: 0,
      unc: 'none',
      gerr: 'none',
      vary: null,
      red: 0,
      Ts: 0,
      dist: 'none',
      noise: false,
    },
  );
  const d = diagramOf(p);
  // (the reference r goes to its section too)
  assert.deepEqual(new Set(goes(d.svg)), new Set(['refKind', 'ctrlSel', 'plantSel']));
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
  // K∞ then the shaping weight W₁ with its elements (the gain), the uncertainty W_I Δ
  const kinf = d.svg.indexOf('K<tspan font-size="11" dy="4">∞</tspan>');
  assert.ok(kinf > 0 && kinf < d.svg.indexOf('>k<'));
  assert.ok(d.svg.includes('Shaping weight W₁'));
  assert.ok(d.svg.includes('W<tspan font-size="11" dy="4">I</tspan>'));
  assert.ok(d.w > diagramOf(partsOf(readState({}))).w);
  // an additive error is drawn after the plant with W_A
  assert.ok(diagramOf(partsOf(readState({ unc: { ...unc, mode: 'add' } }))).svg.includes('>A</tspan>'));
});

test('the plant block is named only "Plant", not by its example', () => {
  for (const plant of ['twoMotor', 'distill'])
    for (const mode of ['loop', 'plant'] as const) {
      const st = readState({ plant, block: { mode } }),
        svg = diagramOf(partsOf(st)).svg;
      assert.match(svg, />Plant</);
      assert.doesNotMatch(svg, /inertia|Distillation/);
    }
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

test('the structure of the controller: the terms of PID, the elements of loop shaping, the weights of mixed sensitivity', () => {
  const pid = diagramOf(partsOf(readState({ ctrl: 'pid', pid: { kp: 1, ki: 2, kd: 0.1, tau: 0.01 } }))).svg;
  for (const t of [
    'K<tspan font-size="11" dy="4">P',
    'K<tspan font-size="11" dy="4">I',
    'K<tspan font-size="11" dy="4">D',
    'τs + 1',
  ])
    assert.ok(pid.includes(t), t);
  assert.ok(pid.includes('K_P = 1, K_I = 2, K_D = 0.1, τ = 0.01'));
  // a PI controller: no derivative term
  assert.ok(!diagramOf(partsOf(readState({ ctrl: 'pid', pid: { kp: 1, ki: 2, kd: 0 } }))).svg.includes('τs + 1'));
  const shape = diagramOf(
    partsOf(readState({ ctrl: 'shape', shape: { k: 2, wi: 1, wm: 10, alpha: 4, wn: 30, zz: 0.05, zp: 0.7, wf: 100 } })),
  ).svg;
  for (const t of ['>Gain<', '>PI<', '>Lead<', '>Notch<', '>Filter<']) assert.ok(shape.includes(t), t);
  // only the elements used
  const bare = diagramOf(partsOf(readState({ ctrl: 'shape', shape: { k: 2, wi: 0, wm: 0, wn: 0, wf: 0 } }))).svg;
  for (const t of ['>PI<', '>Lead<', '>Notch<', '>Filter<']) assert.ok(!bare.includes(t), t);
  assert.ok(bare.includes('>Gain<') && bare.includes('>k = 2<'));
  const mix = diagramOf(partsOf(readState({}))).svg;
  for (const t of [
    'z<tspan font-size="11" dy="4">1',
    'z<tspan font-size="11" dy="4">2',
    'z<tspan font-size="11" dy="4">3',
    'ω_B = 5',
  ])
    assert.ok(mix.includes(t), t);
  // the decoupler: the PID terms, then G(0)⁻¹
  const dec = diagramOf(partsOf(readState({ plant: 'distill', ctrl: 'decouple' }))).svg;
  assert.ok(dec.indexOf('K<tspan font-size="11" dy="4">P') < dec.indexOf('G(0)<tspan'));
});

test('the generalized plant: mixed sensitivity (with the uncertainty of the set), and H∞ loop shaping', () => {
  const mix = diagramOf(partsOf(readState({ block: { mode: 'plant' } }))).svg;
  for (const t of [
    'Generalized plant P',
    'y = e',
    'z<tspan font-size="11" dy="4">1',
    'z<tspan font-size="11" dy="4">3',
    'F_l(P, K)',
  ])
    assert.ok(mix.includes(t), t);
  assert.ok(!mix.includes('>Δ<'));
  const unc = { on: true, mode: 'mult', ranges: [{ key: 'JL', lo: 0.5, hi: 2 }], n: 5, delay: 0 },
    withSet = diagramOf(partsOf(readState({ block: { mode: 'plant' }, ctrl: 'pid', unc }))).svg;
  for (const t of ['>Δ<', 'z<tspan font-size="11" dy="4">Δ', 'w<tspan font-size="11" dy="4">Δ', 'stroke="#fff"'])
    assert.ok(withSet.includes(t), t);
  assert.ok(withSet.includes('measures the weighted performance'));
  const ncf = diagramOf(partsOf(readState({ block: { mode: 'plant' }, ctrl: 'hinfls' }))).svg;
  for (const t of [
    'w<tspan font-size="11" dy="4">1',
    'w<tspan font-size="11" dy="4">2',
    'K<tspan font-size="11" dy="4">∞',
    'G_s = G W₁',
  ])
    assert.ok(ncf.includes(t), t);
  // the mode is kept in a link, and a wrong one read as the control system
  assert.equal(readState({ block: { mode: 'x' } }).block.mode, 'loop');
});

test('the disturbance and the noise: drawn when they are used, not at amplitude 0 or standard deviation 0', () => {
  const at = (o: object) => goes(diagramOf(partsOf(readState(o))).svg);
  assert.ok(at({ dist: { kind: 'step', where: 'input', amp: 0.5 } }).includes('distKind'));
  assert.ok(at({ dist: { kind: 'sine', where: 'output', amp: 1 } }).includes('distKind'));
  assert.ok(!at({ dist: { kind: 'step', amp: 0 } }).includes('distKind'));
  assert.ok(at({ noise: 0.1 }).includes('noiseSd'));
  assert.ok(!at({ noise: 0 }).includes('noiseSd'));
});

test('the saturation of the input: its block when it is on', () => {
  const at = (o: object) => goes(diagramOf(partsOf(readState(o))).svg);
  assert.ok(at({ sat: { on: true, max: 1 } }).includes('satOn'));
  assert.ok(!at({ sat: { on: false, max: 1 } }).includes('satOn'));
});
