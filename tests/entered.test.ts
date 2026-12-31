// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The plant entered as a state-space model or as transfer functions in s: reading the texts, their errors, the plant
// of the settings, and the results of every kind of controller for it
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freq } from '../src/ts/034-ss.ts';
import { evalRational, lowestTerms, type Rational } from '../src/ts/041-rational.ts';
import { MODELS } from '../src/ts/050-models.ts';
import { ENTERED_DEFAULTS, enteredPlant, MAX_CHANNELS, MAX_STATES, plantSys } from '../src/ts/051-entered-plant.ts';
import { CTRL_KINDS } from '../src/ts/059-kinds.ts';
import { defaultState } from '../src/ts/060-state.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { analyze } from '../src/ts/090-analysis.ts';

const ratio = (t: string): Rational => lowestTerms(evalRational(t));
const near = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-9);

test('an expression in s as a ratio in its lowest terms', () => {
  const cases: [string, number[], number[]][] = [
    ['10/(s^2 + 2 s + 10)', [10], [1, 2, 10]],
    // a product without * binds closer than /
    ['1/(s + 1)(s + 2)', [1], [1, 3, 2]],
    ['2s + 1', [2, 1], [1]],
    ['s(0.5 s + 1)/(s + 3)^2', [0.5, 1, 0], [1, 6, 9]],
    // common roots cancelled, the denominator monic
    ['(s^2 + 3 s + 2)/(2 s^2 + 8 s + 6)', [0.5, 1], [1, 3]],
    ['(s + 1)/(s + 1)', [1], [1]],
    ['(s^2 + 1)/(s^2 + 1)/(s + 4)', [1], [1, 4]],
    ['-3', [-3], [1]],
    ['1/s - 1/(s + 1)', [1], [1, 1, 0]],
  ];
  for (const [t, num, den] of cases) {
    const r = ratio(t);
    assert.ok(near(r.num, num) && near(r.den, den), `${t}: ${JSON.stringify(r)}`);
  }
  for (const [t, msg] of [
    ['1/(s +', 'Cannot read'],
    ['x + 1', 'Unknown name'],
    ['s^0.5', 'integer'],
    ['1/(s - s)', 'division by zero'],
  ])
    assert.throws(() => evalRational(t), new RegExp(msg), t);
});

test('the entered plants and the errors of their texts', () => {
  // the two defaults are the same system
  const a = enteredPlant('ss', ENTERED_DEFAULTS).G!,
    b = enteredPlant('tf', ENTERED_DEFAULTS).G!;
  for (const w of [0.1, 1, 3.2, 10]) {
    const fa = freq(a, w),
      fb = freq(b, w);
    assert.ok(Math.hypot(fa.re[0][0] - fb.re[0][0], fa.im[0][0] - fb.im[0][0]) < 1e-12, `ω = ${w}`);
  }
  // a 2 × 2 matrix of transfer functions: one state for each first-order entry
  const G = enteredPlant('tf', {
    ...ENTERED_DEFAULTS,
    G: '[12.8/(16.7 s + 1), -18.9/(21 s + 1); 6.6/(10.9 s + 1), -19.4/(14.4 s + 1)]',
  }).G!;
  assert.deepEqual([G.n, G.m, G.p], [4, 2, 2]);
  assert.ok(Math.abs(freq(G, 0).re[0][1] + 18.9) < 1e-9);
  const err = (kind: 'ss' | 'tf', t: Partial<typeof ENTERED_DEFAULTS>) =>
    Object.fromEntries(
      Object.entries(enteredPlant(kind, { ...ENTERED_DEFAULTS, ...t }).errors).map(([k, e]) => [k, e.message]),
    );
  assert.deepEqual(err('ss', { A: '[1 2 3; 4 5 6]' }), { A: 'A must be a square matrix' });
  assert.deepEqual(err('ss', { B: '[1 0]' }), { B: 'B must have {n} rows (the number of states)' });
  assert.deepEqual(err('ss', { C: '[1 0 0]' }), { C: 'C must have {n} columns (the number of states)' });
  assert.deepEqual(err('ss', { D: '[0 0]' }), { D: 'D must be {p} × {m} (outputs × inputs)' });
  assert.deepEqual(err('ss', { C: '[1 0; 0 1]', D: '' }), { C: 'The plant must have as many outputs as inputs ({m})' });
  assert.deepEqual(err('ss', { A: `[${'1 '.repeat(MAX_STATES + 1)}]` }), { A: 'A must be a square matrix' });
  assert.deepEqual(err('tf', { G: '[1/(s + 1), 2/(s + 1)]' }), {
    G: 'The plant must have as many outputs as inputs ({m})',
  });
  assert.deepEqual(err('tf', { G: '(s^2 + 1)/(s + 1)' }), {
    G: 'Each entry must be proper (the numerator of no higher degree than the denominator)',
  });
  const big = Array.from({ length: MAX_CHANNELS + 1 }, () =>
    Array(MAX_CHANNELS + 1)
      .fill('1/(s + 1)')
      .join(', '),
  );
  assert.deepEqual(err('tf', { G: big.join('; ') }), { G: 'At most {max} inputs and outputs' });
});

test('the plant of the settings, and the texts of a saved state kept only when valid', () => {
  const st = defaultState();
  assert.deepEqual(plantSys(st), MODELS.twoMotor.sys(st.p.twoMotor));
  const linked = readState({ plant: 'tf', entered: { G: '1/(s + 1)^2', A: '[1 2]' } });
  assert.equal(linked.plant, 'tf');
  assert.equal(linked.entered.G, '1/(s + 1)^2');
  // the matrices of the state-space model did not make a plant: their defaults kept
  assert.equal(linked.entered.A, ENTERED_DEFAULTS.A);
  assert.equal(plantSys(linked).n, 2);
  assert.equal(readState({ plant: 'tf', entered: { G: '1/(s +' } }).entered.G, ENTERED_DEFAULTS.G);
});

test('every kind of controller for an entered plant, with the set of plants (a dead time only)', () => {
  for (const [plant, entered] of [
    ['ss', ENTERED_DEFAULTS],
    ['tf', { ...ENTERED_DEFAULTS, G: '[12.8/(16.7 s + 1), -18.9/(21 s + 1); 6.6/(10.9 s + 1), -19.4/(14.4 s + 1)]' }],
  ] as const)
    for (const ctrl of CTRL_KINDS) {
      const st = { ...defaultState(), plant, entered, ctrl },
        r = analyze({ ...st, unc: { ...st.unc, on: true, delay: 0.05 }, vary: { ...st.vary, on: true } });
      assert.equal(r.K.p, r.G.m, `${ctrl} on ${plant}`);
      assert.equal(r.variants.length, 0, 'no parameter to vary');
      if (plant === 'ss') assert.ok(r.unc && r.robust, 'the set of the dead time');
    }
});
