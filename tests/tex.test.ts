// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The TeX of the formulas (042-tex.ts): numbers as the panels write them, polynomials and fractions
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fmtNum, texFrac, texNum, texPoly } from '../src/ts/042-tex.ts';

test('numbers in TeX are written as the panels write them, with 10^{n} for an exponent', () => {
  assert.equal(fmtNum(1502.004), '1502');
  assert.equal(texNum(0.3976), '0.3976');
  assert.equal(texNum(-2.5e-5), '-2.500\\times 10^{-5}');
  assert.equal(texNum(1.2e6), '1.200\\times 10^{6}');
  assert.equal(texNum(Infinity), '\\infty');
  assert.equal(texNum(NaN), '\\text{NaN}');
});

test('polynomials in TeX: the highest power first, coefficients of 1 left out, signs between the terms', () => {
  // coefficients from the constant upwards
  assert.equal(texPoly([2000, 1502, 3.3, 1]), 's^{3} + 3.3s^{2} + 1502s + 2000');
  assert.equal(texPoly([1, -3, 2]), '2s^{2} - 3s + 1');
  assert.equal(texPoly([-1, 0, -1]), '-s^{2} - 1');
  assert.equal(texPoly([0, 0]), '0');
  assert.equal(texPoly([5]), '5');
});

test('fractions in TeX: \\dfrac, or the numerator alone over a constant', () => {
  assert.equal(texFrac([1], [2, 1]), '\\dfrac{1}{s + 2}');
  assert.equal(texFrac([0.02, 0.01], [2]), '0.005s + 0.01');
});
