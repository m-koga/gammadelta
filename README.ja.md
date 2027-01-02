<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
<img src="src/icon.svg" width="96" alt="GammaDelta のアイコン">

# GammaDelta — ロバスト制御シミュレーター

[English](README.md) | 日本語

GammaDelta は、ブラウザで動くロバスト制御のシミュレーターです。ロバスト制御の講義と、その教科書『動かしてわかるロバスト制御』のために作りました。名前は H∞ ノルムの上限 γ と不確かさ Δ に由来します。古典制御の [SigmaOmega](https://github.com/m-koga/sigmaomega)、現代制御の [LambdaPhi](https://github.com/m-koga/lambdaphi) に続く 3 つ目のアプリで、同じ作り方・同じ画面です。公開するページは `index.html` 1 ファイルで完結しており、すべての計算をこの中で行います（数式の組版に MathJax を CDN から読み込みます）。このファイルは `src/` のソースからビルドします。

## 主な機能

### 系の設定

- **制御対象**：物理パラメータとその単位をもつ例の制御対象（ねじり共振のある 2 慣性系とそのモーター側・負荷側の速度、むだ時間のある 1 次遅れ系、ばね・質量・ダンパ系、不安定な零点をもつ遅れ系、不安定な 1 次系、2 × 2 の蒸留塔、2 × 2 の 4 タンク系）。概略図、状態の説明、初期状態 x(0) も示します。自分の制御対象を、状態空間表現（MATLAB と同じ書き方の A, B, C, D）や s の伝達関数（多入出力ではその行列）で入力することもできます。
- **制御対象の不確かさ**：最大 2 つのパラメータの範囲とむだ時間による制御対象の集合、その相対（乗法的）誤差または加法的誤差、それを覆う 1 次の重み W_I（ボタンで当てはめる）。
- **制御対象の変動（シミュレーション）**：1 つのパラメータをいくつかの倍率で変えた制御対象（制御器は公称の制御対象のもの）、多入出力系の入力側・出力側のゲインの誤差。
- **制御器**：PID 制御器、重み W_S, W_u, W_T による H∞ 混合感度の制御器（二分法で γ_opt を求め、それより少し大きい γ で作る）、非干渉化 G(0)⁻¹ と PID、古典的なループ整形の補償器（ゲイン、PI、進み・遅れ、ノッチ、ローパスフィルター）、H∞ ループ整形（Glover–McFarlane）。目標値の前置補償器 F(s) = 1/(s/ω_F + 1)ⁿ で、どの制御器にも 2 つ目の自由度を加えます。区画の伝達関数（K(s)、W₁(s)、W_S(s)、W_T(s)、W_u、F(s) と γ）は、それぞれ式をパラメータの前に示した枠で、タブで選びます。
- **目標値、外乱、観測ノイズ、操作量の飽和**：ステップ・ランプ・正弦波の目標値、またはなし（x(0) からの零入力応答）。制御対象の入力側・出力側に、指定した時刻から加わるステップ・正弦波の外乱。指定した標準偏差の観測ノイズ。各入力の飽和 |u| ≤ u_max（1 ステップずつシミュレーション）。
- **設計の仕様**：ステップ応答の行き過ぎ量、整定時間、|u| の最大値の上限を、公称の制御対象と集合のすべての制御対象で判定。
- **区間多項式**：特性多項式の係数の範囲（ハリトノフの定理）。
- **不確かなパラメータ**：2 慣性系、ばね・マス・ダンパ系、1 次遅れの各パラメータの範囲（値の ± %）。それぞれ Δ の実数スカラーのブロックになります。入力側のモデル化されていない動特性 W_I Δ_I を全ブロックとして加えることもできます。
- **系の設定のメニュー**：LambdaPhi と同じく、設定の区画を 1 つずつ表示します。
- **ブロック線図**：設定が表す系を、使っている部分だけで描きます（前置補償器、構造とパラメータの値を示した制御器、ディジタル実装、制御対象、ゲインの誤差、集合の不確かさ）。H∞ 設計の一般化制御対象も描けます。部分をクリックするとその設定に移ります。

### 応答とモデル

- **時間応答**：目標値・外乱・ノイズ・初期状態に対する出力 y と入力 u（|u| の上限つき）を、公称の制御対象と集合の制御対象で。
- **モデル**：制御対象、制御器、一般化制御対象の状態空間表現と、制御対象、制御器、S と T、重みの伝達関数。伝達関数の各要素は既約にし、極と零点を示します。
- **数式**：パネルの状態方程式と伝達関数、「制御器」の区画の式を、LambdaPhi と同じく MathJax で TeX として組みます（ネットワークがなければ HTML で表示）。

### 解析

- **ボード線図**：感度関数 S と相補感度関数 T（境界 1/|W_S|、1/|W_T| とともに）、開ループ系（G、K、L = GK のゲインと L の位相）。**ナイキスト線図**：L とベクトル余裕の円、不確かさの円 |W_I L|。
- **ノルムと特異値**：G、L、S、T、KS の周波数ごとの特異値、H∞・H2 ノルム、指定した周波数での特異値分解（主方向、条件数）、入力の方向のゲイン。
- **性能評価**：安定性、γ_opt と γ、S・T・重み付きの関数の H∞ ノルム、ゲイン余裕・位相余裕・ベクトル余裕、制御器の次数。

### ロバスト性

- **制御対象の集合と重み**：集合の制御対象の相対誤差・加法的誤差と、それを覆う重み W_I。
- **ロバスト安定**：1/|W_I| の下の |T|、|W_I T| と ‖W_I T‖∞、スモールゲイン定理による判定と安定余裕、集合の制御対象ごとの安定性。
- **ロバスト性能と性能の限界**：|W_S S|、|W T| とその和、3 つの判定（公称性能、ロバスト安定、ロバスト性能）、ln|S| とボードの感度積分、G の不安定な零点・極による下限。
- **区間多項式**：ハリトノフの 4 つの多項式とその安定性、値集合と原点。
- **構造をもつ不確かさと μ**：不確かなパラメータの Δ の構造と LFT の確かめ、2 つのパラメータの平面での安定と、余裕 k_m とスモールゲイン定理が保証する箱、周波数ごとの μ の上界と下界（格子は山のまわりで細かくする）、μ によるロバスト安定、余裕と最悪のパラメータの組合せ、箱の頂点でのステップ応答と箱の内部まで探した最悪の行き過ぎ量・整定時間、μ によるロバスト性能（主ループ定理）。
- **D–K 反復**：不確かなパラメータでのロバスト性能のための μ 設計を 1 回ずつ、または最後まで。各反復の μ、スケーリングとその当てはめ、記録、最良の制御器での箱の頂点の応答。
- **LMI による設計**：H2 または H∞ ノルムと極の LMI 領域（減衰率と減衰係数）の状態フィードバックを LMI で（K = YX⁻¹）、制御対象または不確かなパラメータの箱のすべての頂点で設計する。
- **H2 制御とカルマンフィルタ**：強さを指定した白色のプロセス雑音と観測雑音を加えた制御対象について、カルマンフィルタ（ゲインと定常の誤差共分散）、LQR、H2（LQG）制御器、推定または LQG ループのシミュレーション、H2 ノルムの 2 つの部分への分解、極の分離を示す。
- **LQG とループ伝達回復**：LQR のループと、フィルタのプロセス雑音を増やした（W + q²）LQG 制御器のループを、ナイキスト線図とゲインで比べ、それぞれ（と設定の制御器）のゲインの範囲、位相余裕、|1 + L| の最小、不確かなパラメータの余裕 k_m を示す。
- **ゲインスケジューリングと LPV**：例の系のパラメータ 1 つを変化させ、固定のロバストな H∞ 状態フィードバックと、変化の速さに対するパラメータ依存のリアプノフ行列による LPV のゲインを、パラメータを固定したノルムと変化中の応答で比べる。
- **ロバスト設計の比較**：不確かなパラメータのループについて 2 冊の教科書の設計（H∞ 混合感度、H∞ ループ整形、LQG、μ 設計とその低次元化）を行い、次数、ロバスト性能の μ、余裕 k_m、公称と最悪の応答、Tustin による実装の最大の周期という同じ尺度で測る。
- **サンプル値制御**：設定の制御対象に周期 h のディジタルの制御器を置き、設定の制御器を Tustin で離散化したもの、サンプル点での離散時間の H∞ 設計、リフティングによるサンプル値系の H∞ 設計を、サンプル点の間の応答、サンプル点とその間のノルム、周期の掃引で比べる。
- **制御器の低次元化**：設定の制御器または D–K 反復の最良の制御器を、平衡化打ち切り、最適ハンケルノルム近似、正規化既約分解、閉ループの重みによってそれぞれの次数に低次元化し、上界、誤差、ステップ応答、次数に対する μ のピークを示す。
- **LMI による解析**：有界実補題による H∞ ノルムと LMI による H2 ノルムを、ハミルトン行列の二分法とグラミアンによる値と比べる。不確かなパラメータの箱の頂点での 2 次安定とパラメータ依存のリアプノフ行列による判定を、それぞれ箱の最大の倍率として、厳密な余裕と比べる。
- **重い計算はワーカーで**：μ，LMI，LQG の余裕，LPV，D–K 反復，低次元化，サンプル値系の設計，設計の比較を Web Worker で計算する（同時に動かすのはプロセッサの数より 1 つ少なく）。計算の間もページは操作に応え，パネルのボタン「中止」で止め，「もう一度計算」「続ける」で再開する。ワーカーを作れない環境ではページ自身が計算する。
- **線形行列不等式**：2 変数の LMI（シュール補元、2 × 2 の行列のリアプノフ不等式、または入力したもの）の実行可能領域と、その上で cᵀx を最小にする半正定値計画を内点法で。反復点の道筋、ギャップと残差、主問題と双対問題の値。
- **多入力多出力**：指定した周波数での相対ゲイン配列、入力側の感度関数 S_I と相補感度関数 T_I、入力側・出力側のゲインの誤差。

### 設計

- **H∞ 設計**：γ の二分法の各段階と、満たさない理由、選んだ γ でのリッカチ方程式の解 X∞、Y∞ と結合条件、制御器の次数と極。γ/γ_opt を 1 より小さくすると、制御器がない理由を示します。
- **混合感度設計**：γ と重み付きの関数 |W_S S|、|W_u KS|、|W_T T|（γ を決める項）、γ/|W| と |S|、|T|、|KS|、S と T の帯域、|S|、|T|、|u| のピーク、K の傾き、G と重みの次数、集合でのロバスト安定。
- **古典的なループ整形**：補償器と、重みから決まる |L| の境界（ボード線図の上）。
- **H∞ ループ整形**：補償器を整形の重み W₁ とし、G W₁ をロバスト安定化する（K = W₁ K∞）。整形したループと得られたループ、γ_min、ε_max と ε、制御器の次数と極。多入出力系では G(0)⁻¹ で W₁ の方向をそろえられます。
- **設計の仕様の判定**：公称の制御対象と集合の最悪のステップ応答の指標と、公称性能・ロバスト安定・ロバスト性能の判定。
- **設計の比較**：同じ制御対象と集合で、残した最大 4 つの設計のステップ応答、公称と最悪の指標（|u| の制限つきも）。
- **低次元化**：制御器の平衡化打ち切り、ハンケル特異値、誤差の上限と、ループの安定を保つ誤差。
- **ディジタル制御**：サンプリング周期（双一次変換または零次ホールド）、サンプル値系のステップ応答と余裕、制御器の更新式（次数を指定すれば低次元化した制御器）。

### 演習

メニュー **演習** には、すべての演習が教科書の順に 6 つの話題（感度関数・ノルム・不確かさ、ロバスト安定と性能、設計と実装、μ と LMI、H2 制御・LQG・サンプル値、設計課題）に分かれて並んでいます。選ぶと、その演習のパネルと必要なパネルを開き、ほかを閉じます。どの演習も番号から作ります（同じ番号なら同じ問題）。

- **自己採点の演習**（21 種類）：1 次のループの感度、ゲイン交差周波数と位相余裕、1 次系の H∞・H2 ノルム、2 次系の共振ピーク、行列の特異値、むだ時間の相対誤差、不確かなゲインの公称値、スモールゲイン定理、ハリトノフの定理、ボードの感度積分、不安定零点による限界、相対ゲイン配列、感度関数の重み、1 次の制御器のハンケル特異値、タスティン変換による離散化。2 冊目の教科書のための、不確かなゲインの安定余裕、2 変数の LMI、1 次の制御対象のカルマンフィルタと LQR、0 次ホールドによる離散化、サンプル値のループのゲインの限界。答えを採点し、答えと途中の計算を示し、「シミュレーターで試す」で問題の系を設定に入れます。
- **設計課題**：むだ時間のある 1 次遅れ系、不安定な 1 次系、ばね・質量・ダンパ系、2 慣性系。番号ごとに制御対象、集合、集合の最悪に対する仕様が決まり、パネルが変更のたびに採点します。「参考の設計」で課題を満たす設計を入れます。

### ファイルと書き出し

- **リンクとファイル**（メニュー「ファイル」、LambdaPhi と同じ）：「リンクをコピー」で設定をアドレスに入れます（`#lang=…&s=…`）。「ファイルに保存」「ファイルを開く」は JSON のファイルを使います。「初期設定に戻す」。
- **結果の書き出し**（メニュー「ファイル」）：時間応答と周波数応答の CSV、ブロック線図の PNG・SVG、制御対象・制御器・一般化制御対象の MATLAB/Octave・Python のスクリプト。

### 画面と配置

- **メニューバー**（LambdaPhi と同じ）：ファイル、表示する図、系の設定、解析・設計、演習、表示の設定、ヘルプ。
- **パネル**：「表示する図」で図とモデルのパネルを（グループ：制御系、制御対象、制御器、感度関数と相補感度関数、開ループ系）、「解析・設計」で解析と設計のパネルを選びます（番号つきの 7 つの話題の下に横に並ぶ：ロバスト性の解析、H∞ 制御、構造化された不確かさと μ、線形行列不等式、H2 制御・LQG・LPV、低次元化とディジタル制御、評価と比較）。各パネルの × で閉じます。
- **配置**（LambdaPhi と同じ）：⠿ でパネルを動かし（1 行に横に並べられる）、パネルの下端で図の高さ、2 つのパネルの境で幅、設定パネルの右端でその幅を変えます。≪ で設定パネルをたたみ、⇔ で広げます。⇤ でパネルを設定パネルの下に置きます。⧉ でパネル、設定の区画、利用者マニュアルをブラウザの別のウィンドウに開き、内容を追従させます（↩ で戻す）。プリセット「1 列」「2 列」「横に並べる」。配置はブラウザに保存します。
- **スマートフォン**：下端のバーで設定と図を切り替えます。
- **アイコン**：濃い紫の地に、上限の下にとどまるゲインの曲線と γ・Δ（`src/icon.svg`）。ヘッダー、ファビコン、ホーム画面のアイコンに使います。

### 使い方と言語

- **利用者マニュアル**：アプリの中（メニューバーの右端の「ヘルプ」）と、Markdown の [docs/manual](docs/manual/)（言語ごとの `manual.<lang>.md`。[manual.ja.md](docs/manual/manual.ja.md) など）。各言語のページのスクリーンショットつき。
- **言語**：SigmaOmega・LambdaPhi と同じ 10 言語——日本語、English、中文（简体）、한국어、ไทย、Français、Deutsch、Español、Português、Русский（右上で切り替え。最初はブラウザの言語で開き、選んだ言語はブラウザに保存）。
- **教科書**：教科書『動かしてわかるロバスト制御』（`m-koga/gammadelta-textbook`）のリンクは、例や問題の状態でページを開きます。教科書の Web 版は GammaDelta の計算の層（`gammadelta-core.js`）で計算します。

## 使い方

GammaDelta は次の 3 つの方法で使えます。

- **オンライン**：<https://m-koga.github.io/gammadelta/>（GitHub Pages。Pages の公開元を GitHub Actions にすると、リリースごとに更新）。スマートフォンやパソコンでは、アプリとしてインストールできます（ホーム画面に追加、またはブラウザのメニューの「インストール」）。
- **ダウンロード**：各[リリース](https://github.com/m-koga/gammadelta/releases)に、シミュレーター全体を 1 ファイルにした `index.html` があります。保存してブラウザで開きます。`gammadelta-site-vX.Y.Z.zip` は自分のサーバーに置くためのサイト一式（ページ、マニフェスト、アイコン）、`gammadelta-core.js`・`.mjs`（とその型 `.d.ts`・`.d.mts`）はほかのページやプログラムで使う計算の層です（[REUSE.md](REUSE.md)）。
- **ソースから**：`npm ci && npm run build` の後、`index.html` を開きます。

ページはフォントと数式の組版（MathJax）をインターネットから読み込みます。接続がなくても動きますが、フォントはパソコンのものになり、数式は HTML のまま表示されます。

### ほかのツールとの比較

GammaDelta はロバスト制御の学習のためのシミュレーターです。インストールなしにブラウザで動き、すべてのパネルが設定と連動し、設計の理由（γ の二分法、γ を決める項、判定）を示し、演習を自動で採点します。対象は講義で扱う小さな系（状態が 20 程度まで）です。大きな系、μ 解析と D–K 反復、LMI、LPV やモデル予測制御、データからの同定、実機のためのコード生成には、MATLAB（Robust Control Toolbox）、Python（python-control と slycot）、Julia（RobustAndOptimalControl.jl）、GNU Octave（control パッケージ）などの汎用のツールを使ってください。制御対象、制御器、一般化制御対象は MATLAB/Octave か Python のスクリプトとして書き出せます。

### GammaDelta の引用

文献として引用するときは [CITATION.cff](CITATION.cff) を使ってください（GitHub では *Cite this repository* として表示されます）。更新履歴の最新の項目の版番号と日付で生成しています。

仕様（画面、設定、表示、演習、ファイル、計算方法、非機能要件、開発とテスト）は [SPEC.ja.md](SPEC.ja.md)（[English](SPEC.md)）にあります。書かれている動作が変わる変更をしたら、両方の言語で更新してください。計画（章ごとの機能、版の順序と進み具合）は [PLAN.md](PLAN.md) にあります。

数値精度（計算ごとの計算の方法（アルゴリズム）、python-control・SLICOT、解析解、設計の性質と何をどう比べたか、その結果）は [ACCURACY.ja.md](ACCURACY.ja.md)（[English](ACCURACY.md)）にあります。

時間効率（ページを開くまで、変更に応えるまで、言語を切り替えるまでの時間を、Chrome で通常の速さと処理を 4 倍遅くした状態で測ったもの）は [PERFORMANCE.ja.md](PERFORMANCE.ja.md)（[English](PERFORMANCE.md)）にあります。

### 参考文献

シミュレーターの方法は、ロバスト制御と数値線形代数の標準的な文献に従っています（計算ごとの方法は [ACCURACY.ja.md の「計算の方法」](ACCURACY.ja.md#計算の方法アルゴリズム)、[SPEC.ja.md の 9 章](SPEC.ja.md#9-計算方法案)、`src/ts` の各ファイルの先頭）。主なものを挙げます。教科書『動かしてわかるロバスト制御』も引用しています。

- 教科書：S. Skogestad and I. Postlethwaite, *Multivariable Feedback Control: Analysis and Design*, 2nd ed., Wiley, 2005; K. Zhou, J. C. Doyle and K. Glover, *Robust and Optimal Control*, Prentice Hall, 1996; J. C. Doyle, B. A. Francis and A. R. Tannenbaum, *Feedback Control Theory*, Macmillan, 1992.
- H∞ 制御：J. C. Doyle, K. Glover, P. P. Khargonekar and B. A. Francis, "State-space solutions to standard H₂ and H∞ control problems," *IEEE Transactions on Automatic Control*, vol. 34, no. 8, pp. 831–847, 1989.
- H∞ ループ整形：D. McFarlane and K. Glover, "A loop-shaping design procedure using H∞ synthesis," *IEEE Transactions on Automatic Control*, vol. 37, no. 6, pp. 759–769, 1992; G. Vinnicombe, *Uncertainty and Feedback: H∞ Loop-Shaping and the ν-Gap Metric*, Imperial College Press, 2001.
- パラメータの不確かさ：V. L. Kharitonov, "Asymptotic stability of an equilibrium position of a family of systems of linear differential equations," *Differentsial'nye Uravneniya*, vol. 14, no. 11, pp. 2086–2088, 1978; B. R. Barmish, *New Tools for Robustness of Linear Systems*, Macmillan, 1994.
- 計算：N. A. Bruinsma and M. Steinbuch, "A fast algorithm to compute the H∞-norm of a transfer function matrix," *Systems & Control Letters*, vol. 14, no. 4, pp. 287–293, 1990.

## 自動テスト

Node.js 22.18 以上が必要です。最初に一度 `npm ci` を実行してください（型チェック用の TypeScript、ビルド用の esbuild、ブラウザのテスト用の Playwright がインストールされます）。

```
npm test          # index.html をビルドし、src/ts・スクリプト・テストの型チェックをしてから、すべての単体テストを実行
npm run test:ui   # ブラウザでの操作テスト
npm run test:all  # 両方
```

単体テストは `src/ts` の計算の層（400 未満）のファイルを直接 import するので、ビルドもブラウザも要りません。便利な実行のしかた：

```
node --test tests/hinf.test.ts                   # 1 つのファイル
node --test --test-name-pattern="Riccati"        # 名前が合うテスト
```

確かめていること（`tests/` フォルダ）：

| ファイル | 確かめていること |
|---|---|
| `core.test.ts` | 計算の層を python-control と SLICOT の参照値（`tests/reference/values.json`）と比べる：H∞・H2 ノルム、ハンケル特異値、周波数応答の特異値、リッカチ方程式 |
| `accuracy.test.ts` | 数値精度（ACCURACY.md）：安定余裕、ステップ応答、離散化、平衡化打ち切りを python-control と比べ、測った誤差よりずっと大きい上限に収まること |
| `hinf.test.ts` | H∞ 設計、混合感度、H∞ ループ整形、ハリトノフの定理を、保証すべき性質で確かめる |
| `sdp.test.ts` | 半正定値計画（LMI）をほかの方法で求めた解と比べる：線形計画、最大固有値、リアプノフ方程式、有界実補題による H∞ ノルム、H2 ノルム |
| `box-search.test.ts` | 箱の最悪の点：箱の内部の山を見つける、頂点での最大はそのまま、評価の回数の上限、負荷側で測る 2 慣性系の内部での行き過ぎ量 |
| `mu.test.ts` | μ がわかっている場合の μ の上界と下界：1 つのフルブロック（σ̄）、繰り返しのある複素スカラー 1 つ（ρ）、複素スカラー 3 つ、階数 1（実数と複素数）、繰り返しのある実数・複素スカラー、周波数の掃引と山のまわりで細かくする格子（ζ = 0.001 の共振） |
| `lmi-design.test.ts` | LMI による設計：H2 の状態フィードバックと同じ重みの LQR の比較、極の LMI 領域、頂点でのロバストな状態フィードバック、設定の設計、LMI による H∞ 出力フィードバックとリカッチ方程式の比較 |
| `h2-kalman.test.ts` | H2 制御とカルマンフィルタ：1 次系のフィルタと LQR を閉じた式と比較、LQG ループの H2 ノルムを 2 つの部分の和と比較、極の分離、シミュレーションと定常の共分散の比較 |
| `lqg-ltr.test.ts` | LQG とループ伝達回復：既知のループの余裕、Doyle の例を閉じた式と比較し余裕が消えること、LQR の保証された余裕、q とともに回復すること |
| `lpv.test.ts` | ゲインスケジューリングと LPV：負荷の慣性のポリトープ、速さに対する LPV のゲインの上界（固定の極限から 2 次の設計まで）、θ を固定したノルムが上界以下であること、有界なシミュレーション |
| `reduction.test.ts` | モデルと制御器の低次元化：安定な部分、最適ハンケルノルム近似（ハンケルノルムの誤差 σᵣ₊₁ と上界 Σ σᵢ）、正規化既約分解、1/s と K = 1 の安定余裕、積分器をもつ制御器の 4 つの方法による低次元化 |
| `sampled.test.ts` | サンプル値系：双一次変換と周波数応答の比較、1 サンプルのリフティングと零次ホールドの比較、リフティングしたノルムが H∞ ノルムに近づくこと、リフティングした制御対象の離散時間の H∞ 設計が γ に達すること、サンプル点の間の応答がサンプル点で離散時間のループと一致すること |
| `robcomp.test.ts` | ロバスト設計の比較：Tustin による実装の最大の周期と閉じた式の比較、混合感度と LQG の設計とその尺度、ディジタルの設計課題（参照の設計が満たすこと、次数を判定すること） |
| `lmi-analysis.test.ts` | LMI による解析：有界実補題と H2 の LMI をハミルトン行列の二分法とグラミアンと比較、速いモードの置き換え、共通のリアプノフ行列をもたない組の 2 次安定、PI 制御器のばね・質量・ダンパ系での倍率 k_Q < 1 < k_P ≤ k_m |
| `lmi-plane.test.ts` | 2 変数の LMI：実行可能領域、シュール補元・リアプノフ不等式・円板の解と閉じた形の比較、双対問題の値と道筋、入力した行列の誤り、設定の読み戻し |
| `dk.test.ts` | スケーリングの当てはめ（厳密な D(s) を求め直す）、LMI による H∞ 制御（リカッチ方程式による設計との比較と D₁₁ ≠ 0 の場合）、ロバスト性能の問題で μ の山を下げる D–K 反復 |
| `ulft.test.ts` | 不確かな行列と系の LFT（パラメータを取り出した 2 慣性系。要素ごとの書き方と物理の式の書き方）、そのループの μ、余裕のわかっているループの実数パラメータの安定余裕 |
| `structured.test.ts` | 不確かなパラメータをもつ例の制御対象（各 LFT が箱の頂点でモデルと一致）、設定の M–Δ ループ：μ、パラメータの余裕、平面が一致すること、頂点でのステップ応答 |
| `margins.test.ts` | 安定余裕を、余裕が式で分かるループと比べる |
| `norms.test.ts` | ノルム、周波数での特異値分解、方向のゲイン |
| `signals.test.ts` | 目標値、外乱、ノイズ、初期状態：応答を厳密解と比べ、閉ループの応答を確かめる |
| `uncertainty.test.ts` | 不確かさのモデル：制御対象の集合、その誤差、それを覆う重み |
| `robust.test.ts` | スモールゲイン定理によるロバスト安定、集合の制御対象ごとの判定、区間多項式 |
| `performance.test.ts` | ロバスト性能、ボードの感度積分（式と 10⁻⁷ で一致）、不安定な零点・極による下限 |
| `mimo.test.ts` | 多入出力のロバスト性：相対ゲイン配列、非干渉化、入力側・出力側のゲインの誤差 |
| `mimo-robust.test.ts` | 4 タンク系、H∞ ループ整形の方向をそろえた重み、入力のゲインの誤差の組合せでの設計の比較 |
| `specs.test.ts` | 設計の仕様：ステップ応答の指標と判定（集合でも） |
| `shape.test.ts` | 古典的なループ整形：補償器と、重みから決まるループの境界 |
| `mixed.test.ts` | 混合感度設計の評価：重み付きのゲイン、帯域、傾き、次数 |
| `hls.test.ts` | 制御器としての H∞ ループ整形、前置補償器、入力を制限したステップ応答、設計の比較 |
| `impl.test.ts` | 制御器の平衡化打ち切りとディジタル実装（離散化、サンプル値系、その余裕） |
| `genplant.test.ts` | 設定の一般化制御対象（不確かさのチャンネルつきの混合感度、H∞ ループ整形）とその閉ループが重み付きの関数であること |
| `tf.test.ts` | 状態空間系の伝達関数（各要素が既約） |
| `entered.test.ts` | 状態空間表現や伝達関数で入力した制御対象：文字列の読み取り、そのエラー、すべての種類の制御器 |
| `state.test.ts` | 設定、リンク、例の制御対象の結果 |
| `kinds.test.ts` | 拡張する表：すべての種類の制御器をすべての例の制御対象で（設計、ループ、ブロック線図）、例の制御対象の概略図・状態・単位 |
| `quiz.test.ts` | 自己採点の演習：すべての種類が 1 つの話題と辞書にあること、同じ番号で同じ問題、答えが「シミュレーターで試す」の設定でのシミュレーターの値と一致すること、答えの採点 |
| `task.test.ts` | 設計課題：同じ番号で同じ課題、参考の設計が課題を満たすこと、採点が条件を確かめること |
| `block-diagram.test.ts` | ブロック線図：部分が設定に従い、各部分がその設定に移ること |
| `layout.test.ts` | パネルの配置、パネルの表、パネルと区画の設定、書き出すファイルの文字列 |
| `panels.test.ts` | 各パネルに `PANELS` の項目、`src/index.html` の区画、描画があること |
| `manual.test.ts` | 利用者マニュアル：自動で作る部分が最新、すべてのスクリーンショットがあること、節へのリンクが見出しに届くこと、ページのすべての部分の名前があること |
| `core-api.test.ts` | コア（`scripts/build-core.ts`）：公開 API がスクリプトと ES モジュールにあり、モジュールが Node で動いてページと同じ計算をすること |
| `shared.test.ts` | LambdaPhi と共有するファイル（`scripts/shared.ts`）：ここにあり、どちらのアプリの名前も含まず、隣に LambdaPhi があれば同じファイルであること |
| `structure.test.ts` | モジュールの順序、ライセンスの行、辞書（すべての文字列に訳があり、使わない項目がない）、ビルドしたページ、同じコードの繰り返しがないこと |
| `modules.test.ts` | モジュール：1 ファイル 1 つの話題、1 ファイル 600 行・1 関数 80 行まで、import 14 ファイル・export 16 個まで、export はすべてファイルの外で使う、同じ名前を 2 度 export しない。`MODULES.md` と `CITATION.cff` が最新 |
| `pages.test.ts` | GitHub Pages のファイル（`scripts/pages.ts`）：ページは `index.html` にマニフェストへのリンクとテーマの色を足しただけ、マニフェストがアプリと正しい大きさのアイコンを指すこと。更新履歴から作るリリースの説明 |
| `tex.test.ts` | 数式の TeX（`042-tex.ts`）：パネルと同じ書き方の数、多項式、分数 |
| `edge-cases.test.ts` | 普段の設定ではあまり通らない分岐：行列の道具，入力した制御対象の誤り，配置の端でのキーによるパネルの移動，正方でない制御対象の非干渉化，状態のない制御器，ブロック線図の方向をそろえた H∞ ループ整形，設計の比較の μ 設計，ワーカーの言語，失敗する計算 |
| `work.test.ts` | ワーカーでの重い計算：受け渡すものがスレッド間で送れること，ワーカーが呼び出し・ジェネレーターの各段階・エラーに答えること，単独で作ったそのスクリプトがページなしで動くこと |
| `timing.test.ts` | 時間効率（PERFORMANCE.md）：測った場合ごとの計算が、操作の時間よりずっと短いこと |

### ブラウザでの操作テスト

ページそのものは、[Playwright](https://playwright.dev/) でブラウザを動かしてテストします（`ui/` フォルダ）。最初に一度インストールが要ります。

```
npm ci
npx playwright install chromium    # Chrome（/usr/bin/google-chrome）があれば省略可
npm run test:ui
```

テストの前に `src/` から `index.html` をビルドします。テストはネットワークから何も読み込みません（数式は HTML のままか、MathJax の代役が組む）。テストは並列に動き、ページでエラーが起きると失敗します（`ui/fixtures.ts`）。便利な実行のしかた：

```
npx playwright test ui/page.spec.ts              # 1 つのファイル
npx playwright test -g "controller"              # 名前が合うテスト
npx playwright test --headed                     # ブラウザを見ながら
```

| ファイル | 確かめていること |
|---|---|
| `page.spec.ts` | 設定とすべてのパネルの結果：制御対象、制御器と「制御器」の区画のタブ、不確かさと集合、ロバスト安定と性能、H∞ 設計、仕様、演習と課題、モデルと伝達関数、ブロック線図 |
| `settings.spec.ts` | 設定パネルとパネルの入力：範囲内の数は設定に入り範囲外は印が付くこと、集合の範囲と重み、文字列で書くリスト、パネルの入力、キーボードでのブロック線図、入力した制御対象とそのエラー、目標値・外乱・ノイズ、入力の応答、飽和、状態と初期状態 |
| `export.spec.ts` | メニュー「ファイル」：すべての書き出しの名前と内容、状態でないファイルを受け付けないこと、リンクのコピー |
| `layout.spec.ts` | パネルの配置：⠿ でのドラッグ、Esc での中止、高さと幅、設定パネルの幅、プリセット、設定パネルの下のパネル、スマートフォンのバー |
| `tex.spec.ts` | パネルと「制御器」の区画の数式：MathJax がなければ HTML で表示し TeX を持つこと、MathJax があれば（代役）HTML の代わりに組み、組んだものはキャッシュから出すこと |
| `windows.spec.ts` | パネル、設定の区画、マニュアルを別のウィンドウに開き、追従させ、戻すこと |

### カバレッジ

```
npm run coverage            # 単体テストとブラウザでの操作テスト
npm run coverage -- --unit  # 単体テストだけ（ブラウザ不要）
```

テストを実行しながら `src/ts/*.ts` のどこが実行されたかを記録し、ファイルごとに、単体テスト・ブラウザのテスト・両方で実行したコードの行の割合を表にします（`scripts/coverage.ts`、LambdaPhi と同じ）。一度も実行しなかった関数は `coverage/uncovered.txt`、行は `coverage/uncovered-lines.txt` に一覧します。版 0.76.1 では、テスト全体でコードの行の 99.2 %（単体テスト 65.9 %、ブラウザのテスト 87.2 %）、関数 2737 個のうち 2689 個を実行しています（テストがページを読み込み直したり移ったりする前に、それまでの記録を書き出す。`ui/fixtures.ts`。そうしないと失われる）。

機能を追加・変更したら、公開する前に `npm test`（ページの変更なら `npm run test:ui` も）を実行し、すべてのテストが通ることを確かめてください。GitHub に push するたびに、GitHub Actions（`.github/workflows/test.yml`）が同じテストを実行します（版のタグを push するとリリースも始まります。`.github/workflows/release.yml`、[版の管理と更新履歴](#版の管理と更新履歴)）。結果はリポジトリの「Actions」タブで見られます。

## 開発（ソースファイルとビルド）

貢献するときは、準備と変更の決まりを [CONTRIBUTING.ja.md](CONTRIBUTING.ja.md) で見てください。

ページは `src/` で編集し、1 つのファイル `index.html` にビルドします。公開・配布するのはこのファイルです。`index.html` を直接編集しないでください。

| パス | 内容 |
|---|---|
| `src/index.html` | ページのひな形（版、著作権、アイコン、スタイルシート、スクリプトを入れる場所）と、設定の区画とパネル |
| `src/css/NNN-*.css` | スタイルシート。ページの部分ごとに 1 ファイル（基本、配置、メニュー、メニューバー、パネル、ハンドル、設定パネル、パネルの大きさ、マニュアル、最後に狭い画面の規則）。番号の順につなぐ |
| `src/i18n.json` | 辞書（キーは英語の文字列） |
| `src/ts/010–399` | 計算の層（ページに触れない）：更新履歴、言語、翻訳、行列、複素行列、特異値、リアプノフ・リカッチ方程式、状態空間と LFT、ノルム、H∞ 設計、H∞ ループ整形、平衡化打ち切り、ハリトノフの定理、構文解析、不確かな行列と系の LFT、半正定値計画（LMI）、構造化特異値 μ、実数パラメータの安定余裕、スケーリングの当てはめ、LMI による H∞ 制御、D–K 反復、パネルの重い計算とそれを動かすワーカー、例の制御対象と入力した制御対象、設定の種類、設定、応答、信号、自己採点の演習、シナリオ、設定の制御器、余裕、仕様、不確かさ、ロバスト安定と性能、結果（`analyze()`）、伝達関数、設計課題、一般化制御対象、ブロック線図、書き出しの文字列 |
| `src/ts/400–990` | ページ：要素、フック、表、メニュー、ウィンドウ、パネルの表示、図、重い計算の Web Worker と描いた後の計算、制御対象の概略図、「制御器」の区画のタブ、設定パネル、各パネルの表示、`update()`、書き出し、ファイル、言語、マニュアル、更新履歴、ハンドル、スマートフォンのバー、配置、別のウィンドウ、起動 |
| `src/icon.svg` | アイコン（上限の下のゲインの曲線と γ・Δ）。ビルドがヘッダーに入れ、ファビコンにも使う |
| `src/icon-180.png` | ホーム画面のアイコン（apple-touch-icon、180×180、角を丸めない）。`npm run icon`（`scripts/icon-png.ts`）が `src/icon.svg` から作る |
| `src/icon-192.png`、`src/icon-512.png`、`src/icon-maskable-512.png` | Web アプリのマニフェストのアイコン（角を丸める。maskable は Android 向けに全面を塗り、絵を 80 % にする）。これも `npm run icon` が作る |
| `src/manifest.webmanifest`、`scripts/pages.ts` | GitHub Pages のサイトの Web アプリのマニフェストと、`npm run pages` が `site/` に書くサイト（マニフェストへのリンクを足したページ、マニフェスト、アイコン） |
| `docs/manual/` | 利用者マニュアル（言語ごとの `manual.<lang>.md`）とスクリーンショット `img/` |
| `scripts/build.ts` | `index.html` をビルドする（`npm run build`。`npm run check` で最新かを確かめる） |
| `scripts/manual*.ts` | マニュアルの自動で作る部分（版、言語、目次）を埋め、スクリーンショットを撮り（`npm run manual`、`-- --shots`）、HTML にする |
| `scripts/build-core.ts`、`scripts/core-api.ts` | コア（ほかのページやプログラムのための計算の層）を作る（`npm run core`。コミットしない）：`core/gammadelta-core.js`（`GammaDeltaCore` を設定）、`.mjs`（ES モジュール、Node でも）とその型。`scripts/core-api.ts` は公開 API（版が変わっても保つ名前）の一覧。教科書が数値と Web 版に使う（[REUSE.md](REUSE.md)） |
| `scripts/app.ts`、`scripts/shared.ts`、`REUSE.md` | LambdaPhi と共有するファイル（`SHARED`、両方のアプリで同じファイル）は、GammaDelta に固有のことを `scripts/app.ts` から取る。`npm run shared` は `../lambdaphi` と違うものを一覧し、`-- --copy` でそちらに写す |
| `MODULES.md`、`scripts/modules.ts` | `src/ts` の層と各ファイル：内容、import と export、使う側（`npm run docs`。編集しない） |
| `CITATION.cff`、`scripts/gen-docs.ts` | GammaDelta の引用のしかた。`npm run docs` が更新履歴から書く。`node scripts/gen-docs.ts --notes` はリリースの説明を書く |
| `scripts/coverage.ts` | 単体テストとブラウザのテストによる `src/ts` のカバレッジ（`npm run coverage`、`-- --unit`。`coverage/` に書く） |
| `scripts/browser.ts` | 開発のスクリプト（スクリーンショット、アイコン、時間の測定）のブラウザ：`CHROME_PATH`、あれば `/usr/bin/google-chrome`、なければ Playwright の Chromium |
| `SPEC.md`、`SPEC.ja.md` | 仕様書 |
| `ACCURACY.md`、`ACCURACY.ja.md`、`scripts/accuracy.ts`、`tests/reference/` | 数値精度（`npm run accuracy` が表を出力）。python-control と slycot の参照値（`npm run reference`。Python はこのときだけ） |
| `PERFORMANCE.md`、`PERFORMANCE.ja.md`、`scripts/performance.ts` | Chrome で通常の速さと 4 倍遅くした状態で測った時間効率（`npm run performance`） |
| `PLAN.md` | アプリの計画：章ごとの機能、計算方法、版の順序と進み具合 |
| `CLAUDE.md`、`.claude/` | メンテナー専用：メンテナーが使う AI のコーディング支援（Claude Code）のための手順（スキルは日本語）。使うにも貢献するにも不要 |
| `tests/`、`ui/` | 単体テストとブラウザでの操作テスト（[自動テスト](#自動テスト)） |
| `CONTRIBUTING.md`、`CONTRIBUTING.ja.md` | 準備、ビルド、テスト、貢献のしかたと、変更の決まり |
| `.github/` | GitHub Actions（push ごとの `workflows/test.yml`、版のタグの `workflows/release.yml`）と Dependabot（`dependabot.yml`） |
| `LICENSE`、`NOTICE` | Apache License 2.0 と、複製に添える著作権と帰属の表示 |

```
npm run build       # src/ から index.html をビルド
npm run check       # index.html が最新かを確かめる
npm run typecheck   # src/ts・スクリプト・テストを TypeScript で型チェック
npm run format      # TypeScript のファイルを Prettier で整形（npm run format:check は確かめるだけ）
npm test            # ビルド、型チェック、単体テスト
npm run docs        # MODULES.md と CITATION.cff
npm run core        # core/gammadelta-core.{js,mjs,d.mts,d.ts}：ほかのページやプログラムのための計算の層
npm run accuracy    # python-control・SLICOT・解析解と比べ、ACCURACY.md の表を出力
npm run reference   # python-control と slycot から参照値を作る（control と slycot の入った Python が必要）
npm run performance # Chrome で時間を測り、PERFORMANCE.md の表を出力（約 1 分）
npm run manual      # docs/manual/manual.<lang>.md の自動で作る部分を埋める（-- --shots：先にスクリーンショット）
npm run shared      # LambdaPhi と共有するファイルのうち ../lambdaphi と違うもの（-- --copy で写す）
npm run coverage    # src/ts のカバレッジ
npm run icon        # src/icon.svg から PNG のアイコンを作り直す（その後 npm run build）
npm run pages       # GitHub Pages のサイトを site/ に書く
```

ビルド（`scripts/build.ts`）は `src/ts` のモジュールを [esbuild](https://esbuild.github.io/) でファイル名の順に 1 つのページのスクリプトにまとめます。型は取り除き、コードは読める形のまま（縮めない）です。export した名前はテストと教科書のために `globalThis` に置きます。ページが元から持つ名前（`performance` など）を隠す名前があるとビルドが失敗します。GitHub Actions は、コミットした `index.html` が `src/` のビルドと一致すること、型チェックが通ることを確かめます。

### スクリプトの構成

```
入力 ──▶ 422（S を変える）──▶ update()（440）──▶ analyze(S)（090）：制御対象、制御器、ループ、解析、設計
                                                  │
                                                  ▼
                                      表示しているパネル：その表示が結果を描く（408、423–449）
配置（058、487–494：行、幅、高さ、たたみ、ウィンドウ）──▶ パネルを置き、描き直す
```

ファイルは層になっていて、それぞれ下の層だけを使います（`tests/structure.test.ts` が確かめます。[MODULES.md](MODULES.md) に層の間の import と各ファイルの内容があります）。ページは計算の層が計算したものを描くだけです。パネルが示すものは 400 未満の関数（`muPanel`、`lmiDesignSteps`、`ltrCurves`、`sdController`、`weightsOf` など）で、ページが 050 未満の道具から取るのは型、構文解析のエラー、数の書き方だけです（同じテストが確かめます）。

| ファイル | 層 | 内容 |
| --- | --- | --- |
| 010–049 | 基本 | 更新履歴、言語、翻訳（`T()`）、行列（`030`、LambdaPhi と共有）、複素行列、特異値、リアプノフ・リカッチ方程式、状態空間、ノルム、H∞ 設計、H∞ ループ整形、平衡化打ち切り、ハリトノフ、構文解析（`040`、共有）と s の伝達関数、数と多項式の書き方と TeX（`042`） |
| 050–069 | モデル | 例の制御対象と重み（`MODELS`）、入力した制御対象、演習の種類、信号、パネル（`PANELS`）、配置と設定（`CONTROLLERS`、`CARD_NAMES`）、設定 `S` とその読み込み（`readState`） |
| 070–399 | 計算 | 応答、離散時間、信号、自己採点の演習、シナリオ、設定の制御器、ノルム、混合感度、余裕、仕様、不確かさ、ロバスト安定と性能、結果 `analyze()`、伝達関数、設計課題、一般化制御対象、ブロック線図、書き出しの文字列。ページに触れない |
| 400–419 | ページの基本 | ページの要素と翻訳、フック、表、メニューとウィンドウ（LambdaPhi と共有）、MathJax で組む数式（`407`）、パネルの表示（`408`）、図、制御対象の概略図、「制御器」の区画のタブ |
| 420–989 | ページ | 設定パネルとそのイベント、各パネルの表示（`423`–`449`）、`update()`、書き出しとファイル、言語、マニュアル、更新履歴、ハンドル、スマートフォンのバー、パネルの配置とメニュー、別のウィンドウ |
| 990 | 起動 | ページを作る |

- **計算の層はページに触れない。** 設定を受け取って結果を返すので、単体テストと教科書（`GammaDeltaCore`）が直接使えます。`update()`（`440-update.ts`）は `analyze()` で結果を一度計算し、表示しているパネルを描きます。
- **パネルは表示の登録。** 各パネルは `addView`（`408-panel-views.ts`）で描き方を登録します。`update()` はパネルの名前を知らずに、表示しているパネルをすべて描きます。
- **ファイルの上限。** 1 ファイル 600 行、1 関数 80 行、import 14 ファイル、export 16 個まで（`tests/modules.test.ts` に挙げたファイルを除く）。export はすべてファイルの外で使い、同じ名前を 2 度 export しません。

### 拡張

GammaDelta の多くは表でできています。新しい種類は表の 1 項目で、ページのほかの部分はそれに従います。どれを足したときも、名前の訳（`src/i18n.json`）、マニュアルの説明（`docs/manual/manual.<lang>.md`）、`SPEC.md`・`SPEC.ja.md` を更新し、`npm test` と `npm run test:ui` を実行してください。足りないものは型チェックとテストが示します。

| 足すもの | 書くこと |
| --- | --- |
| 例の制御対象 | `MODELS`（`050-models.ts`：名前、単位つきのパラメータ、状態、系）の項目、`SKETCHES`（`415-plant-sketch.ts`）の概略図、名前とパラメータ名の訳（`tests/kinds.test.ts` がすべての種類の制御器で動かす） |
| 制御器の種類 | `CONTROLLERS`（`059-kinds.ts`：名前と使う入力）と `DESIGNS`（`082-controller.ts`：作り方）の項目。「制御器」の区画の新しい枠は `src/index.html` の `data-tab` と `data-label` をもつ `.ctrl-box`（タブは `418-ctrl-tabs.ts` が作る） |
| パネル | `PANELS`（`057-panels.ts`：名前、「表示する図」のグループか、「解析・設計」の話題 `analysis`（`ANALYSIS_TOPICS` のどれか））の項目、`src/index.html` の区画 `id="panel-<id>"`（空の `<h3></h3>` つき）、表示のファイル（`423`–`449`）の `addView('<id>', …)`。`tests/panels.test.ts` が 3 つを確かめる |
| 設定の区画 | `CARD_NAMES`（`059-kinds.ts`、メニュー「系の設定」の順）の項目と、`src/index.html` のカード `<section class="scard" data-card="<key>">`（空の `<h2></h2>` つき）。数の入力は `NUMBERS`（`422-settings-events.ts`） |
| 目標値・外乱の種類 | `REF_NAMES` か `DIST_NAMES`（`056-signal-kinds.ts`）と、`GENERATORS`（`072-signals.ts`）の作り方 |
| 自己採点の演習の種類 | `QUIZ_NAMES`（`052-quiz-kinds.ts`）、`074-quiz-loops.ts`・`075-quiz-design.ts`・`076-quiz-robust2.ts`（2 冊目）のどれかの項目、`EXER_TOPICS`（`059-kinds.ts`）の話題 |
| 設計課題の種類 | `TASK_KINDS`（`059-kinds.ts`）と `TASKS`（`092-task.ts`）の項目 |
| 書き出し | `EXPORTS`（`448-export.ts`）の項目。結果から作る文字列は `095-export.ts` |
| 設定 | `State` の欄とその既定値（`060-state.ts`）、`SETTING_FIELDS`（`061-read-state.ts`：種類と範囲、選択肢の値とその名前、または項目のリスト。保存した設定とリンクはこれで読む）の項目。ページの入力は道筋を渡した `fieldNumber`・`fieldSelect`・`fieldCheck`・`fieldList`・`fieldItem` と選択肢の `fieldOptions`（`419-setting-inputs.ts`）で、範囲・値・名前は同じ項目から取る（`tests/settings-read.test.ts` が全設定にあることを確かめる） |
| 言語 | `LANGUAGES`（`015-languages.ts`）の項目と、`src/i18n.json` のすべての項目の訳 |

### コードの書き方

- TypeScript のファイルは [Prettier](https://prettier.io/) で整形します（`.prettierrc.json`：120 桁、シングルクォート）。コミットの前に `npm run format` を実行してください。GitHub Actions が `npm run format:check` で確かめます。
- どのソースファイルも `SPDX-License-Identifier: Apache-2.0` と `Copyright 2026 Masanobu Koga` で始め、`src/ts` のファイルはその後に題名（`/* ===== 題名 ===== */`）を書きます。1 ファイル 1 つの話題です。
- UI の文字列は英語で `T('…')`（HTML では `data-i18n`）と書きます。表に置いて後で訳す文字列は、表の前の行に `// T: …` と書きます（`tests/structure.test.ts` がそこから集めます）。

### TypeScript

- スクリプトは TypeScript で、`npm run typecheck`（`npm test` にも含む）ですべての厳しいチェックをかけて型を確かめます。
- 取り除くだけで済む TypeScript だけを使います：型、interface、`as`、省略できる引数。`enum`、`namespace`、引数のプロパティは使いません。
- 各ファイルは ES モジュールで、使うものを番号の小さいファイルから import します。ファイルの先頭で依存が読め、循環はありません。
- ビルドのスクリプト、単体テスト、ブラウザのテストも TypeScript で、Node.js（型の取り除き）と Playwright が直接実行し、`tsconfig.node.json` で確かめます。

## 翻訳

- UI の文字列は英語で書き、`src/i18n.json` の辞書（キーは英語の文字列）でほかの 9 言語に訳します。訳の欠けと使われなくなった項目は `npm test` が報告します。
- 利用者マニュアルは言語ごとに書いてあります（`docs/manual/manual.<lang>.md`）。画面の名前はその言語のもの、スクリーンショットもその言語のページです。
- 言語を足すときは、`LANGUAGES` の項目、辞書のすべての項目の訳、マニュアルとそのスクリーンショット（`npm run manual -- --shots`）を足します。欠けているものは `npm test` が報告します。

## 版の管理と更新履歴

- 版番号は `src/ts/010-changelog.ts` の配列 `CHANGELOG` の最初の項目で、ページの右上に表示します（クリックで更新履歴を開く。`npm run build` が `<meta name="version">` にも書きます）。
- 新しい版は `CHANGELOG` の先頭に、英語の項目を `en`、日本語の項目を `ja` に書きます（同じ数・同じ順）。
- `npm run docs` が [CITATION.cff](CITATION.cff)（最新の項目の版と日付）と `MODULES.md` を作ります。直接編集しないでください。
- README は英語（[README.md](README.md)）と日本語（このファイル）があります。内容が変わったら両方を更新してください。
- **リリース。** メンテナーが最新の版のタグを手で push してリリースします：`git tag v0.55.0 && git push origin v0.55.0`。するとワークフロー `.github/workflows/release.yml` が、タグが更新履歴の最新の版であることを確かめ、単体テストを実行し、`index.html`、コア `gammadelta-core.js`・`.mjs`・`.d.mts`・`.d.ts`（`npm run core`）、サイトの zip を付けた GitHub のリリースを作ります。説明は更新履歴の英語と日本語から作ります（`node scripts/gen-docs.ts --notes`）。GitHub Pages の公開元が GitHub Actions のとき（Settings › Pages › Source: GitHub Actions）は、続けて `main` で自分をもう一度動かし、タグのサイト（`npm run pages`）を <https://m-koga.github.io/gammadelta/> に置きます（環境 `github-pages` はタグからでなく `main` からだけ配置を許すため）。ワークフローを手で動かすと（Actions › Release › Run workflow）、今の `main`、または *tag* に指定した版のタグを、リリースなしで Pages に置きます。
- **DOI。** リポジトリを [Zenodo](https://zenodo.org/) に結び付けると（GitHub でサインインし、リポジトリをオンにする）、リリースごとに DOI が付きます。Zenodo は `CITATION.cff` を読みます。

## 使っているもの

`index.html` にはほかの人が書いたコードは入っていません。ページを開くと、ブラウザが次のものをインターネットから読み込みます。ほかの Web ページと同じく、これらのサービス（とページのサーバー）は訪問者の IP アドレスとブラウザを知ります。シミュレーター自身は設定も結果もどこにも送りません。「リンクをコピー」で作るリンクは設定を `#` の後に置き、ブラウザはこれをサーバーに送りません。

| ソフトウェア | ライセンス | 使い方 |
| --- | --- | --- |
| [MathJax](https://www.mathjax.org/) 3 | Apache-2.0 | 数式を組む。jsDelivr の CDN から読み込む |
| [Noto Sans JP](https://fonts.google.com/noto) | SIL Open Font License 1.1 | 画面のフォント。Google Fonts から読み込む |
| [JetBrains Mono](https://www.jetbrains.com/lp/mono/) | SIL Open Font License 1.1 | 数字と式のフォント。Google Fonts から読み込む |

開発だけに使うもの（ページには含まない）：

| ソフトウェア | ライセンス | 用途 |
| --- | --- | --- |
| [Node.js](https://nodejs.org/) 22.18 以上 | MIT | ビルドと単体テスト（組み込みの型の取り除きでスクリプトとテストを実行） |
| [TypeScript](https://www.typescriptlang.org/) | Apache-2.0 | 型チェック |
| [esbuild](https://esbuild.github.io/) | MIT | `src/ts` のモジュールをページのスクリプトにまとめる |
| [Playwright](https://playwright.dev/) | Apache-2.0 | ブラウザのテスト、マニュアルのスクリーンショット、PNG のアイコン、時間の測定 |
| [Prettier](https://prettier.io/) | MIT | 整形 |
| [@types/node](https://www.npmjs.com/package/@types/node) | MIT | Node.js の型 |
| [Pillow](https://python-pillow.org/)（Python） | MIT-CMU | PNG のアイコンを小さくする |
| [python-control](https://python-control.org/) と [slycot](https://github.com/python-control/Slycot)（Python） | BSD-3-Clause、GPL-2.0 | テストの参照値（`npm run reference`）。ビルドとテストには不要 |

版は `package.json` / `package-lock.json` のとおりです。

## 作成者と著作権

古賀 雅伸（九州工業大学）

Copyright © 2026 Masanobu Koga。この表示はビルドが `package.json` の `author` と更新履歴の年から作り、ページのソースの先頭に入れます。

## ライセンス

[Apache License 2.0](LICENSE)（`Apache-2.0`）で公開しています。[NOTICE](NOTICE) も見てください。どのソースファイルも `SPDX-License-Identifier: Apache-2.0` と `Copyright 2026 Masanobu Koga` の行で始まります（そのファイルのコメントの書き方で）。新しいファイルにも必要です（`tests/structure.test.ts` が確かめます）。著作権の表示とライセンスを残し、変更した点を示し、NOTICE のファイルを渡せば、改変したものも含めて使用・複製・改変・配布できます。ソフトウェアは「現状のまま」提供され、いかなる保証もありません。大事な結果はほかの方法でも確かめてください。

## AI の支援を受けた開発

GammaDelta は、Anthropic の AI モデル [Claude](https://www.anthropic.com/claude) の支援を受けて開発しました。機能、制御工学の内容、設計は作成者が決め、結果を確かめました。コード、テスト、文書の多くは、作成者の指示のもとで Claude が書きました（コミットに `Co-Authored-By: Claude` と記しています）。計算は、解析解、python-control と SLICOT の参照値、設計の性質に対して自動テストで確かめています（ACCURACY.ja.md）。
