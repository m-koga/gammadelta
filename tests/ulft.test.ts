// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Uncertain matrices and systems as LFTs (043-ulft.ts), and μ of the two-inertia system with its parameters pulled out
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { add, eye, type Mat, mul, solve, sub } from '../src/ts/030-matrix.ts';
import { lft, scaled, tf } from '../src/ts/034-ss.ts';
import { isStable } from '../src/ts/035-norms.ts';
import {
  type UMat,
  uadd,
  uinv,
  umul,
  ureal,
  ucomplex,
  ufull,
  ugrid,
  ublocks,
  usample,
  uscale,
  uss,
  uconst,
} from '../src/ts/043-ulft.ts';
import { muFreq } from '../src/ts/045-mu.ts';
import { paramMargin } from '../src/ts/046-param-margin.ts';
import { MODELS } from '../src/ts/050-models.ts';

const nearM = (A: Mat, B: Mat, tol = 1e-10) =>
  A.every((r, i) => r.every((x, j) => Math.abs(x - B[i][j]) <= tol * (1 + Math.abs(B[i][j]))));

// the two-inertia system with J_L, k and c uncertain: J_L = 0.02 ± 0.01, k = 10 ± 3, c = 0.002 ± 0.001
const nom = { JM: 0.01, JL: 0.02, k: 10, c: 0.002, dM: 0.02, dL: 0.02 },
  W = { JL: 0.01, k: 3, c: 0.001 };
function twoInertiaU(): UMat {
  const JL = ureal('JL', nom.JL, W.JL),
    k = ureal('k', nom.k, W.k),
    c = ureal('c', nom.c, W.c),
    iJL = uinv(JL),
    iJM = 1 / nom.JM,
    neg = (X: UMat) => uscale(X, -1);
  return ugrid([
    [uscale(uadd(c, uconst([[nom.dM]])), -iJM), uscale(c, iJM), uscale(k, -iJM), iJM],
    [umul(c, iJL), neg(umul(uadd(c, uconst([[nom.dL]])), iJL)), umul(k, iJL), 0],
    [1, -1, 0, 0],
    [1, 0, 0, 0],
  ]);
}
const sysAt = (d: { JL: number; k: number; c: number }) =>
  MODELS.twoMotor.sys({ ...nom, JL: nom.JL + W.JL * d.JL, k: nom.k + W.k * d.k, c: nom.c + W.c * d.c });
const abcd = (G: { A: Mat; B: Mat; C: Mat; D: Mat }): Mat => [
  ...G.A.map((r, i) => [...r, ...G.B[i]]),
  ...G.C.map((r, i) => [...r, ...G.D[i]]),
];

test('the uncertain matrix equals the model for any values of the parameters', () => {
  const U = twoInertiaU();
  for (const d of [
    { JL: 0, k: 0, c: 0 },
    { JL: 1, k: -1, c: 0.5 },
    { JL: -0.7, k: 0.3, c: -1 },
  ])
    assert.ok(nearM(usample(U, d), abcd(sysAt(d))), JSON.stringify(d));
});

test('the structure: each parameter a repeated real scalar, as often as it is used', () => {
  const { blocks } = ublocks(twoInertiaU()),
    by = Object.fromEntries(blocks.map(b => [b.name, b]));
  assert.deepEqual(Object.keys(by).sort(), ['JL', 'c', 'k']);
  for (const b of blocks) assert.ok(b.kind === 'real' && b.rows === b.cols && b.rows >= 1);
  // a complex parameter is a complex scalar block
  assert.equal(ublocks(umul(ucomplex('q', 2, 0.1), uconst([[1, 1]]))).blocks[0].kind, 'complex');
  // a full block may be used once only
  const F = ufull('F', 1, 1);
  assert.throws(() => uadd(F, ufull('F', 1, 1)));
});

test('the interconnection: closing w = Δz gives the system of the parameters', () => {
  const { sys, blocks, nw, nz } = uss(twoInertiaU(), 3),
    d = { JL: 0.4, k: -0.8, c: 1 },
    // Δ of the structure, and the closed system ẋ = (A + B_w Δ (I − D_zw Δ)⁻¹ C_z) x + …
    Delta = (() => {
      const D = blocks.flatMap(b => new Array(b.rows).fill(d[b.name as keyof typeof d]));
      return D.map((v, i) => D.map((_, j) => (i === j ? v : 0)));
    })(),
    Bw = sys.B.map(r => r.slice(0, nw)),
    Cz = sys.C.slice(0, nz),
    Dzw = sys.D.slice(0, nz).map(r => r.slice(0, nw)),
    X = mul(Delta, solve(sub(eye(nz), mul(Dzw, Delta)), Cz)),
    A = add(sys.A, mul(Bw, X));
  assert.ok(nearM(A, sysAt(d).A));
});

// the same system written as its physics: the torque of the shaft τ = c(ω_M − ω_L) + kθ, J_M ω̇_M = u − τ − d_M ω_M,
// J_L ω̇_L = τ − d_L ω_L; each parameter appears once
function twoInertiaPhysical(): UMat {
  const JL = ureal('JL', nom.JL, W.JL),
    k = ureal('k', nom.k, W.k),
    c = ureal('c', nom.c, W.c),
    tau = uadd(umul(c, uconst([[1, -1, 0, 0]])), umul(k, uconst([[0, 0, 1, 0]]))),
    row1 = uadd(uconst([[-nom.dM / nom.JM, 0, 0, 1 / nom.JM]]), uscale(tau, -1 / nom.JM)),
    row2 = umul(uinv(JL), uadd(uconst([[0, -nom.dL, 0, 0]]), tau));
  return ugrid([[row1], [row2], [uconst([[1, -1, 0, 0]])], [uconst([[1, 0, 0, 0]])]]);
}

test('written as its physics, each parameter is one channel, and the matrix is the same', () => {
  const U = twoInertiaPhysical(),
    { blocks } = ublocks(U);
  assert.deepEqual(
    blocks.map(b => `${b.name}${b.rows}`),
    ['c1', 'k1', 'JL1'],
  );
  for (const d of [
    { JL: 0.3, k: -1, c: 1 },
    { JL: -1, k: 0.5, c: -0.2 },
  ])
    assert.ok(nearM(usample(U, d), usample(twoInertiaU(), d)));
});

test('mu of the two-inertia loop with a PI controller: J_L reaching zero gives the peak at infinity, W/J_L', () => {
  const { sys, blocks } = uss(twoInertiaPhysical(), 3),
    K = tf([0.08, 0.4], [1, 0]),
    // u = −K y: the plant's last input and output are u and y
    M = lft({ sys, nu: 1, ny: 1 }, scaled(K, -1));
  assert.ok(isStable(M), 'the nominal loop is stable');
  const w = Array.from({ length: 31 }, (_, i) => 10 ** (-1 + (3 * i) / 30)),
    r = muFreq(M, blocks, w),
    m = paramMargin(M, blocks);
  r.lower.forEach((l, i) => assert.ok(l <= r.upper[i] * (1 + 1e-6) + 1e-12));
  // 1/J_L = 1/(J_L0 + W δ) is not defined at δ = −J_L0/W: μ at ω = ∞ is W/J_L0 = 0.5
  assert.equal(r.peakUpper.freq, Infinity);
  assert.ok(Math.abs(r.peakUpper.value - W.JL / nom.JL) < 1e-3 && Math.abs(m.muLower - W.JL / nom.JL) < 1e-6);
});

test('a third-order lag k/(s + 1)³ with k = 1 ± 0.5 and the gain 4: the margin 2, mu 1/2 and the crossing at √3', () => {
  // the loop is unstable when 4k ≥ 8: k = 1 + 0.5t reaches 2 at t = 2, with poles at ±j√3
  const U = ugrid([
      [-1, 0, 0, ureal('k', 1, 0.5)],
      [1, -1, 0, 0],
      [0, 1, -1, 0],
      [0, 0, 1, 0],
    ]),
    { sys, blocks } = uss(U, 3),
    M = lft({ sys, nu: 1, ny: 1 }, scaled(tf([4], [1]), -1)),
    m = paramMargin(M, blocks),
    w = Array.from({ length: 41 }, (_, i) => 10 ** (-1 + (2 * i) / 40)).concat([Math.sqrt(3)]),
    r = muFreq(M, blocks, w);
  assert.ok(Math.abs(m.margin - 2) < 1e-9 && Math.abs(m.freq - Math.sqrt(3)) < 1e-6, JSON.stringify(m));
  assert.ok(Math.abs(m.values.k - 2) < 1e-9);
  // the upper bound of μ at √3 is 1/2 (one real parameter: μ is exact there)
  assert.ok(
    Math.abs(r.peakUpper.value - 0.5) < 1e-3 && Math.abs(r.peakUpper.freq - Math.sqrt(3)) < 1e-9,
    JSON.stringify(r.peakUpper),
  );
});
