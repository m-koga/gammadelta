// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Numerical accuracy of GammaDelta's computing layer (see ACCURACY.md): compares it with python-control and slycot
// (SLICOT), whose values tests/reference/make.py wrote into tests/reference/values.json, and with analytic solutions,
// and checks the H∞ designs by the properties they must have. Prints the tables of ACCURACY.md (or, with --lang=ja,
// of ACCURACY.ja.md) as Markdown. Usage: npm run accuracy [-- --lang=ja]   (a few seconds; no Python)
import { readFileSync } from 'node:fs';
import type { Mat } from '../src/ts/030-matrix.ts';
import { csvd } from '../src/ts/032-svd.ts';
import { care, normF, ricResidual } from '../src/ts/033-riccati.ts';
import { freq, lft, ss, tf, type SS } from '../src/ts/034-ss.ts';
import { h2norm, hinfnorm } from '../src/ts/035-norms.ts';
import { hinfLevel, hinfsyn, mixsynPlant } from '../src/ts/036-hinf.ts';
import { ncfController, ncfMargin, ncfPlant } from '../src/ts/037-loopshaping.ts';
import { balred, hankelSV } from '../src/ts/038-balred.ts';
import { kharitonovTest } from '../src/ts/039-kharitonov.ts';
import { stepResponse } from '../src/ts/070-response.ts';
import { c2d, dfreq } from '../src/ts/071-discrete.ts';
import { margins } from '../src/ts/085-margins.ts';
import { defaultState } from '../src/ts/060-state.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { MODELS, weightS, weightT, weightU } from '../src/ts/050-models.ts';
import { lyap } from '../src/ts/033-riccati.ts';
import { add, eig, mul, scale, transpose, eye } from '../src/ts/030-matrix.ts';
import { cmat } from '../src/ts/031-complex.ts';
import { lmi, sdp, symVar } from '../src/ts/044-sdp.ts';
import { ureal, ugrid, uss } from '../src/ts/043-ulft.ts';
import { mu, muFreq, specRadius } from '../src/ts/045-mu.ts';
import { paramMargin } from '../src/ts/046-param-margin.ts';
import { scaled } from '../src/ts/034-ss.ts';
import { dfit } from '../src/ts/047-dfit.ts';
import { hinfLmi } from '../src/ts/048-hinflmi.ts';
import { analyze } from '../src/ts/090-analysis.ts';
import { h2Control, kalmanFilter, lqrGain, samePoles } from '../src/ts/102-h2-kalman.ts';
import { lqgGeneral, ltrLoops } from '../src/ts/103-lqg-ltr.ts';
import { hankelApprox, hankelNorm, leftCoprime, stabilityMargin } from '../src/ts/105-reduction.ts';
import { parallel } from '../src/ts/034-ss.ts';
import { dhinfnorm, liftPlant, toContinuous } from '../src/ts/106-sampled.ts';

const ja = process.argv.includes('--lang=ja');
const tr = (en: string, j: string) => (ja ? j : en);
type Sys = { A: Mat; B: Mat; C: Mat; D: Mat };
type Pt = { w: number; re: number; im: number };
const ref = JSON.parse(readFileSync(new URL('../tests/reference/values.json', import.meta.url), 'utf8')) as {
  versions: { control: string };
  systems: Record<
    string,
    { sys: Sys; hinf: number; h2: number | null; hsv: number[] | null; freq: { w: number; sv: number[] }[] }
  >;
  care: { A: Mat; B: Mat; Q: Mat; R: Mat; X: Mat };
  margins: Record<string, { sys: Sys; gm: number | null; pm: number; wpc: number | null; wgc: number }>;
  step: { sys: Sys; tEnd: number; y: number[] };
  c2d: { sys: Sys; Ts: number; methods: Record<'tustin' | 'zoh', Pt[]> };
  balred: { sys: Sys; r: number; freq: Pt[] };
};
const sysOf = (s: Sys) => ss(s.A, s.B, s.C, s.D);
const rel = (a: number, b: number) => Math.abs(a - b) / Math.max(1e-300, Math.abs(b));
const e = (x: number) => (x === 0 ? '0' : x.toExponential(1));
const crel = (re: number, im: number, p: Pt) => Math.hypot(re - p.re, im - p.im) / Math.hypot(p.re, p.im);
const out: string[] = [];
const table = (title: string, head: string[], rows: string[][]) => {
  out.push(`### ${title}`, '', `| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`);
  for (const r of rows) out.push(`| ${r.join(' | ')} |`);
  out.push('');
};

// 1. norms, Hankel singular values and singular values of the frequency response, against python-control and SLICOT
table(
  tr(
    'Norms and singular values (against python-control and SLICOT)',
    'ノルムと特異値（python-control・SLICOT と比較）',
  ),
  [
    tr('System', '系'),
    'n',
    '‖G‖∞',
    tr('‖G‖∞ rel. error', '‖G‖∞ 相対誤差'),
    tr('‖G‖₂ rel. error', '‖G‖₂ 相対誤差'),
    tr('Hankel σ max rel. error', 'ハンケル特異値 最大相対誤差'),
    tr('σ(G(jω)) max rel. error', 'σ(G(jω)) 最大相対誤差'),
  ],
  Object.entries(ref.systems).map(([name, r]) => {
    const G = sysOf(r.sys),
      h = hinfnorm(G).norm,
      h2 = r.h2 === null ? '—' : e(rel(h2norm(G), r.h2)),
      hsv = r.hsv ? e(Math.max(...hankelSV(G).map((x, i) => Math.abs(x - r.hsv![i]) / r.hsv![0]))) : '—',
      sv = Math.max(...r.freq.flatMap(f => csvd(freq(G, f.w)).s.map((x, i) => rel(x, f.sv[i]) || 0)));
    return [name, `${G.n}`, r.hinf.toPrecision(8), e(rel(h, r.hinf)), h2, hsv, e(sv)];
  }),
);

// 2. the Riccati equation of LQR
{
  const c = ref.care,
    X = care(c.A, c.B, c.Q, c.R)!,
    diff = normF(X.map((r, i) => r.map((x, j) => x - c.X[i][j]))) / normF(c.X),
    Binv = c.B.map(r => r.map(x => x / c.R[0][0])),
    BRB = c.A.map((_, i) => c.A.map((__, j) => c.B[i][0] * Binv[j][0])),
    res = normF(ricResidual(c.A, BRB, c.Q, X)) / normF(c.Q);
  table(
    tr('Riccati equation of LQR (against control.care)', 'LQR のリッカチ方程式（control.care と比較）'),
    [
      tr('Equation', '方程式'),
      tr('‖X − X_ref‖F / ‖X_ref‖F', '‖X − X_ref‖F / ‖X_ref‖F'),
      tr('residual / ‖Q‖F', '残差 / ‖Q‖F'),
    ],
    [['A = [0 1; −2 −3], B = [0; 1], Q = diag(10, 1), R = 0.5', e(diff), e(res)]],
  );
}

// 3. stability margins of two loops
{
  const names: Record<string, [string, string]> = {
    'motor-pi': ['two-inertia (motor speed) × PI 0.2 + 1/s', '2 慣性系（モーター速度）× PI 0.2 + 1/s'],
    type3: ['4/(s(s + 1)(s + 2))', '4/(s(s + 1)(s + 2))'],
  };
  table(
    tr('Stability margins (against control.stability_margins)', '安定余裕（control.stability_margins と比較）'),
    [
      tr('Loop', 'ループ'),
      tr('PM [deg]', '位相余裕 [deg]'),
      tr('PM error [deg]', '位相余裕の誤差 [deg]'),
      tr('ω_gc rel. error', 'ω_gc 相対誤差'),
      tr('GM [dB]', 'ゲイン余裕 [dB]'),
      tr('GM rel. error', 'ゲイン余裕 相対誤差'),
      tr('ω_pc rel. error', 'ω_pc 相対誤差'),
    ],
    Object.entries(ref.margins).map(([k, r]) => {
      const m = margins(sysOf(r.sys)),
        fin = r.gm !== null;
      return [
        ja ? names[k][1] : names[k][0],
        r.pm.toFixed(4),
        e(Math.abs(m.pm - r.pm)),
        e(rel(m.wgc, r.wgc)),
        fin ? (20 * Math.log10(r.gm!)).toFixed(4) : '∞',
        fin ? e(rel(m.gm, r.gm!)) : m.gm === Infinity ? tr('∞ (same)', '∞（一致）') : String(m.gm),
        fin ? e(rel(m.wpc, r.wpc!)) : '—',
      ];
    }),
  );
}

// 4. time and discrete responses, and model reduction
{
  const s = ref.step,
    T = sysOf(s.sys),
    y = stepResponse(T, s.tEnd, s.y.length - 1).y[0],
    yMax = Math.max(...s.y.map(Math.abs)),
    stepErr = Math.max(...y.map((v, k) => Math.abs(v - s.y[k]))) / yMax;
  const K = sysOf(ref.c2d.sys),
    disc = (['tustin', 'zoh'] as const).map(m => {
      const Kd = c2d(K, ref.c2d.Ts, m);
      return Math.max(
        ...ref.c2d.methods[m].map(p => {
          const F = dfreq(Kd, p.w, ref.c2d.Ts);
          return crel(F.re[0][0], F.im[0][0], p);
        }),
      );
    });
  const Gr = balred(sysOf(ref.balred.sys), ref.balred.r).sys,
    brErr = Math.max(
      ...ref.balred.freq.map(p => {
        const F = freq(Gr, p.w);
        return crel(F.re[0][0], F.im[0][0], p);
      }),
    );
  table(
    tr(
      'Responses, discretization and reduction (against python-control)',
      '応答・離散化・低次元化（python-control と比較）',
    ),
    [tr('Computation', '計算'), tr('Compared', '比べたもの'), tr('max rel. error', '最大相対誤差')],
    [
      [
        tr('Step response of the closed loop T (two-inertia × PI)', '閉ループ T のステップ応答（2 慣性系 × PI）'),
        tr('501 times on 0–1 s (error / ‖y‖∞)', '0〜1 s の 501 時刻（誤差 / ‖y‖∞）'),
        e(stepErr),
      ],
      [
        tr('Tustin discretization of a 3rd-order controller, T = 0.01 s', '3 次の制御器の双一次変換，T = 0.01 s'),
        tr('K(e^{jωT}) at ω = 1, 10, 100', 'ω = 1, 10, 100 の K(e^{jωT})'),
        e(disc[0]),
      ],
      [
        tr('Zero-order-hold discretization of the same controller', '同じ制御器の零次ホールド離散化'),
        tr('K(e^{jωT}) at ω = 1, 10, 100', 'ω = 1, 10, 100 の K(e^{jωT})'),
        e(disc[1]),
      ],
      [
        tr(
          'Balanced truncation of the two-inertia system (load) to 2 states',
          '2 慣性系（負荷側）の平衡化打ち切り（2 状態）',
        ),
        tr('G_r(jω) at ω = 0.1, 1, 10, 30, 100', 'ω = 0.1, 1, 10, 30, 100 の G_r(jω)'),
        e(brErr),
      ],
    ],
  );
}

// 5. against analytic solutions
{
  const z = 0.005,
    lowdamp = tf([1], [1, 2 * z, 1]),
    lag = tf([1], [1, 2]),
    first = tf([1], [1, 1]),
    st = stepResponse(first, 5, 500),
    stErr = Math.max(...st.y[0].map((v, k) => Math.abs(v - (1 - Math.exp(-st.t[k]))))),
    Ts = 0.1,
    dPole = c2d(first, Ts, 'zoh').A[0][0],
    kh = kharitonovTest([1, 3, 2, 1], [2, 5, 4, 1]),
    integral = (o: Record<string, unknown>) => analyze(readState(o)).perf!.integral,
    khUn = kharitonovTest([1, 1, 0.5, 1], [3, 2, 1, 1]);
  table(
    tr('Against analytic solutions', '解析解と比較'),
    [tr('Computation', '計算'), tr('Exact value', '厳密な値'), tr('error', '誤差')],
    [
      [
        tr('‖1/(s² + 2ζs + 1)‖∞, ζ = 0.005', '‖1/(s² + 2ζs + 1)‖∞，ζ = 0.005'),
        '1/(2ζ√(1 − ζ²))',
        `${e(rel(hinfnorm(lowdamp).norm, 1 / (2 * z * Math.sqrt(1 - z * z))))} ${tr('(rel.)', '（相対）')}`,
      ],
      ['‖1/(s + 2)‖₂', '1/2', `${e(rel(h2norm(lag), 0.5))} ${tr('(rel.)', '（相対）')}`],
      [
        tr('Step response of 1/(s + 1), 501 times on 0–5 s', '1/(s + 1) のステップ応答，0〜5 s の 501 時刻'),
        '1 − e^{−t}',
        `${e(stErr)} ${tr('(abs.)', '（絶対）')}`,
      ],
      [
        tr('Pole of 1/(s + 1) by zero-order hold, T = 0.1 s', '1/(s + 1) の零次ホールド離散化の極，T = 0.1 s'),
        'e^{−T}',
        `${e(rel(dPole, Math.exp(-Ts)))} ${tr('(rel.)', '（相対）')}`,
      ],
      ...(
        [
          [{}, tr('mixed sensitivity, two-inertia system', '混合感度，2 慣性系'), '0'],
          [{ ctrl: 'pid' }, tr('PID, two-inertia system', 'PID，2 慣性系'), '−(π/2) lim sL(s)'],
          [
            { plant: 'upole', ctrl: 'pid', pid: { kp: 3, ki: 1, kd: 0, tau: 0.001 } },
            tr('PI, unstable 1st order', 'PI，不安定な 1 次系'),
            'π p − (π/2) lim sL(s)',
          ],
        ] as const
      ).map(([o, name, exact]) => {
        const it = integral(o);
        return [
          `${tr('Sensitivity integral', '感度積分')} ∫₀^∞ ln\\|S(jω)\\| dω${tr(': ', '：')}${name}`,
          exact,
          `${e(Math.abs(it.value - it.formula!) / Math.max(1, Math.abs(it.formula!)))} ${tr('(rel. or abs.)', '（相対または絶対）')}`,
        ];
      }),
      [
        tr('Kharitonov: s³ + [2, 4]s² + [3, 5]s + [1, 2]', 'ハリトノフ：s³ + [2, 4]s² + [3, 5]s + [1, 2]'),
        tr('robustly stable', 'ロバスト安定'),
        kh.robust ? tr('same', '一致') : tr('differs', '不一致'),
      ],
      [
        tr('Kharitonov: s³ + [0.5, 1]s² + [1, 2]s + [1, 3]', 'ハリトノフ：s³ + [0.5, 1]s² + [1, 2]s + [1, 3]'),
        tr('not robustly stable', 'ロバスト安定でない'),
        !khUn.robust ? tr('same', '一致') : tr('differs', '不一致'),
      ],
    ],
  );
}

// 6. H∞ synthesis, checked by the properties it must have
const twoInertia: SS = ss(
  [
    [-2.2, 0.2, -1000],
    [0.1, -1.1, 500],
    [1, -1, 0],
  ],
  [[100], [0], [0]],
  [[1, 0, 0]],
  [[0]],
);
const pass = (ok: boolean) => (ok ? tr('passes', '満たす') : tr('fails', '満たさない'));
table(
  tr('H∞ synthesis (mixed sensitivity), checked by its properties', 'H∞ 制御器の設計（混合感度）：性質による確認'),
  [
    tr('Problem', '問題'),
    'γ_opt',
    tr('condition at 0.99 γ_opt', '0.99 γ_opt での存在条件'),
    tr('condition at 1.01 γ_opt', '1.01 γ_opt での存在条件'),
    tr('γ of K', 'K の γ'),
    '‖F_l(P, K)‖∞',
  ],
  (
    [
      [
        '1/(s+1)², W_S, W_u, W_T',
        mixsynPlant(tf([1], [1, 2, 1]), tf([0.5], [1, 0.01]), tf([0.1], [1]), tf([1, 1], [0.1, 1])),
      ],
      [
        tr('two-inertia, W_S, W_u, W_T', '2 慣性系，W_S, W_u, W_T'),
        mixsynPlant(twoInertia, tf([20], [1, 0.1]), tf([0.01], [1]), tf([1, 20], [0.02, 200])),
      ],
    ] as [string, ReturnType<typeof mixsynPlant>][]
  ).map(([name, P]) => {
    const r = hinfsyn(P);
    return [
      name,
      r.gammaOpt.toPrecision(6),
      pass(hinfLevel(P, 0.99 * r.gammaOpt).ok),
      pass(hinfLevel(P, 1.01 * r.gammaOpt).ok),
      r.gamma.toPrecision(6),
      hinfnorm(lft(P, r.K)).norm.toPrecision(6),
    ];
  }),
);
table(
  tr('H∞ loop shaping, checked by its properties', 'H∞ ループ整形：性質による確認'),
  [tr('Shaped plant', '整形した制御対象'), 'γ_min', tr('γ of K', 'K の γ'), '‖[I; K](I + GK)⁻¹[I G]‖∞'],
  (
    [
      ['10/(s² + 0.5s + 4)', tf([10], [1, 0.5, 4])],
      ['2/(s + 1)', tf([2], [1, 1])],
    ] as const
  ).map(([name, Gs]) => {
    const m = ncfMargin(Gs)!,
      { K, gamma } = ncfController(Gs);
    return [name, m.gammaMin.toPrecision(6), gamma.toPrecision(6), hinfnorm(lft(ncfPlant(Gs), K)).norm.toPrecision(6)];
  }),
);
// 8. semidefinite programs (LMIs), against the solutions known in other ways
{
  const A = [
      [0, 1],
      [-2, -3],
    ],
    Q = [
      [1, 0],
      [0, 2],
    ],
    S = [
      [2, 1, 0],
      [1, 3, 1],
      [0, 1, 4],
    ],
    G = ss(
      [
        [0, 1],
        [-4, -0.8],
      ],
      [[0], [4]],
      [[1, 0]],
      [[0]],
    ),
    lyapX = lyap(A, Q),
    rl = sdp(
      lmi([1, 0, 1], [x => scale(add(add(mul(transpose(A), symVar(x, 0, 2)), mul(symVar(x, 0, 2), A)), Q), -1)]),
    ),
    re = sdp(lmi([1], [x => add(scale(eye(3), x[0]), scale(S, -1))])),
    rb = sdp(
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
                [XB[0][0], XB[1][0], -g, 0],
                [G.C[0][0], G.C[0][1], 0, -g],
              ],
              -1,
            );
          },
          x => symVar(x, 0, 2),
        ],
      ),
    ),
    lmax = Math.max(...eig(S).map(z => z.re)),
    hinf = hinfnorm(G).norm;
  table(
    tr(
      'Semidefinite programs (LMIs), against solutions known otherwise',
      '半正定値計画（LMI）：ほかの方法で求めた解との比較',
    ),
    [tr('Problem', '問題'), tr('LMI', 'LMI'), tr('Reference', '参照'), tr('Relative error', '相対誤差')],
    [
      [
        tr('least tr X with AᵀX + XA + Q ⪯ 0', 'AᵀX + XA + Q ⪯ 0 の最小の tr X'),
        rl.cost.toPrecision(10),
        (lyapX[0][0] + lyapX[1][1]).toPrecision(10),
        e(rel(rl.cost, lyapX[0][0] + lyapX[1][1])),
      ],
      [tr('largest eigenvalue', '最大固有値'), re.cost.toPrecision(10), lmax.toPrecision(10), e(rel(re.cost, lmax))],
      [
        tr('H∞ norm by the bounded real lemma', '有界実補題による H∞ ノルム'),
        rb.cost.toPrecision(10),
        hinf.toPrecision(10),
        e(rel(rb.cost, hinf)),
      ],
    ],
  );
}
// 9. the structured singular value, against the cases where μ is known
{
  const M3 = cmat(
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
    ),
    u = [1, -2, 0.5],
    v = [0.4, 1, -3],
    R1 = cmat(u.map(a => v.map(b => a * b))),
    sum = u.reduce((t, a, i) => t + Math.abs(a * v[i]), 0),
    sc = (kind: 'real' | 'complex', k: number, name: string) => ({ name, kind, rows: k, cols: k }),
    three = (kind: 'real' | 'complex') => [sc(kind, 1, 'a'), sc(kind, 1, 'b'), sc(kind, 1, 'c')],
    rho = specRadius(M3),
    rr = mu(R1, three('real')),
    rc = mu(R1, three('complex')),
    rp = mu(M3, [sc('complex', 3, 'd')]),
    r3 = mu(M3, three('complex')),
    U = ugrid([
      [-1, 0, 0, ureal('k', 1, 0.5)],
      [1, -1, 0, 0],
      [0, 1, -1, 0],
      [0, 0, 1, 0],
    ]),
    I = uss(U, 3),
    Mlag = lft({ sys: I.sys, nu: 1, ny: 1 }, scaled(tf([4], [1]), -1)),
    pm = paramMargin(Mlag, I.blocks),
    mf = muFreq(Mlag, I.blocks, [Math.sqrt(3)]),
    // a lightly damped resonance, 1/(s² + 2ζω₀s + ω₀²), ζ = 0.001, on 20 frequencies from 0.1 to 10: its peak
    // 1/(2ζω₀²√(1 − ζ²)) lies between two of them
    zr = 0.001,
    w0 = 1.2345,
    Gr = ss(
      [
        [0, 1],
        [-w0 * w0, -2 * zr * w0],
      ],
      [[0], [1]],
      [[1, 0]],
      [[0]],
    ),
    wr = Array.from({ length: 20 }, (_, i) => 10 ** (-1 + (2 * i) / 19)),
    fb = [{ name: 'F', kind: 'full' as const, rows: 1, cols: 1 }],
    resGrid = muFreq(Gr, fb, wr),
    resFine = muFreq(Gr, fb, wr, { refine: true }),
    resPeak = 1 / (2 * zr * w0 * w0 * Math.sqrt(1 - zr * zr));
  const row = (name: string, lo: number, up: number, exact: number) => [
    name,
    lo.toPrecision(6),
    up.toPrecision(6),
    exact.toPrecision(6),
    e(rel(up, exact)),
  ];
  table(
    tr(
      'Structured singular value μ, against the cases where it is known',
      '構造化特異値 μ：値のわかっている場合との比較',
    ),
    [
      tr('Case', '場合'),
      tr('Lower bound', '下界'),
      tr('Upper bound', '上界'),
      tr('Exact', '厳密な値'),
      tr('Relative error of the upper bound', '上界の相対誤差'),
    ],
    [
      row(
        tr('rank one, three real scalars: Σ∣u_i v_i∣', '階数 1、実スカラー 3 つ：Σ∣u_i v_i∣'),
        rr.lower,
        rr.upper,
        sum,
      ),
      row(
        tr('rank one, three complex scalars: Σ∣u_i v_i∣', '階数 1、複素スカラー 3 つ：Σ∣u_i v_i∣'),
        rc.lower,
        rc.upper,
        sum,
      ),
      row(tr('one repeated complex scalar: ρ(M)', '繰り返しのある複素スカラー 1 つ：ρ(M)'), rp.lower, rp.upper, rho),
      row(tr('three complex scalars (upper bound = μ)', '複素スカラー 3 つ（上界 = μ）'), r3.lower, r3.upper, r3.lower),
      row(
        tr('k/(s + 1)³, k = 1 ± 0.5, gain 4: peak at √3', 'k/(s + 1)³、k = 1 ± 0.5、ゲイン 4：√3 での山'),
        pm.muLower,
        mf.peakUpper.value,
        0.5,
      ),
      row(
        tr(
          'resonance ζ = 0.001, 20 frequencies: peak on the grid alone',
          '共振 ζ = 0.001、周波数 20 点：格子だけでの山',
        ),
        resGrid.peakLower.value,
        resGrid.peakUpper.value,
        resPeak,
      ),
      row(
        tr(
          `resonance ζ = 0.001: peak with the grid refined (${resFine.w.length - wr.length} more)`,
          `共振 ζ = 0.001：格子を細かくしたときの山（${resFine.w.length - wr.length} 点追加）`,
        ),
        resFine.peakLower.value,
        resFine.peakUpper.value,
        resPeak,
      ),
    ],
  );
}
// 10. the fit of the scalings and H∞ control by LMIs (the parts of D–K iteration), against known answers and the Riccati design
{
  const D = tf([2, 2], [1, 10]),
    ws = Array.from({ length: 40 }, (_, i) => 10 ** (-1 + (3 * i) / 39)),
    mag = ws.map(om => Math.hypot(freq(D, om).re[0][0], freq(D, om).im[0][0])),
    f = dfit(ws, mag, 1),
    fitErr = Math.max(rel(f.k, 2), rel(f.zeros[0], 1), rel(f.poles[0], 10)),
    Gp = tf([2], [0.2, 1.2, 1]),
    P0 = mixsynPlant(Gp, tf([0.5], [1, 0.005]), tf([0.1], [1]), null),
    P1 = mixsynPlant(Gp, tf([0.5, 1], [1, 0.01]), tf([0.1], [1]), null),
    ric = hinfsyn(P0),
    l0 = hinfLmi(P0),
    l1 = hinfLmi(P1),
    // the mixed-sensitivity plants of the example systems with the default weights (poles of the weights far apart:
    // 0.025 and 6000 rad/s), where one of X, Y grows without bound as γ approaches γ_opt
    w0 = defaultState().w,
    mixed = (['twoMotor', 'msd', 'lag'] as const).map(k => {
      const P = mixsynPlant(MODELS[k].sys(defaultState().p[k]), weightS(w0), weightU(w0), weightT(w0));
      return { k, ric: hinfsyn(P), lmi: hinfLmi(P) };
    });
  table(
    tr(
      'The parts of D–K iteration: the fit of a scaling and H∞ control by LMIs',
      'D–K 反復の部品：スケーリングの当てはめと LMI による H∞ 制御',
    ),
    [
      tr('Computation', '計算'),
      tr('Result', '結果'),
      tr('Reference', '参照'),
      tr('Relative error or check', '相対誤差または確認'),
    ],
    [
      [
        tr(
          'fit of ∣D(jω)∣ of D(s) = 2(s + 1)/(s + 10), order 1',
          'D(s) = 2(s + 1)/(s + 10) の ∣D(jω)∣ の当てはめ（1 次）',
        ),
        `k = ${f.k.toPrecision(8)}, z = ${f.zeros[0].toPrecision(8)}, p = ${f.poles[0].toPrecision(8)}`,
        'k = 2, z = 1, p = 10',
        e(fitErr),
      ],
      [
        tr('γ_opt by LMIs (D₁₁ = 0)', 'LMI による γ_opt（D₁₁ = 0）'),
        l0.gammaOpt.toPrecision(6),
        `${ric.gammaOpt.toPrecision(6)} ${tr('(Riccati, bisection to 10⁻³)', '（リカッチ、二分法 10⁻³）')}`,
        e(rel(l0.gammaOpt, ric.gammaOpt)),
      ],
      [
        tr('controller by LMIs (D₁₁ = 0): ‖F_l(P, K)‖∞ < γ', 'LMI による制御器（D₁₁ = 0）：‖F_l(P, K)‖∞ < γ'),
        l0.achieved.toPrecision(6),
        `γ = ${l0.gamma.toPrecision(6)}`,
        pass(l0.achieved < l0.gamma),
      ],
      [
        tr('controller by LMIs (D₁₁ ≠ 0): ‖F_l(P, K)‖∞ < γ', 'LMI による制御器（D₁₁ ≠ 0）：‖F_l(P, K)‖∞ < γ'),
        l1.achieved.toPrecision(6),
        `γ = ${l1.gamma.toPrecision(6)}`,
        pass(l1.achieved < l1.gamma),
      ],
      ...mixed.flatMap(({ k, ric: rc, lmi: lm }): string[][] => [
        [
          tr(`γ_opt by LMIs, mixed sensitivity of ${k}`, `LMI による γ_opt、${k} の混合感度`),
          lm.gammaOpt.toPrecision(6),
          `${rc.gammaOpt.toPrecision(6)} ${tr('(Riccati, bisection to 10⁻⁴)', '（リカッチ、二分法 10⁻⁴）')}`,
          e(rel(lm.gammaOpt, rc.gammaOpt)),
        ],
        [
          tr(
            `controller by LMIs, mixed sensitivity of ${k}: ‖F_l(P, K)‖∞ < γ`,
            `LMI による制御器、${k} の混合感度：‖F_l(P, K)‖∞ < γ`,
          ),
          lm.achieved.toPrecision(6),
          `γ = ${lm.gamma.toPrecision(6)}`,
          pass(lm.achieved < lm.gamma),
        ],
      ]),
    ],
  );
}
// 11. the Kalman filter, the LQR and the H2 (LQG) controller, against closed forms and their own identities
{
  const a = 2,
    b = 3,
    W = 0.5,
    V = 0.1,
    rho = 0.2,
    G1 = ss([[-a]], [[b]], [[1]], [[0]]),
    P1 = V * (-a + Math.sqrt(a * a + (b * b * W) / V)),
    X1 = ((rho * rho) / (b * b)) * (-a + Math.sqrt(a * a + (b * b) / (rho * rho))),
    kal = kalmanFilter(G1, W, V)!,
    reg = lqrGain(G1, rho)!,
    doyle = lqgGeneral(
      {
        A: [
          [1, 1],
          [0, 1],
        ],
        B: [[0], [1]],
        C: [[1, 0]],
      },
      {
        Q: [
          [100, 100],
          [100, 100],
        ],
        R: [[1]],
        Bw: [[1], [1]],
        W: [[100]],
        V: [[1]],
      },
    )!,
    fDoyle = 2 + Math.sqrt(104),
    ltr = ltrLoops(MODELS.twoLoad.sys(defaultState().p.twoLoad), { W: 0.01, V: 0.01, rho: 0.1, q: [0] })!,
    lqg = (['twoMotor', 'msd', 'lag'] as const).map(k => ({
      k,
      h: h2Control(MODELS[k].sys(defaultState().p[k]), 0.01, 0.01, 0.1)!,
    }));
  table(
    tr('H2 control and the Kalman filter', 'H2 制御とカルマンフィルタ'),
    [
      tr('Computation', '計算'),
      tr('Result', '結果'),
      tr('Reference', '参照'),
      tr('Relative error or check', '相対誤差または確認'),
    ],
    [
      [
        tr(
          'error covariance P of ẋ = −2x + 3(u + w), W = 0.5, V = 0.1',
          'ẋ = −2x + 3(u + w) の誤差共分散 P（W = 0.5，V = 0.1）',
        ),
        kal.P[0][0].toPrecision(10),
        `${P1.toPrecision(10)} ${tr('(closed form)', '（閉じた式）')}`,
        e(rel(kal.P[0][0], P1)),
      ],
      [
        tr('LQR gain K of the same plant, ρ = 0.2', '同じ系の LQR のゲイン K（ρ = 0.2）'),
        reg.K[0][0].toPrecision(10),
        `${((b * X1) / (rho * rho)).toPrecision(10)} ${tr('(closed form)', '（閉じた式）')}`,
        e(rel(reg.K[0][0], (b * X1) / (rho * rho))),
      ],
      [
        tr("gains of Doyle's example, q = σ = 100", 'Doyle の例のゲイン（q = σ = 100）'),
        `${doyle.K[0][0].toPrecision(10)}, ${doyle.L[0][0].toPrecision(10)}`,
        `${fDoyle.toPrecision(10)} = 2 + √104`,
        e(Math.max(rel(doyle.K[0][0], fDoyle), rel(doyle.L[0][0], fDoyle))),
      ],
      [
        tr(
          'margins of the LQR loop of twoLoad: gains [≤ 1/2, ∞), PM ≥ 60°, min ∣1 + L∣ ≥ 1',
          'twoLoad の LQR ループの余裕：ゲイン [≤ 1/2, ∞)，位相余裕 ≥ 60°，∣1 + L∣ の最小 ≥ 1',
        ),
        `[${ltr.lqr.m.low.toPrecision(4)}, ∞), ${ltr.lqr.m.pm.toPrecision(4)}°, ${ltr.lqr.m.vm.toPrecision(6)}`,
        tr('the guaranteed margins', '保証された余裕'),
        pass(ltr.lqr.m.low <= 0.5 && ltr.lqr.m.high === Infinity && ltr.lqr.m.pm >= 60 && ltr.lqr.m.vm >= 1 - 1e-9),
      ],
      ...lqg.flatMap(({ k, h }): string[][] => [
        [
          tr(
            `H2 norm² of the LQG loop of ${k} (W = V = 0.01, ρ = 0.1)`,
            `${k} の LQG ループの H2 ノルムの 2 乗（W = V = 0.01，ρ = 0.1）`,
          ),
          (h.h2 ** 2).toPrecision(10),
          `${(h.est + h.con).toPrecision(10)} = tr(CᵀCP) + tr(XLVLᵀ)`,
          e(rel(h.h2 ** 2, h.est + h.con)),
        ],
        [
          tr(`closed-loop poles of ${k} = those of A − BK and A − LC`, `${k} の閉ループの極 = A − BK と A − LC の極`),
          String(h.poles.length),
          tr('the separation', '分離'),
          pass(samePoles(h.poles, h.reg.poles, h.kal.poles)),
        ],
      ]),
    ],
  );
}
// 12. model reduction: the optimal Hankel norm approximation, the normalized coprime factors, the stability margin
{
  const conv = (...ps: number[][]) =>
      ps.reduce((a, b) => {
        const r = new Array<number>(a.length + b.length - 1).fill(0);
        a.forEach((x, i) => b.forEach((y, j) => (r[i + j] += x * y)));
        return r;
      }),
    G5 = tf([1, 3, 10, 4, 2], conv([1, 0.5], [1, 2], [1, 5], [1, 1, 4])),
    hsv = hankelSV(G5),
    Gu = tf([1, 2], [1, -1, 3]),
    F = leftCoprime(Gu)!,
    w = Array.from({ length: 200 }, (_, i) => 10 ** (-3 + (6 * i) / 199)),
    norm1 = Math.max(
      ...w.map(om => {
        const f = freq(F, om);
        return Math.abs(f.re[0][0] ** 2 + f.im[0][0] ** 2 + f.re[0][1] ** 2 + f.im[0][1] ** 2 - 1);
      }),
    ),
    b = stabilityMargin(tf([1], [1, 0]), tf([1], [1]));
  table(
    tr('Model reduction', 'モデルの低次元化'),
    [
      tr('Computation', '計算'),
      tr('Result', '結果'),
      tr('Reference', '参照'),
      tr('Relative error or check', '相対誤差または確認'),
    ],
    [
      ...[1, 2, 3, 4].flatMap((r): string[][] => {
        const h = hankelApprox(G5, r),
          E = parallel(G5, scaled(h.sys, -1)),
          hn = hankelNorm(E),
          inf = hinfnorm(E).norm;
        return [
          [
            tr(
              `Hankel norm approximation of a fifth-order system, r = ${r}: ‖G − G_r‖_H`,
              `5 次の系のハンケルノルム近似（r = ${r}）：‖G − G_r‖_H`,
            ),
            hn.toPrecision(10),
            `${hsv[r].toPrecision(10)} = σ${r + 1}`,
            e(rel(hn, hsv[r])),
          ],
          [
            tr(`the same, ‖G − G_r‖∞ ≤ Σ_{i>r} σᵢ`, `同じ系，‖G − G_r‖∞ ≤ Σ_{i>r} σᵢ`),
            inf.toPrecision(6),
            h.bound.toPrecision(6),
            pass(inf <= h.bound * (1 + 1e-6)),
          ],
        ];
      }),
      [
        tr(
          'normalized coprime factors of (s + 2)/(s² − s + 3): max ∣|Ñ|² + |M̃|² − 1∣ on 200 frequencies',
          '(s + 2)/(s² − s + 3) の正規化既約分解：200 個の周波数での ∣|Ñ|² + |M̃|² − 1∣ の最大',
        ),
        norm1.toExponential(1),
        '0',
        pass(norm1 < 1e-10),
      ],
      [
        tr('stability margin b(G, K) of G = 1/s, K = 1', 'G = 1/s，K = 1 の安定余裕 b(G, K)'),
        b.toPrecision(10),
        `${Math.SQRT1_2.toPrecision(10)} = 1/√2`,
        e(rel(b, Math.SQRT1_2)),
      ],
    ],
  );
}
// 13. sampled-data systems: the bilinear map and the lifted norm of a stable system against its H∞ norm
{
  const h = 0.1,
    G = tf([1, 3], [1, 0.8, 4]),
    Gd = c2d(G, h, 'zoh'),
    Gc = toContinuous(Gd, 2 / h),
    w = 3,
    th = 2 * Math.atan(w / (2 / h)),
    a = dfreq(Gd, th / h, h),
    b = freq(Gc, w),
    err = Math.hypot(a.re[0][0] - b.re[0][0], a.im[0][0] - b.im[0][0]) / Math.hypot(b.re[0][0], b.im[0][0]),
    H = 0.5,
    lifted = (N: number) => {
      const s = liftPlant(
        {
          sys: {
            ...G,
            B: G.B.map(r => [r[0], 0]),
            C: [G.C[0], G.C[0].map(() => 0)],
            D: [
              [0, 0],
              [0, 0],
            ],
            m: 2,
            p: 2,
          },
          nu: 1,
          ny: 1,
        },
        H,
        N,
      ).sys;
      return dhinfnorm(
        {
          ...s,
          B: s.B.map(r => r.slice(0, N)),
          C: s.C.slice(0, N),
          D: s.D.slice(0, N).map(r => r.slice(0, N)),
          m: N,
          p: N,
        },
        H,
      );
    };
  table(
    tr('Sampled-data systems', 'サンプル値系'),
    [
      tr('Computation', '計算'),
      tr('Result', '結果'),
      tr('Reference', '参照'),
      tr('Relative error or check', '相対誤差または確認'),
    ],
    [
      [
        tr(
          'bilinear map z = (α + s)/(α − s) of the discretized (s + 3)/(s² + 0.8s + 4), h = 0.1, at ω = 3',
          '(s + 3)/(s² + 0.8s + 4) の離散化（h = 0.1）の双一次変換 z = (α + s)/(α − s)，ω = 3',
        ),
        `${b.re[0][0].toPrecision(10)} ${b.im[0][0] < 0 ? '−' : '+'} ${Math.abs(b.im[0][0]).toPrecision(10)}j`,
        tr('G_d(e^{jθ}) at the same point', '同じ点の G_d(e^{jθ})'),
        e(err),
      ],
      ...[4, 16, 64].map(N => [
        tr(`lifted norm of the same system, h = 0.5, N = ${N}`, `同じ系のリフティングしたノルム（h = 0.5，N = ${N}）`),
        lifted(N).toPrecision(6),
        `${hinfnorm(G).norm.toPrecision(6)} ${tr('(H∞ norm)', '（H∞ ノルム）')}`,
        e(rel(lifted(N), hinfnorm(G).norm)),
      ]),
    ],
  );
}
out.push(
  tr(
    `Reference: python-control ${ref.versions.control} with slycot (SLICOT).`,
    `参照：python-control ${ref.versions.control} と slycot（SLICOT）。`,
  ),
);
console.log(out.join('\n'));
