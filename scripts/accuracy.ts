// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The accuracy of the computing layer against python-control and SLICOT: prints the tables of ACCURACY.md
import { readFileSync } from 'node:fs';
import type { Mat } from '../src/ts/030-matrix.ts';
import { csvd } from '../src/ts/032-svd.ts';
import { freq, lft, ss, tf } from '../src/ts/034-ss.ts';
import { h2norm, hinfnorm } from '../src/ts/035-norms.ts';
import { hinfLevel, hinfsyn, mixsynPlant } from '../src/ts/036-hinf.ts';
import { ncfController, ncfMargin, ncfPlant } from '../src/ts/037-loopshaping.ts';
import { hankelSV } from '../src/ts/038-balred.ts';

type Sys = { A: Mat; B: Mat; C: Mat; D: Mat };
const ref = JSON.parse(readFileSync(new URL('../tests/reference/values.json', import.meta.url), 'utf8')) as {
  versions: { control: string };
  systems: Record<
    string,
    { sys: Sys; hinf: number; h2: number | null; hsv: number[] | null; freq: { w: number; sv: number[] }[] }
  >;
};
const rel = (a: number, b: number) => Math.abs(a - b) / Math.max(1e-300, Math.abs(b));
const e = (x: number) => (x === 0 ? '0' : x.toExponential(1));

console.log(`Reference: python-control ${ref.versions.control} with slycot (SLICOT).\n`);
console.log('| System | n | ‖G‖∞ | rel. error | ‖G‖₂ rel. error | Hankel σ max rel. error | σ(G(jω)) max rel. error |');
console.log('|---|---|---|---|---|---|---|');
for (const [name, r] of Object.entries(ref.systems)) {
  const G = ss(r.sys.A, r.sys.B, r.sys.C, r.sys.D),
    h = hinfnorm(G).norm,
    h2 = r.h2 === null ? '—' : e(rel(h2norm(G), r.h2)),
    hsv = r.hsv ? e(Math.max(...hankelSV(G).map((x, i) => Math.abs(x - r.hsv![i]) / r.hsv![0]))) : '—',
    sv = Math.max(...r.freq.flatMap(f => csvd(freq(G, f.w)).s.map((x, i) => rel(x, f.sv[i]) || 0)));
  console.log(`| ${name} | ${G.n} | ${r.hinf.toPrecision(8)} | ${e(rel(h, r.hinf))} | ${h2} | ${hsv} | ${e(sv)} |`);
}

const twoInertia = ss(
  [
    [-2.2, 0.2, -1000],
    [0.1, -1.1, 500],
    [1, -1, 0],
  ],
  [[100], [0], [0]],
  [[1, 0, 0]],
  [[0]],
);
console.log('\n| Synthesis | γ_opt | test at 0.99 γ_opt | test at 1.01 γ_opt | γ of K | ‖F_l(P, K)‖∞ |');
console.log('|---|---|---|---|---|---|');
const cases: [string, ReturnType<typeof mixsynPlant>][] = [
  [
    '1/(s+1)², W_S, W_u, W_T',
    mixsynPlant(tf([1], [1, 2, 1]), tf([0.5], [1, 0.01]), tf([0.1], [1]), tf([1, 1], [0.1, 1])),
  ],
  [
    'two-inertia, W_S, W_u, W_T',
    mixsynPlant(twoInertia, tf([20], [1, 0.1]), tf([0.01], [1]), tf([1, 20], [0.02, 200])),
  ],
];
for (const [name, P] of cases) {
  const r = hinfsyn(P);
  console.log(
    `| ${name} | ${r.gammaOpt.toPrecision(6)} | ${hinfLevel(P, 0.99 * r.gammaOpt).ok ? 'passes' : 'fails'} | ${hinfLevel(P, 1.01 * r.gammaOpt).ok ? 'passes' : 'fails'} | ${r.gamma.toPrecision(6)} | ${hinfnorm(lft(P, r.K)).norm.toPrecision(6)} |`,
  );
}
console.log('\n| Loop shaping | γ_min | γ of K | ‖[I; K](I + GK)⁻¹[I G]‖∞ |');
console.log('|---|---|---|---|');
for (const [name, Gs] of [
  ['10/(s² + 0.5s + 4)', tf([10], [1, 0.5, 4])],
  ['2/(s + 1)', tf([2], [1, 1])],
] as const) {
  const m = ncfMargin(Gs)!,
    { K, gamma } = ncfController(Gs);
  console.log(
    `| ${name} | ${m.gammaMin.toPrecision(6)} | ${gamma.toPrecision(6)} | ${hinfnorm(lft(ncfPlant(Gs), K)).norm.toPrecision(6)} |`,
  );
}
