// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Change log =================
   The newest entry first; its version is the version of the page (scripts/build.ts). en and ja have the same number
   of items in the same order. */
export interface ChangeEntry {
  v: string;
  d: string;
  en: string[];
  ja: string[];
}
// en: English, ja: Japanese (the same number of items in the same order)
export const CHANGELOG: ChangeEntry[] = [
  {
    v: '0.1.1',
    d: '2026-12-24',
    en: [
      "Development: loadScenarioFromURL draws the scenario it opens; node scripts/build-core.ts --out <file> builds the computing layer for the textbook's tools.",
    ],
    ja: [
      '開発：loadScenarioFromURL が開いたシナリオを描くようにした。node scripts/build-core.ts --out <file> で教科書のツールのために計算の層を作れるようにした。',
    ],
  },
  {
    v: '0.1.0',
    d: '2026-12-24',
    en: [
      'First version: the two-inertia system (motor or load speed) and other example plants, a PID controller or an H∞ mixed-sensitivity controller from the weights W_S, W_u and W_T, the gains of S and T with the bounds 1/|W_S| and 1/|W_T|, the gains of G, K and L, the step response, and the H∞ norms of the weighted functions.',
      'Development: the computing layer (singular values, Riccati equations, H∞ and H2 norms, H∞ synthesis, H∞ loop shaping, balanced truncation, Kharitonov) checked against python-control and SLICOT (ACCURACY.md).',
    ],
    ja: [
      '最初の版：2 慣性系（モーター側または負荷側の速度）などの例の制御対象，PID 制御器または重み W_S・W_u・W_T からの H∞ 混合感度の制御器，S と T のゲインと上限 1/|W_S|・1/|W_T|，G・K・L のゲイン，ステップ応答，重み付きの関数の H∞ ノルム。',
      '開発：計算の層（特異値，リカッチ方程式，H∞・H2 ノルム，H∞ 設計，H∞ ループ整形，平衡化打ち切り，ハリトノフ）を作り，python-control と SLICOT と比べた（ACCURACY.md）。',
    ],
  },
];
