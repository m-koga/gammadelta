// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Design with LMIs (101-lmi-design.ts): the H2 state feedback against the LQR of the same weights, the LMI region of
// the poles, the robust state feedback at the vertices of the box, and the design of a state
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mul, scale, transpose } from '../src/ts/030-matrix.ts';
import { care } from '../src/ts/033-riccati.ts';
import { MODELS } from '../src/ts/050-models.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { lmiDesign, ofbCompare, sfClosedLoop, sfDesign, sfPlants } from '../src/ts/101-lmi-design.ts';

const spec = (o: object) => ({ obj: 'h2' as 'h2' | 'hinf', rho: 0.1, alpha: 0, zeta: 0, robust: false, ...o });
const msd = () => sfPlants(MODELS.msd.sys, readState({}).p.msd, { m: 15, k: 20 });

test('the H2 state feedback by LMIs reaches the H2 norm of the LQR of the same weights (Q = CᵀC, R = ρ²)', () => {
  const P = msd().nominal,
    s = spec({ rho: 0.1 }),
    d = sfDesign([P], s)!,
    X = care(P.A, P.B, mul(transpose(P.C), P.C), [[0.01]])!,
    Klqr = scale(mul(transpose(P.B), X), -1 / 0.01),
    lmiNorm = sfClosedLoop(P, d.K, s).norm,
    lqrNorm = sfClosedLoop(P, Klqr, s).norm;
  assert.ok(Math.abs(d.bound - lqrNorm) < 1e-4 * lqrNorm, `bound ${d.bound} vs LQR ${lqrNorm}`);
  assert.ok(lmiNorm >= lqrNorm * (1 - 1e-6) && lmiNorm <= 1.03 * lqrNorm, `${lmiNorm} vs ${lqrNorm}`);
});

test('the LMI region puts the closed-loop poles left of −α and in the cone of damping ζ', () => {
  const P = msd().nominal,
    s = spec({ obj: 'hinf', rho: 1, alpha: 2, zeta: 0.6 }),
    d = sfDesign([P], s)!,
    cl = sfClosedLoop(P, d.K, s);
  assert.ok(cl.abscissa < -2, `abscissa ${cl.abscissa}`);
  assert.ok(cl.damping >= 0.6 - 1e-9, `damping ${cl.damping}`);
  assert.ok(cl.norm <= 1.06 * d.bound);
});

test('the robust state feedback meets the bound at every vertex of the box', () => {
  const P = msd(),
    s = spec({ obj: 'hinf', rho: 1, robust: true }),
    d = sfDesign(P.vertices, s)!;
  assert.equal(P.vertices.length, 4);
  for (const v of P.vertices) assert.ok(sfClosedLoop(v, d.K, s).norm <= 1.06 * d.bound);
});

test('the design of a state: the two-inertia system with the damping 0.5 asked for, at every vertex', () => {
  const st = readState({ plant: 'twoMotor', lmides: { obj: 'h2', rho: 0.1, alpha: 0, zeta: 0.5, robust: true } }),
    d = lmiDesign(st, analyze(st).G)!;
  assert.equal(d.vertices.length, 8);
  for (const c of [d.nominal!, ...d.vertices]) assert.ok(c.stable && c.damping >= 0.5 - 1e-9);
});

test('the H∞ output feedback by LMIs reaches γ_opt of the Riccati equations for the mixed-sensitivity weights', () => {
  const st = readState({ plant: 'twoMotor' }),
    v = ofbCompare(analyze(st).G, st.w)!;
  assert.ok(Math.abs(v.lmi - v.riccati) < 1e-3 * v.riccati, `${v.lmi} vs ${v.riccati}`);
  assert.ok(v.achieved < v.gamma);
});
