// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The computing layer against the reference values of python-control and SLICOT (tests/reference/values.json)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { add, eye, type Mat, mul, sub, transpose } from '../src/ts/030-matrix.ts';
import { cmat, csolve, cmul } from '../src/ts/031-complex.ts';
import { svd, csvd } from '../src/ts/032-svd.ts';
import { care, lyap, normF, ric, ricResidual } from '../src/ts/033-riccati.ts';
import { beside, freq, ss, stack, tf, series, loopFunctions, type SS } from '../src/ts/034-ss.ts';
import { h2norm, hinfnorm, isStable } from '../src/ts/035-norms.ts';
import { hankelSV, balred } from '../src/ts/038-balred.ts';

interface Ref {
  systems: Record<
    string,
    {
      sys: { A: Mat; B: Mat; C: Mat; D: Mat };
      hinf: number;
      peak: number;
      h2: number | null;
      hsv: number[] | null;
      freq: { w: number; re: Mat; im: Mat; sv: number[] }[];
    }
  >;
  care: { A: Mat; B: Mat; Q: Mat; R: Mat; X: Mat };
}
const ref: Ref = JSON.parse(readFileSync(new URL('./reference/values.json', import.meta.url), 'utf8'));
const sysOf = (s: { A: Mat; B: Mat; C: Mat; D: Mat }): SS => ss(s.A, s.B, s.C, s.D);
const rel = (a: number, b: number) => Math.abs(a - b) / Math.max(1e-300, Math.abs(b));
const maxAbs = (M: Mat) => Math.max(0, ...M.flat().map(Math.abs));

test('svd reconstructs a matrix and orders the values', () => {
  const A = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 10],
    [1, 0, 1],
  ];
  const d = svd(A),
    S = d.s.map((s, i) => d.s.map((_, j) => (i === j ? s : 0)));
  assert.ok(maxAbs(sub(mul(mul(d.U, S), transpose(d.V)), A)) < 1e-12);
  assert.ok(d.s.every((s, i) => i === 0 || s <= d.s[i - 1]));
  assert.ok(maxAbs(sub(mul(transpose(d.V), d.V), eye(3))) < 1e-12);
});

test('complex singular values match the reference at each frequency', () => {
  for (const [name, r] of Object.entries(ref.systems)) {
    const G = sysOf(r.sys);
    for (const f of r.freq) {
      const F = freq(G, f.w);
      assert.ok(maxAbs(sub(F.re, f.re)) < 1e-9 * (1 + maxAbs(f.re)), `${name} re at ${f.w}`);
      assert.ok(maxAbs(sub(F.im, f.im)) < 1e-9 * (1 + maxAbs(f.im)), `${name} im at ${f.w}`);
      const s = csvd(F).s;
      f.sv.forEach((x, i) => assert.ok(Math.abs(s[i] - x) < 1e-10 * (1 + x), `${name} σ${i} at ${f.w}`));
    }
  }
});

test('complex solve', () => {
  const A = cmat(
      [
        [1, 2],
        [3, 4],
      ],
      [
        [0.5, -1],
        [2, 0],
      ],
    ),
    B = cmat([[1], [2]], [[0], [1]]),
    X = csolve(A, B),
    R = cmul(A, X);
  assert.ok(maxAbs(sub(R.re, B.re)) < 1e-12 && maxAbs(sub(R.im, B.im)) < 1e-12);
});

test('Lyapunov and Riccati equations', () => {
  const A = [
      [-1, 2],
      [0, -3],
    ],
    M = [
      [2, 1],
      [1, 3],
    ],
    X = lyap(A, M);
  assert.ok(maxAbs(add(add(mul(transpose(A), X), mul(X, A)), M)) < 1e-12);
  const c = ref.care,
    Xc = care(c.A, c.B, c.Q, c.R);
  assert.ok(Xc);
  assert.ok(maxAbs(sub(Xc, c.X)) < 1e-10 * maxAbs(c.X));
  // an indefinite R (as in the H∞ Riccati equations)
  const R = [
      [1, 0],
      [0, -0.2],
    ],
    Q = [
      [1, 0],
      [0, 1],
    ],
    Xi = ric(A, R, Q);
  assert.ok(Xi);
  assert.ok(normF(ricResidual(A, R, Q, Xi)) < 1e-10);
  // no stabilizing solution: an uncontrollable unstable mode
  assert.equal(ric([[1]], [[0]], [[1]]), null);
});

test('H∞ norms match SLICOT (ab13dd)', () => {
  for (const [name, r] of Object.entries(ref.systems)) {
    const h = hinfnorm(sysOf(r.sys));
    assert.ok(rel(h.norm, r.hinf) < 1e-8, `${name}: ${h.norm} vs ${r.hinf}`);
    if (r.peak > 0 && Number.isFinite(r.peak)) assert.ok(rel(h.freq, r.peak) < 1e-3, `${name} peak frequency`);
  }
});

test('H2 norms match the reference', () => {
  for (const [name, r] of Object.entries(ref.systems)) {
    const h = h2norm(sysOf(r.sys));
    if (r.h2 === null) assert.equal(h, Infinity, name);
    else assert.ok(rel(h, r.h2) < 1e-9, `${name}: ${h} vs ${r.h2}`);
  }
});

test('Hankel singular values and balanced truncation', () => {
  for (const [name, r] of Object.entries(ref.systems)) {
    if (!r.hsv) continue;
    const G = sysOf(r.sys),
      h = hankelSV(G);
    r.hsv.forEach((x, i) => assert.ok(Math.abs(h[i] - x) < 1e-9 * (1 + r.hsv![0]), `${name} σ${i}`));
    if (G.n > 1) {
      const red = balred(G, G.n - 1),
        err = hinfnorm({
          ...ss(
            [
              ...G.A.map(row => [...row, ...new Array(red.sys.n).fill(0)]),
              ...red.sys.A.map(row => [...new Array(G.n).fill(0), ...row]),
            ],
            [...G.B, ...red.sys.B],
            G.C.map((row, i) => [...row, ...red.sys.C[i].map(x => -x)]),
            sub(G.D, red.sys.D),
          ),
        }).norm;
      assert.ok(isStable(red.sys), `${name} reduced model stable`);
      assert.ok(err <= red.bound * (1 + 1e-6), `${name}: error ${err} within the bound ${red.bound}`);
    }
  }
});

test('transfer functions and loop functions', () => {
  const G = tf([1, 3], [1, 4, 5, 2]),
    K = tf([2], [1]),
    { S, T } = loopFunctions(G, K);
  for (const w of [0, 0.7, 5]) {
    const g = freq(G, w),
      sv = freq(S, w),
      tv = freq(T, w);
    // S + T = 1
    assert.ok(Math.abs(sv.re[0][0] + tv.re[0][0] - 1) < 1e-12 && Math.abs(sv.im[0][0] + tv.im[0][0]) < 1e-12);
    // T = 2G/(1 + 2G)
    const den = cmat([[1 + 2 * g.re[0][0]]], [[2 * g.im[0][0]]]),
      t = csolve(den, cmat([[2 * g.re[0][0]]], [[2 * g.im[0][0]]]));
    assert.ok(Math.abs(t.re[0][0] - tv.re[0][0]) < 1e-12 && Math.abs(t.im[0][0] - tv.im[0][0]) < 1e-12);
  }
  const GG = series(G, G);
  assert.equal(GG.n, 6);
});

test('systems stacked (the same input) and side by side (outputs added)', () => {
  const G1 = tf([1], [1, 1]),
    G2 = tf([2], [1, 3]),
    st = stack(G1, G2),
    F = freq(st, 1),
    g1 = freq(G1, 1),
    g2 = freq(G2, 1);
  assert.deepEqual([st.m, st.p, st.n], [1, 2, 2]);
  assert.ok(Math.abs(F.re[0][0] - g1.re[0][0]) < 1e-12 && Math.abs(F.im[1][0] - g2.im[0][0]) < 1e-12);
  assert.throws(() => stack(G1, beside(G1, G2)));
});
