// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Semidefinite programs (044-sdp.ts) against problems whose solutions are known
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eig, mul, transpose, add, scale, eye } from '../src/ts/030-matrix.ts';
import { lyap } from '../src/ts/033-riccati.ts';
import { ss } from '../src/ts/034-ss.ts';
import { hinfnorm, h2norm } from '../src/ts/035-norms.ts';
import { sdp, lmi, symVar, diagBlocks } from '../src/ts/044-sdp.ts';

const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol * (1 + Math.abs(b));

test('a linear program: minimize x1 + x2 with x1 >= 1, x2 >= 2 and x1 + x2 >= 4', () => {
  const r = sdp(lmi([1, 1], [x => [[x[0] - 1]], x => [[x[1] - 2]], x => [[x[0] + x[1] - 4]]]));
  assert.equal(r.status, 'optimal');
  assert.ok(near(r.cost, 4, 1e-7));
});

test('the largest eigenvalue of a symmetric matrix: minimize t with tI - A >= 0', () => {
  const A = [
      [2, 1, 0],
      [1, 3, 1],
      [0, 1, 4],
    ],
    r = sdp(lmi([1], [x => add(scale(eye(3), x[0]), scale(A, -1))])),
    lmax = Math.max(...eig(A).map(z => z.re));
  assert.equal(r.status, 'optimal');
  assert.ok(near(r.cost, lmax, 1e-7), `${r.cost} vs ${lmax}`);
});

test('the least trace X with AᵀX + XA + Q <= 0 is the solution of the Lyapunov equation', () => {
  const A = [
      [0, 1],
      [-2, -3],
    ],
    Q = [
      [1, 0],
      [0, 2],
    ],
    X0 = lyap(A, Q),
    r = sdp(
      lmi(
        [1, 0, 1],
        [
          x => {
            const X = symVar(x, 0, 2);
            return scale(add(add(mul(transpose(A), X), mul(X, A)), Q), -1);
          },
        ],
      ),
    ),
    X = symVar(r.x, 0, 2);
  assert.equal(r.status, 'optimal');
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) assert.ok(near(X[i][j], X0[i][j], 1e-6), `${X} vs ${X0}`);
});

test('the bounded real lemma gives the H-infinity norm, and the Gramian LMI the H2 norm', () => {
  const G = ss(
      [
        [0, 1],
        [-4, -0.8],
      ],
      [[0], [4]],
      [[1, 0]],
      [[0]],
    ),
    // variables: X (3 entries), gamma; [[AᵀX + XA, XB, Cᵀ], [BᵀX, −γ, Dᵀ], [C, D, −γ]] <= 0, X >= 0
    r = sdp(
      lmi(
        [0, 0, 0, 1],
        [
          x => {
            const X = symVar(x, 0, 2),
              g = x[3],
              AX = add(mul(transpose(G.A), X), mul(X, G.A)),
              XB = mul(X, G.B);
            return scale(
              [
                [...AX[0], XB[0][0], G.C[0][0]],
                [...AX[1], XB[1][0], G.C[0][1]],
                [XB[0][0], XB[1][0], -g, G.D[0][0]],
                [G.C[0][0], G.C[0][1], G.D[0][0], -g],
              ],
              -1,
            );
          },
          x => symVar(x, 0, 2),
        ],
      ),
    );
  assert.equal(r.status, 'optimal');
  assert.ok(near(r.x[3], hinfnorm(G).norm, 1e-5), `${r.x[3]} vs ${hinfnorm(G).norm}`);
  // H2: minimize tr(C W Cᵀ) with AW + WAᵀ + BBᵀ <= 0
  const r2 = sdp(
    lmi(
      [1, 0, 0],
      [
        x => {
          const W = symVar(x, 0, 2);
          return scale(add(add(mul(G.A, W), mul(W, transpose(G.A))), mul(G.B, transpose(G.B))), -1);
        },
      ],
    ),
  );
  // the cost is W₁₁ = tr(C W Cᵀ) for C = [1 0]
  assert.ok(near(Math.sqrt(r2.cost), h2norm(G), 1e-5));
});

test('blocks may be written as one block-diagonal block', () => {
  const r = sdp(lmi([1, 1], [x => diagBlocks([[x[0] - 1]], [[x[1] - 2]], [[x[0] + x[1] - 4]])]));
  assert.ok(near(r.cost, 4, 1e-7));
});
