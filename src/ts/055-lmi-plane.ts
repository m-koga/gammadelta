// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= LMIs of two variables =================
   The examples of the panel Linear matrix inequalities (the second textbook, chapter 6): an LMI F(x) ⪰ 0 in two
   variables x = (x₁, x₂), its feasible set on a grid of the plane, and the semidefinite program minimize cᵀx over it,
   solved by the interior-point method of 044-sdp.ts with the path of its iterates, its dual cost and its gap.
   - schur: [[x₁, 1], [1, x₂]] ⪰ 0, the Schur complement of x₁ > 0: x₂ ≥ 1/x₁ (a convex set under a hyperbola).
   - lyap: the Lyapunov inequalities X ⪰ 0 and −(AᵀX + XA) ⪰ 0 of a 2 × 2 matrix A, with X = [[x₁, x₂], [x₂, 1]]
     (X is scaled so that X₂₂ = 1, for the inequalities hold for any positive multiple of X); the set has interior
     points exactly when A is stable.
   - custom: F(x) = F₀ + x₁F₁ + x₂F₂ of symmetric matrices entered by the reader. */
import { add, eig, type Mat, mul, rows, scale, transpose } from './030-matrix.ts';
import { InputError, parseMatrix } from './040-parser.ts';
import { lmi, sdp, symEigs } from './044-sdp.ts';

// T: Schur complement [[x₁, 1], [1, x₂]] ⪰ 0
// T: Lyapunov inequality of A (X₂₂ = 1)
// T: F₀ + x₁F₁ + x₂F₂ ⪰ 0 (entered)
/** The examples of the panel Linear matrix inequalities, with their names */
export const LMI_EXAMPLES = {
  schur: 'Schur complement [[x₁, 1], [1, x₂]] ⪰ 0',
  lyap: 'Lyapunov inequality of A (X₂₂ = 1)',
  custom: 'F₀ + x₁F₁ + x₂F₂ ⪰ 0 (entered)',
};
export type LmiExample = keyof typeof LMI_EXAMPLES;
/** The settings of an LMI of two variables: the example, A of the Lyapunov inequality, F₀, F₁, F₂ of the custom LMI
 *  (texts of matrices), the cost c and the range of the plane [x₁ low, x₁ high, x₂ low, x₂ high] */
export interface LmiSettings {
  ex: LmiExample;
  A: string;
  F: string[];
  c: number[];
  range: number[];
}
/** The ranges of the plane each example starts with */
export const LMI_RANGES: Record<LmiExample, number[]> = {
  schur: [0, 4, 0, 4],
  lyap: [0, 5, -0.5, 1.5],
  custom: [-1.5, 1.5, -1.5, 1.5],
};

const sym2 = (M: Mat): Mat => M.map((r, i) => r.map((v, j) => (v + M[j][i]) / 2));
/** The blocks of the LMI of the settings, each a function of x (affine), and the symbols of the blocks; throws an
 *  InputError for an entered matrix that cannot be used */
export function lmiProblem(s: LmiSettings): { blocks: ((x: number[]) => Mat)[]; names: string[] } {
  if (s.ex === 'schur')
    return {
      blocks: [
        x => [
          [x[0], 1],
          [1, x[1]],
        ],
      ],
      names: ['F(x)'],
    };
  if (s.ex === 'lyap') {
    const A = parseMatrix(s.A);
    if (rows(A) !== 2 || A[0].length !== 2) throw new InputError('A must be 2 × 2');
    const X = (x: number[]): Mat => [
        [x[0], x[1]],
        [x[1], 1],
      ],
      L = (x: number[]) => scale(add(mul(transpose(A), X(x)), mul(X(x), A)), -1);
    return { blocks: [X, L], names: ['X', '−(AᵀX + XA)'] };
  }
  const F = s.F.map(t => parseMatrix(t)),
    n = rows(F[0]);
  if (!n || F.some(M => rows(M) !== n || M.some(r => r.length !== n)))
    throw new InputError('F₀, F₁ and F₂ must be square matrices of the same size');
  if (F.some(M => M.some((r, i) => r.some((v, j) => Math.abs(v - M[j][i]) > 1e-12 * (1 + Math.abs(v))))))
    throw new InputError('F₀, F₁ and F₂ must be symmetric');
  return { blocks: [x => add(F[0], add(scale(F[1], x[0]), scale(F[2], x[1])))], names: ['F(x)'] };
}

/** The smallest eigenvalue of each block at x */
const lmiMinEigs = (s: LmiSettings, x: number[]): number[] =>
  lmiProblem(s).blocks.map(f => Math.min(...symEigs(sym2(f(x)))));

/** The feasible set on a grid of nx × ny points of the range: the values of x₁ and x₂, and whether every block is
 *  positive definite at each point (feasible[i][j] for x₁ = xs[i], x₂ = ys[j]) */
export function lmiPlane(s: LmiSettings, nx = 121, ny = 49) {
  const { blocks } = lmiProblem(s),
    [a, b, c, d] = s.range,
    xs = Array.from({ length: nx }, (_, i) => a + ((b - a) * i) / (nx - 1)),
    ys = Array.from({ length: ny }, (_, j) => c + ((d - c) * j) / (ny - 1)),
    feasible = xs.map(x1 => ys.map(x2 => blocks.every(f => Math.min(...symEigs(sym2(f([x1, x2])))) > 0)));
  return { xs, ys, feasible };
}

/** The semidefinite program minimize cᵀx subject to the LMI of the settings: its solution and status (044-sdp.ts),
 *  the path of the iterates, the primal cost cᵀx and the dual cost −Σ tr(F_b0 Z_b), the smallest eigenvalue of each
 *  block at the solution, and, for the Lyapunov inequality, the eigenvalues of A */
export function lmiSolve(s: LmiSettings) {
  const pr = lmiProblem(s),
    P = lmi(s.c.slice(0, 2), pr.blocks),
    r = sdp(P, { path: true }),
    dual = -P.blocks.reduce(
      (t, b, k) => t + b.F0.reduce((u, row, i) => u + row.reduce((v, f, j) => v + f * r.Z[k][j][i], 0), 0),
      0,
    );
  return {
    ...r,
    dual,
    names: pr.names,
    minEigs: lmiMinEigs(s, r.x),
    eigA: s.ex === 'lyap' ? eig(parseMatrix(s.A)) : null,
  };
}
