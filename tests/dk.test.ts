// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The fit of the scalings (047-dfit.ts), H∞ control by LMIs (048-hinflmi.ts) and D–K iteration (049-dk.ts)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { type Plant, type SS, freq, lft, series, tf } from '../src/ts/034-ss.ts';
import { hinfnorm, isStable } from '../src/ts/035-norms.ts';
import { hinfsyn, mixsynPlant } from '../src/ts/036-hinf.ts';
import { dfit } from '../src/ts/047-dfit.ts';
import { hinfLmi } from '../src/ts/048-hinflmi.ts';
import { dkIteration } from '../src/ts/049-dk.ts';

const conv = (a: number[], b: number[]) => {
  const r = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => (r[i + j] += x * y)));
  return r;
};
const w = (n: number, lo: number, hi: number) =>
  Array.from({ length: n }, (_, i) => 10 ** (lo + ((hi - lo) * i) / (n - 1)));

// robust performance with an uncertainty at the plant input: inputs [w_Δ, r, u], outputs [z_Δ = W_I u, z_p = W_S e, y = e],
// e = r − G(u + w_Δ)
function rpPlant(G: SS, WI: SS, WS: SS): Plant {
  const ng = G.n,
    ni = WI.n,
    ns = WS.n,
    n = ng + ni + ns,
    A = Array.from({ length: n }, () => new Array<number>(n).fill(0)),
    B = Array.from({ length: n }, () => new Array<number>(3).fill(0)),
    C = Array.from({ length: 3 }, () => new Array<number>(n).fill(0)),
    D = Array.from({ length: 3 }, () => new Array<number>(3).fill(0)),
    gd = G.D[0][0];
  for (let i = 0; i < ng; i++) {
    for (let j = 0; j < ng; j++) A[i][j] = G.A[i][j];
    B[i][0] = B[i][2] = G.B[i][0];
  }
  for (let i = 0; i < ni; i++) {
    for (let j = 0; j < ni; j++) A[ng + i][ng + j] = WI.A[i][j];
    B[ng + i][2] = WI.B[i][0];
  }
  for (let i = 0; i < ns; i++) {
    const r = ng + ni + i;
    for (let j = 0; j < ns; j++) A[r][ng + ni + j] = WS.A[i][j];
    for (let j = 0; j < ng; j++) A[r][j] = -WS.B[i][0] * G.C[0][j];
    B[r][1] = WS.B[i][0];
    B[r][0] = B[r][2] = -WS.B[i][0] * gd;
  }
  for (let j = 0; j < ni; j++) C[0][ng + j] = WI.C[0][j];
  for (let j = 0; j < ns; j++) C[1][ng + ni + j] = WS.C[0][j];
  for (let j = 0; j < ng; j++) {
    C[1][j] = -WS.D[0][0] * G.C[0][j];
    C[2][j] = -G.C[0][j];
  }
  D[0][2] = WI.D[0][0];
  D[1][1] = WS.D[0][0];
  D[1][0] = D[1][2] = -WS.D[0][0] * gd;
  D[2][1] = 1;
  D[2][0] = D[2][2] = -gd;
  return { sys: { A, B, C, D, n, m: 3, p: 3 }, nu: 1, ny: 1 };
}
const G = tf([2], conv([1, 1], [0.2, 1])),
  WI = tf([0.5, 0.2], [0.25, 1]),
  blocks = [
    { name: 'D', kind: 'full' as const, rows: 1, cols: 1 },
    { name: 'perf', kind: 'full' as const, rows: 1, cols: 1 },
  ];

test('the fit of a magnitude: an exact first-order D(s) is found again, and D(s)D(s)⁻¹ = 1', () => {
  const D = tf([2, 2], [1, 10]),
    ws = w(40, -1, 2),
    d = ws.map(om => Math.hypot(freq(D, om).re[0][0], freq(D, om).im[0][0])),
    f = dfit(ws, d, 1);
  assert.ok(
    Math.abs(f.k - 2) < 1e-6 && Math.abs(f.zeros[0] - 1) < 1e-6 && Math.abs(f.poles[0] - 10) < 1e-5,
    JSON.stringify(f),
  );
  assert.ok(f.rmsLog < 1e-8);
  const one = freq(series(f.inv, f.sys), 3.7);
  assert.ok(Math.abs(one.re[0][0] - 1) < 1e-10 && Math.abs(one.im[0][0]) < 1e-10);
  // order 0: the geometric mean
  const c = dfit([1, 10], [2, 8], 0);
  assert.ok(Math.abs(c.k - 4) < 1e-12 && c.sys.n === 0);
});

test('H∞ by LMIs: the same γ_opt as the Riccati equations, and a controller that reaches its γ', () => {
  const P = mixsynPlant(G, tf([0.5], [1, 0.005]), tf([0.1], [1]), null),
    ric = hinfsyn(P),
    l = hinfLmi(P);
  assert.ok(Math.abs(l.gammaOpt - ric.gammaOpt) < 2e-3 * ric.gammaOpt, `${l.gammaOpt} vs ${ric.gammaOpt}`);
  assert.ok(isStable(lft(P, l.K)) && l.achieved < l.gamma);
});

test('H∞ by LMIs with D₁₁ ≠ 0 (a proper performance weight), which the Riccati design does not take', () => {
  const P = mixsynPlant(G, tf([0.5, 1], [1, 0.01]), tf([0.1], [1]), null);
  assert.throws(() => hinfsyn(P));
  const l = hinfLmi(P),
    CL = lft(P, l.K);
  assert.ok(isStable(CL) && hinfnorm(CL).norm < l.gamma && l.gammaOpt >= 0.5 - 1e-6);
});

test('D–K iteration lowers the peak of μ below that of the H∞ design (Riccati, and LMIs when D₁₁ ≠ 0)', () => {
  for (const WS of [tf([0.5], [1, 0.005]), tf([0.5, 1], [1, 0.01])]) {
    const P = rpPlant(G, WI, WS),
      r = dkIteration(P, blocks, { w: w(40, -2, 2), order: 1, maxIter: 4 });
    assert.ok(r.steps.length >= 2);
    // the first iteration is the H∞ design; μ ≤ σ̄, so its peak is below the H∞ norm reached
    for (const s of r.steps) assert.ok(s.muPeak <= s.achieved * (1 + 1e-6), `${s.muPeak} vs ${s.achieved}`);
    assert.ok(r.best.muPeak < 0.8 * r.steps[0].muPeak, `${r.best.muPeak} vs ${r.steps[0].muPeak}`);
    // the controller of the second iteration has the order of the plant and of D(s) and D(s)⁻¹
    assert.equal(r.steps[1].K.n, P.sys.n + 2);
    assert.equal(r.steps[0].method, WS.D[0][0] === 0 ? 'riccati' : 'lmi');
  }
});
