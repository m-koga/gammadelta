// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The parser of expressions and matrices
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evalExpr, InputError, matrixRows, matrixText, parseMatrix, TextReader } from '../src/ts/040-parser.ts';

test('expressions', () => {
  assert.equal(evalExpr('1 + 2*3'), 7);
  assert.equal(evalExpr('-2^2'), -4);
  assert.equal(evalExpr('2^-1'), 0.5);
  assert.equal(evalExpr('(M + m)*g/(M*l)', { M: 1, m: 1, g: 10, l: 2 }), 10);
  assert.equal(evalExpr('sqrt(4) + cos(0)'), 3);
  assert.equal(evalExpr('1.5e2'), 150);
  assert.ok(Math.abs(evalExpr('pi') - Math.PI) < 1e-15);
  assert.throws(() => evalExpr('2 +'), InputError);
  assert.throws(() => evalExpr('k'), /Unknown name/);
  assert.throws(() => evalExpr('1/0'), /finite/);
});

test('the reader of a text: the next character after spaces, numbers and names', () => {
  const r = new TextReader('  2.5e1 *\tk_1 )');
  assert.equal(r.number(), 25);
  assert.equal(r.peek(), '*');
  r.skip();
  assert.equal(r.number(), null);
  assert.equal(r.name(), 'k_1');
  assert.equal(r.peek(), ')');
  assert.throws(() => r.name(), /Cannot read/);
  r.skip();
  assert.equal(r.peek(), undefined);
});

test('the rows of the text of a matrix: brackets taken off, rows by ; or a new line, empty rows left out', () => {
  assert.deepEqual(matrixRows(' [1, 2; 3 4]'), ['1, 2', '3 4']);
  assert.deepEqual(matrixRows('a\n\n b ;'), ['a', 'b']);
  assert.deepEqual(matrixRows('[]'), []);
  assert.throws(() => matrixRows('[1 2'), /"]" is missing/);
});

test('matrices: rows, elements and the spaces around signs (as MATLAB)', () => {
  assert.deepEqual(parseMatrix('[0 1; -2 -3]'), [
    [0, 1],
    [-2, -3],
  ]);
  assert.deepEqual(parseMatrix('0, 1\n-2, -3'), [
    [0, 1],
    [-2, -3],
  ]);
  assert.deepEqual(parseMatrix('[1 - 2  3]'), [[-1, 3]]);
  assert.deepEqual(parseMatrix('[1 -2 3]'), [[1, -2, 3]]);
  assert.deepEqual(parseMatrix('[1-2 3 * 2]'), [[-1, 6]]);
  assert.deepEqual(parseMatrix('[-k/m (1 + 1)]', { k: 2, m: 1 }), [[-2, 2]]);
  assert.deepEqual(parseMatrix(''), []);
  assert.deepEqual(parseMatrix('[]'), []);
  assert.throws(() => parseMatrix('[1 2; 3]'), /same number/);
  assert.throws(() => parseMatrix('[1 2'), /missing/);
  assert.equal(
    matrixText([
      [1, -2],
      [3, 4],
    ]),
    '[1 -2; 3 4]',
  );
  assert.deepEqual(
    parseMatrix(
      matrixText([
        [1, -2],
        [0.5, 4],
      ]),
    ),
    [
      [1, -2],
      [0.5, 4],
    ],
  );
});
