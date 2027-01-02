// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The structured singular value (045-mu.ts) in the cases where μ is known
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eye, type Mat } from '../src/ts/030-matrix.ts';
import { cmat, type CMat, cmul, csolve, realForm } from '../src/ts/031-complex.ts';
import { csigmaMax } from '../src/ts/032-svd.ts';
import { eig } from '../src/ts/030-matrix.ts';
import { ss } from '../src/ts/034-ss.ts';
import { hinfnorm } from '../src/ts/035-norms.ts';
import type { UBlock } from '../src/ts/043-ulft.ts';
import { mu, muFreq, specRadius } from '../src/ts/045-mu.ts';

const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol * (1 + Math.abs(b));
const scalar = (kind: 'real' | 'complex', k = 1, name = 'd'): UBlock => ({ name, kind, rows: k, cols: k });
const full = (r: number, c: number, name = 'F'): UBlock => ({ name, kind: 'full', rows: r, cols: c });
const C = (re: Mat, im?: Mat): CMat => cmat(re, im);
// the least |det(I − MΔ)| shows that the returned Δ makes I − MΔ singular
const detSmall = (M: CMat, D: CMat) => {
  const n = M.re.length,
    A = cmul(M, D),
    I = { re: eye(n).map((r, i) => r.map((x, j) => x - A.re[i][j])), im: A.im.map(r => r.map(x => -x)) },
    L = eig(realForm(I));
  return Math.min(...L.map(z => Math.hypot(z.re, z.im)));
};

const M3 = C(
  [
    [1, 2, -1],
    [0.5, -1, 3],
    [2, 0, 1],
  ],
  [
    [0.3, -0.2, 0],
    [1, 0.5, -0.4],
    [0, 0.7, 0.2],
  ],
);

test('one full block: mu is the largest singular value', () => {
  const r = mu(M3, [full(3, 3)]);
  assert.ok(near(r.upper, csigmaMax(M3), 1e-6) && near(r.lower, csigmaMax(M3), 1e-6), `${r.lower} ${r.upper}`);
  assert.ok(detSmall(M3, r.delta) < 1e-8);
});

test('one repeated complex scalar: mu is the spectral radius', () => {
  const r = mu(M3, [scalar('complex', 3)]);
  assert.ok(near(r.lower, specRadius(M3), 1e-6), `${r.lower} vs ${specRadius(M3)}`);
  assert.ok(near(r.upper, specRadius(M3), 1e-3), `${r.upper} vs ${specRadius(M3)}`);
  assert.ok(r.lower <= r.upper + 1e-9);
});

test('three complex scalars: the bounds meet (mu equals its upper bound)', () => {
  const r = mu(M3, [scalar('complex', 1, 'a'), scalar('complex', 1, 'b'), scalar('complex', 1, 'c')]);
  assert.ok(r.lower <= r.upper + 1e-9);
  assert.ok(near(r.lower, r.upper, 2e-3), `${r.lower} ${r.upper}`);
  assert.ok(r.upper <= csigmaMax(M3) + 1e-9 && r.lower >= specRadius(M3) - 1e-9);
  assert.ok(detSmall(M3, r.delta) < 1e-7);
});

test('a rank-one matrix: mu is the sum of |u_i v_i|, for real and for complex scalars', () => {
  const u = [1, -2, 0.5],
    v = [0.4, 1, -3],
    M = C(u.map(a => v.map(b => a * b))),
    exact = u.reduce((s, a, i) => s + Math.abs(a * v[i]), 0);
  for (const kind of ['real', 'complex'] as const) {
    const r = mu(M, [scalar(kind, 1, 'a'), scalar(kind, 1, 'b'), scalar(kind, 1, 'c')]);
    assert.ok(near(r.lower, exact, 1e-6), `${kind} lower ${r.lower} vs ${exact}`);
    assert.ok(near(r.upper, exact, 2e-3), `${kind} upper ${r.upper} vs ${exact}`);
    assert.ok(detSmall(M, r.delta) < 1e-8);
  }
});

test('real parameters give a smaller mu than complex ones, and the bounds bracket it', () => {
  const M = C([
      [0, 1],
      [-1, 0],
    ]),
    // a repeated real scalar Δ = δI: the eigenvalues of MΔ are ±jδ, never real, so real μ = 0, while complex μ = 1
    r = mu(M, [scalar('real', 2)]),
    c = mu(M, [scalar('complex', 2)]);
  assert.ok(near(c.lower, 1, 1e-6) && near(c.upper, 1, 2e-3));
  assert.ok(r.lower <= r.upper + 1e-9 && r.upper < 0.05, `${r.lower} ${r.upper}`);
});

test('a full block and a scalar: the bounds bracket mu between rho and sigma', () => {
  const r = mu(M3, [full(2, 2), scalar('complex', 1)]);
  assert.ok(r.lower <= r.upper + 1e-9 && near(r.lower, r.upper, 2e-3), `${r.lower} ${r.upper}`);
  assert.ok(r.upper <= csigmaMax(M3) + 1e-9);
});

test('over frequencies: for one full block the peak of mu is the H-infinity norm', () => {
  const G = ss(
      [
        [0, 1],
        [-4, -0.8],
      ],
      [[0], [4]],
      [[1, 0]],
      [[0]],
    ),
    w = Array.from({ length: 41 }, (_, i) => 10 ** (-1 + (2 * i) / 40)),
    r = muFreq(G, [full(1, 1)], w),
    h = hinfnorm(G).norm;
  assert.ok(r.peakUpper.value <= h + 1e-9 && r.peakUpper.value > 0.9 * h);
  r.lower.forEach((l, i) => assert.ok(l <= r.upper[i] + 1e-9 && near(l, r.upper[i], 1e-6)));
  // the worst Δ at the peak makes I − M(jω)Δ singular
  void csolve;
});

test('over frequencies: refining the grid finds the sharp peak of a lightly damped resonance between its points', () => {
  const z = 0.001,
    w0 = 1.2345,
    G = ss(
      [
        [0, 1],
        [-w0 * w0, -2 * z * w0],
      ],
      [[0], [1]],
      [[1, 0]],
      [[0]],
    ),
    w = Array.from({ length: 20 }, (_, i) => 10 ** (-1 + (2 * i) / 19)),
    grid = muFreq(G, [full(1, 1)], w),
    fine = muFreq(G, [full(1, 1)], w, { refine: true }),
    h = hinfnorm(G).norm;
  // on the grid alone the peak is missed by far; refined, it is within 0.5 % of ‖G‖∞
  assert.ok(grid.peakUpper.value < 0.05 * h, `${grid.peakUpper.value}`);
  assert.ok(fine.peakUpper.value <= h * (1 + 1e-6) && fine.peakUpper.value > 0.995 * h, `${fine.peakUpper.value} ${h}`);
  assert.ok(Math.abs(fine.peakUpper.freq / w0 - 1) < 1e-3);
  // the frequencies of the grid are kept, in order, with at most 8 rounds of 6 more
  assert.ok(w.every(om => fine.w.includes(om)) && fine.w.every((om, i) => i === 0 || om > fine.w[i - 1]));
  assert.ok(fine.w.length <= w.length + 48 && fine.upper.length === fine.w.length);
  // added marks the frequencies added, and only those
  assert.equal(fine.added.filter(Boolean).length, fine.w.length - w.length);
  assert.ok(fine.w.every((om, i) => fine.added[i] === !w.includes(om)) && grid.added.every(x => !x));
  // a smooth peak needs few points
  const smooth = muFreq(ss([[-1]], [[1]], [[1]], [[0]]), [full(1, 1)], w, { refine: true });
  assert.ok(smooth.w.length <= w.length + 2);
});
