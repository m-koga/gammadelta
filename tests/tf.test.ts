// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The transfer functions of a state-space system: each entry in its lowest terms, with a monic denominator
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freq, gain, tf, tfMatrix } from '../src/ts/034-ss.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { tfEntries, tfEntry, type TfEntry } from '../src/ts/091-tf.ts';

const near = (a: number[], b: number[], tol = 1e-9) =>
  assert.ok(
    a.length === b.length && a.every((x, k) => Math.abs(x - b[k]) <= tol * (1 + Math.abs(b[k]))),
    `${a} vs ${b}`,
  );
// the value of an entry at s = jω
const value = (e: TfEntry, w: number) => {
  const ev = (a: number[]) =>
    a.reduceRight((acc, c) => ({ re: acc.re * 0 - acc.im * w + c, im: acc.re * w + acc.im * 0 }), { re: 0, im: 0 });
  const n = ev(e.num),
    d = ev(e.den),
    q = d.re * d.re + d.im * d.im;
  return [(n.re * d.re + n.im * d.im) / q, (n.im * d.re - n.re * d.im) / q];
};

test('a common factor cancels: (2s² + 3s + 1)/((s + 1)(s + 2)(s + 3)) = (2s + 1)/(s² + 5s + 6)', () => {
  const e = tfEntry(tf([2, 3, 1], [1, 6, 11, 6]), 0, 0);
  near(e.num, [1, 2]);
  near(e.den, [6, 5, 1]);
  assert.equal(e.poles.length, 2);
  assert.equal(e.zeros.length, 1);
});

test('an integrator is a pole at 0 exactly: the constant coefficient of the denominator is 0', () => {
  const e = tfEntry(tf([1, 2], [1, 3, 0]), 0, 0);
  assert.equal(e.den[0], 0);
  assert.ok(e.poles.some(p => p.re === 0 && p.im === 0));
});

test('a biproper entry, a static gain and a zero entry', () => {
  const e = tfEntry(tf([3, 1], [1, 2]), 0, 0);
  near(e.num, [1, 3]);
  near(e.den, [2, 1]);
  const g = tfEntry(gain([[2.5]]), 0, 0);
  near(g.num, [2.5]);
  near(g.den, [1]);
  const z = tfEntries(
    tfMatrix([
      [
        [[1], [1, 1]],
        [[0], [1]],
      ],
    ]),
  );
  near(z[0][1].num, [0]);
});

test('every entry agrees with the frequency response of the plant and of the controller', () => {
  for (const plant of ['twoMotor', 'distill', 'fourtank'])
    for (const ctrl of ['mixsyn', 'hinfls', 'pid']) {
      const r = analyze(readState({ plant, ctrl }));
      for (const G of [r.G, r.K]) {
        const es = tfEntries(G);
        for (const w of [0.03, 1, 20]) {
          const F = freq(G, w);
          es.forEach((row, i) =>
            row.forEach((e, j) => {
              near([e.den[e.den.length - 1]], [1]);
              // within 1e-5 of the size of the entry (the four digits the panel shows, with a margin)
              const v = value(e, w),
                f = [F.re[i][j], F.im[i][j]];
              assert.ok(Math.hypot(v[0] - f[0], v[1] - f[1]) <= 1e-5 * Math.hypot(f[0], f[1]), `${v} vs ${f}`);
            }),
          );
        }
      }
    }
});
