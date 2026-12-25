# GammaDelta — ロバスト制御シミュレーター

[English](README.md)

ブラウザで動くロバスト制御の講義用シミュレーター。1 つの HTML ページ（`index.html`、インストール不要）。[SigmaOmega](https://github.com/m-koga/sigmaomega)（古典制御）と [LambdaPhi](https://github.com/m-koga/lambdaphi)（現代制御）に続く 3 つ目のアプリで、教科書『動かしてわかるロバスト制御』のアプリ。名前は H∞ ノルムの上限 γ と不確かさ Δ から。

## 機能（版 0.5）

- **制御対象**：2 慣性系（ねじり共振。モーター側または負荷側の速度を測る）、1 次遅れ系、ばね・質量・ダンパ系、不安定な零点をもつ 1 次遅れ系、不安定な 1 次系、2 × 2 の蒸留塔。パラメータを変えられる。
- **ノルムと特異値**（パネル）：$G$・$L$・$S$・$T$・$KS$ の特異値の周波数応答、H∞・H2 ノルム、指定した周波数での特異値分解と主方向・条件数、入力の方向のゲイン。
- **制御器**：PID 制御器、または重み $W_S$・$W_u$・$W_T$ からの H∞ 混合感度の制御器（γ_opt を二分法で求め、少し上の γ で作る）。
- **パネル**：上限 $1/|W_S|$・$1/|W_T|$ と $S$・$T$ のゲイン、開ループのボード線図（$G$・$K$・$L = GK$ のゲイン、$L$ の位相）、ベクトル余裕の円をつけた $L$ のナイキスト線図、ステップ応答、結果（安定性、γ_opt と γ、$S$・$T$ と重み付きの関数の H∞ ノルム、ゲイン余裕・位相余裕・ベクトル余裕、制御器の次数）。
- **不確かさ**（カードとパネル）：パラメータ 2 つまでの範囲とむだ時間から作った制御対象の集合，その相対誤差または加法的誤差と，それを覆う 1 次の重み $W_I$（ボタンで当てはめる）。
- **ロバスト安定**（パネル）：$1/|W_I|$ と $|T|$，$|W_I T|$ と $\|W_I T\|_\infty$，スモールゲイン定理による判定と安定余裕，集合の制御対象を 1 つずつ調べた結果。ナイキスト線図の不確かさの円 $|W_I L|$。
- **ロバスト性能と性能の限界**（パネル）：$|W_S S|$，$|W T|$ とその和，3 つの判定（公称性能・ロバスト安定・ロバスト性能），線形の軸の $\ln|S|$ とボードの感度積分，$G$ の不安定な零点と極による下限。
- **区間多項式**（カードとパネル）：ハリトノフの 4 つの多項式とその安定性，原点と値集合の図。
- **パラメータを変える**（シミュレーション）：1 つのパラメータを数個の倍率で変えた制御対象に，公称の制御対象の制御器をつなぎ，ステップ応答と |S| を公称のものに重ね，各閉ループが安定かを示す。
- 日本語と英語。設定はブラウザに保存し、リンク（ファイル › リンクをコピー）でも渡せる。

計算の層には、まだ画面に出ていない機能もある：複素行列の特異値、リアプノフ・リカッチ方程式、H∞・H2 ノルム、一般の一般化プラントの H∞ 設計、H∞ ループ整形（Glover–McFarlane）、平衡化打ち切り。これからの予定は [PLAN.md](PLAN.md)、仕様は [SPEC.ja.md](SPEC.ja.md)。

## 使い方

`index.html` をブラウザで開く。ソースから作るときは `npm ci` のあと `npm run build`。

## 開発

| コマンド | 内容 |
| --- | --- |
| `npm run build` | `src/` から `index.html` を作る |
| `npm test` | ビルド、型の検査、単体テスト（`tests/*.test.ts`） |
| `npm run test:ui` | ブラウザのテスト（`ui/*.spec.ts`、Playwright） |
| `npm run core` | 計算の層を `core/gammadelta-core.js`（グローバル `GammaDeltaCore`）と `.mjs` にまとめる |
| `npm run accuracy` | [ACCURACY.ja.md](ACCURACY.ja.md) の表 |
| `npm run reference` | python-control と slycot から参照値を作る（Python） |

ソース：`src/ts/NNN-*.ts` は番号の順につなぐ ES モジュール。400 未満が計算の層（ページに触れない）、それ以外がページ。詳しくは `.claude/skills/gammadelta-dev/SKILL.md`。

| ファイル | 内容 |
| --- | --- |
| `030-matrix.ts` | 行列、固有値、行列指数関数（LambdaPhi と同じファイル） |
| `031-complex.ts`、`032-svd.ts` | 複素行列、特異値分解（片側ヤコビ法） |
| `033-riccati.ts` | リアプノフ・リカッチ方程式 |
| `034-ss.ts` | 状態空間モデル、結合、LFT、S と T |
| `035-norms.ts` | H∞ ノルム（Bruinsma–Steinbuch）と H2 ノルム |
| `036-hinf.ts` | H∞ 設計（DGKF）と混合感度の一般化プラント |
| `037-loopshaping.ts` | H∞ ループ整形 |
| `038-balred.ts` | ハンケル特異値と平衡化打ち切り |
| `039-kharitonov.ts` | ハリトノフ多項式と値集合 |
| `050-models.ts` 〜 `090-analysis.ts` | 例の制御対象と重み、設定、ステップ応答、リンク、安定余裕（`085`）、不確かさのモデル（`087`）、ロバスト安定と区間多項式（`088`）、ロバスト性能と性能の限界（`089`）、結果 |
| `400-dom.ts` 〜 `990-init.ts` | ページ |

テスト：`tests/core.test.ts`（python-control・SLICOT と比べる）、`tests/hinf.test.ts`（H∞ 設計、ループ整形、ハリトノフ）、`tests/state.test.ts`（設定、リンク、結果）、`tests/margins.test.ts`（安定余裕）、`tests/norms.test.ts`（ノルムと特異値）、`tests/uncertainty.test.ts`（不確かさのモデル）、`tests/robust.test.ts`（ロバスト安定、区間多項式）、`tests/performance.test.ts`（ロバスト性能、感度積分、下限）、`tests/structure.test.ts`（モジュールの順、ライセンスの行、辞書、ビルド）、`ui/page.spec.ts`（ページ）。

## ライセンス

Apache License 2.0（`LICENSE`）。Copyright 2026 Masanobu Koga（九州工業大学）。
