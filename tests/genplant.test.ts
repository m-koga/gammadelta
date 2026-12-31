// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The generalized plant of the settings: the plant of mixed sensitivity (with the channel of the uncertainty) and the
// plant of H∞ loop shaping, whose closed loops are the weighted functions of the loop
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freq, lft, series } from '../src/ts/034-ss.ts';
import { mixsynPlant } from '../src/ts/036-hinf.ts';
import { ncfPlant } from '../src/ts/037-loopshaping.ts';
import { weightS, weightT, weightU } from '../src/ts/050-models.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { genPlantOf, mixedPlant } from '../src/ts/093-genplant.ts';
import { weightISS } from '../src/ts/087-uncertainty.ts';

// the complex value of the entry (i, j) of a system at a frequency
const at = (G: Parameters<typeof freq>[0], w: number, i = 0, j = 0) => {
  const F = freq(G, w);
  return [F.re[i][j], F.im[i][j]];
};
const close = (a: number[], b: number[], tol = 1e-9) =>
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) <= tol * (1 + Math.hypot(b[0], b[1])), `${a} vs ${b}`);

test('without the uncertainty: the same plant as the one the mixed-sensitivity design uses', () => {
  const st = readState({}),
    r = analyze(st),
    w = st.w,
    P = mixedPlant(r.G, weightS(w), weightU(w), weightT(w), null),
    Q = mixsynPlant(r.G, weightS(w), weightU(w), weightT(w));
  assert.equal(P.nu, Q.nu);
  assert.equal(P.ny, Q.ny);
  for (const om of [0.01, 1, 30]) {
    const a = freq(P.sys, om),
      b = freq(Q.sys, om);
    a.re.forEach((row, i) => row.forEach((_, j) => close([a.re[i][j], a.im[i][j]], [b.re[i][j], b.im[i][j]])));
  }
});

test('with the uncertainty: the closed loop from w_Δ to z_Δ is −W_I T, and the rest are W_S S, W_u KS, W_T T', () => {
  const unc = { on: true, mode: 'mult', ranges: [{ key: 'JL', lo: 0.5, hi: 2 }], n: 5, delay: 0 },
    st = readState({ unc }),
    r = analyze(st),
    g = genPlantOf(st, r);
  assert.ok(g && !g.ncf);
  assert.deepEqual(
    g.inputs.map(p => p.name),
    ['w_Δ', 'w = r', 'u'],
  );
  assert.equal(g.outputs[0].name, 'z_Δ');
  const CL = lft(g.P, r.K),
    WI = weightISS(st.unc.wI);
  for (const om of [0.1, 3, 50]) {
    const L = at(series(r.K, r.G), om),
      den = [1 + L[0], L[1]],
      d2 = den[0] ** 2 + den[1] ** 2,
      S = [den[0] / d2, -den[1] / d2],
      T = [1 - S[0], -S[1]],
      mulc = (a: number[], b: number[]) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
      wi = at(WI, om);
    // rows z_Δ, z₁, z₂, z₃; columns w_Δ, w
    close(at(CL, om, 0, 0), mulc([-wi[0], -wi[1]], T));
    close(at(CL, om, 1, 1), mulc(at(weightS(st.w), om), S));
    close(at(CL, om, 3, 1), mulc(at(weightT(st.w), om), T));
    close(at(CL, om, 2, 1), mulc(at(weightU(st.w), om), mulc(at(r.K, om), S)));
  }
});

test('H∞ loop shaping: the plant of the normalized coprime factors of G_s = G W₁', () => {
  const st = readState({ ctrl: 'hinfls' }),
    r = analyze(st),
    g = genPlantOf(st, r);
  assert.ok(g && g.ncf && r.hls);
  const Q = ncfPlant(r.hls.Gs);
  assert.deepEqual(g.P, Q);
  assert.deepEqual(
    g.outputs.map(p => p.name),
    ['z₁ = y_s', 'z₂ = u_s', 'e = −y_s'],
  );
  const sum = (ps: { size: number }[]) => ps.reduce((s, p) => s + p.size, 0);
  assert.equal(sum(g.states), g.P.sys.n);
  assert.equal(sum(g.inputs), g.P.sys.m);
  assert.equal(sum(g.outputs), g.P.sys.p);
});

test('a multivariable plant: one weight on each channel, and the sizes of the parts add up', () => {
  const st = readState({ plant: 'distill' }),
    r = analyze(st),
    g = genPlantOf(st, r);
  assert.ok(g);
  const sum = (ps: { size: number }[]) => ps.reduce((s, p) => s + p.size, 0);
  assert.equal(sum(g.states), g.P.sys.n);
  assert.equal(sum(g.inputs), g.P.sys.m);
  assert.equal(sum(g.outputs), g.P.sys.p);
  assert.equal(g.P.nu, r.G.m);
  assert.equal(g.P.ny, r.G.p);
});
