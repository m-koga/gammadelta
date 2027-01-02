// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Change log =================
   The newest entry first; its version is the version of the page (scripts/build.ts). en and ja have the same number
   of items in the same order. */
interface ChangeEntry {
  v: string;
  d: string;
  en: string[];
  ja: string[];
}
// en: English, ja: Japanese (the same number of items in the same order)
export const CHANGELOG: ChangeEntry[] = [
  {
    v: '0.79.0',
    d: '2027-01-02',
    en: [
      'The worst step response is searched inside the box of the uncertain parameters too, not only at its vertices: the largest overshoot and the longest settling time need not be at a vertex. From the vertices, the direction of the worst combination, the centre, the centres of the faces and a Halton sequence filling the box, a pattern search climbs from the two largest (at most 300 step responses; an unstable loop ends it). The panel Structured singular value μ gives the two values with whether each is at a vertex or inside the box, and draws the response of the largest overshoot (dashed); the panel Comparison of the robust designs measures the worst overshoot and settling time this way. For the two-inertia system measured at the load with a PID controller, the largest overshoot is 21.6 % inside the box against 21.3 % at the vertices.',
      'Development: boxWorst (081-box-search.ts), the largest values of measures over a box; vertexSteps(…, search) gives the worst points found (inside); tests box-search.',
    ],
    ja: [
      '最悪のステップ応答を，不確かなパラメータの箱の頂点だけでなく内部でも探す：最大の行き過ぎ量や最長の整定時間は頂点にあるとは限らない。頂点，最悪の組合せの方向，中心，面の中心，箱を埋めるハルトン列の点から始め，大きい 2 点からパターン探索で登る（ステップ応答は多くて 300 回。ループが不安定になれば終わる）。パネル「構造化特異値 μ」はその 2 つの値と，それぞれが頂点か箱の内部かを示し，最大の行き過ぎ量の応答を破線で描く。パネル「ロバスト設計の比較」は最悪の行き過ぎ量と整定時間をこの方法で測る。負荷側で測る 2 慣性系と PID 制御器では，最大の行き過ぎ量は頂点の 21.3 % に対し箱の内部で 21.6 %。',
      '開発：boxWorst（081-box-search.ts）は箱の上での量の最大を探す。vertexSteps(…, search) は見つけた最悪の点（inside）を返す。テスト box-search。',
    ],
  },
  {
    v: '0.78.0',
    d: '2027-01-02',
    en: [
      'The frequencies added around the peaks of μ (version 0.77) are drawn as small dots on the curves of μ, in the panels Structured singular value μ (the upper bound and μ of robust performance), D–K iteration (each iteration) and Comparison of the robust designs (each design), with the legend “frequencies added around the peaks”.',
      'Development: muFreq, muAnalysis, rpAnalysis and the steps of D–K iteration give which frequencies were added (added); drawPlot draws a dot in the legend of a series of dots, and the size of its dots (dotRadius).',
    ],
    ja: [
      'μ の山のまわりに加えた周波数（版 0.77）を，μ の曲線の上に小さな点で描く。パネル「構造化特異値 μ」（上界とロバスト性能の μ），「D–K 反復」（各反復），「ロバスト設計の比較」（各設計）で，凡例は「山のまわりに加えた周波数」。',
      '開発：muFreq，muAnalysis，rpAnalysis と D–K 反復の各段は，どの周波数を加えたか（added）を返す。drawPlot は点の系列の凡例を点で描き，点の大きさ（dotRadius）を指定できる。',
    ],
  },
  {
    v: '0.77.0',
    d: '2027-01-02',
    en: [
      'The grid of frequencies of μ is refined around its peaks: μ of real parameters, and of a lightly damped resonance, peaks sharply between the points of a grid, whose largest value may then be far below the peak. Around the largest local maxima of the upper bound (at most two, above half of the largest), the midpoints of the intervals on both sides and the top of the parabola through the three points of −1/μ² (in log ω) are added, round by round, until the peak changes by less than 10⁻⁴ or the intervals are narrower than 0.02 % (at most eight rounds). In the panels Structured singular value μ (robust stability and robust performance), D–K iteration (the μ of each iteration; the scalings keep their grid), Controller reduction and Comparison of the robust designs. A resonance with ζ = 0.001 on 20 frequencies: the peak found goes from 1.2 % of the true value to 99.9 % (ACCURACY.md).',
      'Development: muFreq(M, blocks, w, { refine }) refines the grid; muAnalysis and rpAnalysis refine unless { refine: false } (rpAnalysis now returns its frequencies w); the steps of D–K iteration give the frequencies of their D step (dw).',
    ],
    ja: [
      'μ の周波数の格子を山のまわりで自動で細かくする：実パラメータの μ や減衰の小さい共振は格子の点の間で鋭い山をもち，格子の点での最大値は山よりずっと小さいことがある。上界の大きい極大（多くて 2 つ，最大の半分以上）のまわりに，両側の区間の中点と，−1/μ² の 3 点を通る放物線（log ω について）の頂点を加え，山の変化が 10⁻⁴ 未満か区間が 0.02 % より狭くなるまで繰り返す（多くて 8 回）。パネル「構造化特異値 μ」（ロバスト安定とロバスト性能），「D–K 反復」（各反復の μ。スケーリングは元の格子），「制御器の低次元化」，「ロバスト設計の比較」で使う。ζ = 0.001 の共振を 20 点の周波数で：見つかる山は真の値の 1.2 % から 99.9 % になった（ACCURACY.md）。',
      '開発：muFreq(M, blocks, w, { refine }) が格子を細かくする。muAnalysis と rpAnalysis は { refine: false } でなければ細かくする（rpAnalysis は周波数 w も返す）。D–K 反復の各段は D ステップの周波数（dw）を返す。',
    ],
  },
  {
    v: '0.76.1',
    d: '2027-01-02',
    en: [
      'Development: the test coverage measured correctly (the browser tests write the coverage of a page before it is reloaded or left; it was lost, so that the handles of the sizes, for example, looked untested), and tests added for the rarely taken branches: the workers when the page cannot use them (a data URL, a worker that does not start, data that cannot be sent), stopping the sweep of the period and D–K iteration after an iteration, saving files in the viewer of claude.ai, and the computing layers (edge-cases.test.ts). The code lines run by the tests: 97.9 % → 99.2 %; the functions never run: 74 → 48.',
    ],
    ja: [
      '開発：テストの網羅率を正しく測る（ブラウザのテストはページを読み込み直す・移る前にその記録を書き出す。これまでは失われ，たとえば大きさの取っ手が試されていないように見えていた）。あまり通らない分岐のテストを足した：ページがワーカーを使えないとき（data の URL，始まらないワーカー，送れないデータ），周期の掃引と 1 回目の後の D–K 反復の中止，claude.ai のビューアーでのファイルの保存，計算の層（edge-cases.test.ts）。テストで実行するコードの行：97.9 % → 99.2 %，一度も実行しない関数：74 → 48。',
    ],
  },
  {
    v: '0.76.0',
    d: '2027-01-02',
    en: [
      'The heavy computations of the panels (μ, Analysis and Design with LMIs, the margins of LQG, LPV, D–K iteration, Controller reduction, Sampled-data control and Comparison of the robust designs) run in Web Workers: the page stays responsive while they run (its longest task about 0.1 s instead of up to some seconds), and at most one computation fewer than the processors runs at once.',
      'A button Stop in the panel stops its computation at once; Compute again (or Continue for the computations made step by step) takes it up again. A new computation of a panel for other settings stops the one running.',
      'Where workers cannot be made, the page computes as before. The results are the same; in a worker a computation takes about a third longer, and the page is about 190 KB larger (the script of the workers).',
      'Development: 109-work.ts (the computations by name, and the worker that answers the page), 411-worker.ts (the workers of the page), 413-later.ts (the computations after drawing, with their buttons); the panel LPV takes its simulation from the worker (lpvPanel); npm run performance measures the time to the result and the longest task of the page.',
    ],
    ja: [
      '区画の重い計算（μ，LMI による解析と設計，LQG の余裕，LPV，D–K 反復，制御器の低次元化，サンプル値制御，ロバスト設計の比較）を Web Worker で行うようにした。計算の間もページは操作に応え（ページの最長のタスクは最大数秒から約 0.1 s に），同時に動かす計算はプロセッサの数より 1 つ少ない数まで。',
      '区画のボタン「中止」で計算をすぐ止め，「もう一度計算」（段階ごとに進む計算は「続ける」）で再開する。区画が別の設定の計算を始めると，動いている計算を止める。',
      'ワーカーを作れない環境では，これまでどおりページが計算する。結果は同じ。ワーカーでは計算に 3 割ほど長くかかり，ページは約 190 KB 大きくなった（ワーカーのスクリプト）。',
      '開発：109-work.ts（名前で呼ぶ計算と，ページに答えるワーカー），411-worker.ts（ページのワーカー），413-later.ts（描いた後の計算とそのボタン）。区画 LPV はシミュレーションもワーカーから受け取る（lpvPanel）。npm run performance は結果までの時間とページの最長のタスクを測る。',
    ],
  },
  {
    v: '0.75.2',
    d: '2027-01-01',
    en: [
      'Faster, with the same results (this computer; PERFORMANCE.md): computing and drawing every panel again after a change takes 0.15 s instead of 0.6 s, changing the language 0.1 s instead of 0.5 s, and the panels computed after the page is drawn show their results sooner: μ 1.9 s → 0.9 s, LQG and LTR 5.3 s → 0.5 s, Design with LMIs 1.5 s → 0.7 s, Analysis with LMIs 7.8 s → 3.3 s, Controller reduction 7.0 s → 3.1 s.',
      'How: the Schur complement of the LMI solver is computed from the nonzero entries of the constraint matrices; the margins k_m of LQG and of the comparison of designs no longer compute μ over frequency; the frequency response of a system reuses its work arrays at every frequency; the matrix helpers are plain loops.',
      'The panel Gain scheduling and LPV computes its LMIs after the page is drawn (“Computing the LMIs…”), so it no longer holds up the other panels.',
      'Development: npm run performance also measures the panels computed after the page is drawn.',
    ],
    ja: [
      '結果を変えずに速くした（この計算機。PERFORMANCE.ja.md）：変更のあとにすべての区画を計算して描き直す時間が 0.6 s から 0.15 s に、言語の切り替えが 0.5 s から 0.1 s になり、描いた後に計算する区画の結果が早く出る：μ 1.9 s → 0.9 s、LQG と LTR 5.3 s → 0.5 s、LMI による設計 1.5 s → 0.7 s、LMI による解析 7.8 s → 3.3 s、制御器の低次元化 7.0 s → 3.1 s。',
      '方法：LMI のソルバーのシューア補行列を制約の行列の非零の要素だけから計算する。LQG と設計の比較の余裕 k_m では周波数ごとの μ を計算しない。系の周波数応答は作業用の配列をすべての周波数で使い回す。行列の基本の関数を単純なループにした。',
      '区画「ゲインスケジューリングと LPV」は LMI を描いた後に計算し（「LMI を計算中…」）、ほかの区画の描画を止めないようにした。',
      '開発：npm run performance が描いた後に計算する区画の時間も測る。',
    ],
  },
  {
    v: '0.75.1',
    d: '2027-01-01',
    en: [
      'Gain margins now include the zero-frequency stability boundary in Doyle’s LQG example and other loops. The LQG panel shows open gain intervals with seven significant digits.',
    ],
    ja: [
      'Doyle の LQG の例などで、周波数 0 での安定限界をゲイン余裕の計算に含めるよう修正。LQG パネルでは安定なゲインの範囲を開区間で示し、端点を有効数字 7 桁で表示。',
    ],
  },
  {
    v: '0.75.0',
    d: '2026-12-31',
    en: [
      'The menu Exercises puts its 26 exercises under six topics instead of thirteen, in the order of the two textbooks: sensitivity, norms and uncertainty; robust stability and performance; design and implementation; μ and LMIs; H2 control, LQG and sampled data; design tasks.',
      'Development: the manuals name every topic of the menu Exercises (tests/manual.test.ts).',
    ],
    ja: [
      'メニュー「演習」の 26 の演習を、13 の話題から 6 つの話題にまとめた（2 冊の教科書の順）：感度関数・ノルム・不確かさ、ロバスト安定と性能、設計と実装、μ と LMI、H2 制御・LQG・サンプル値、設計課題。',
      '開発：マニュアルが「演習」のすべての話題を挙げることを tests/manual.test.ts が確かめる。',
    ],
  },
  {
    v: '0.74.0',
    d: '2026-12-31',
    en: [
      'The menu Analysis and design lists its 25 panels under seven numbered topics side by side, as the menu Exercises: robustness analysis, H∞ control, structured uncertainty and μ, linear matrix inequalities, H2 control, LQG and LPV, model reduction and digital control, evaluation and comparison (a narrow screen shows them one under another, scrolling).',
      'Development: the topic of each panel of the menu is its entry analysis in PANELS (057-panels.ts), one of ANALYSIS_TOPICS; the manuals name every topic (tests/manual.test.ts).',
    ],
    ja: [
      'メニュー「解析・設計」の 25 のパネルを、「演習」と同じく番号つきの 7 つの話題の下に横に並べた：ロバスト性の解析、H∞ 制御、構造化された不確かさと μ、線形行列不等式、H2 制御・LQG・LPV、低次元化とディジタル制御、評価と比較（狭い画面では縦に並び、スクロールする）。',
      '開発：メニューでの各パネルの話題は PANELS（057-panels.ts）の項目 analysis で、ANALYSIS_TOPICS のどれかにする。マニュアルがすべての話題を挙げることを tests/manual.test.ts が確かめる。',
    ],
  },
  {
    v: '0.73.0',
    d: '2026-12-31',
    en: [
      'Six self-check exercises for the second textbook, under four new topics of the menu Exercises: Stability margin of an uncertain gain (structured uncertainty and μ), An LMI of two variables (linear matrix inequalities), Kalman filter of a first-order plant and LQR of a first-order plant (H2 control and LQG), Discretization by the zero-order hold and Gain limit of a sampled loop (sampled-data control). Each is solved by hand with small numbers, shows its steps, and Try it in the simulator opens the panel where its answers can be read (Structured singular value μ, Linear matrix inequalities (LMI), H2 control and the Kalman filter, LQG and loop transfer recovery, Digital control).',
      'Development: the kinds of the second textbook are in 076-quiz-robust2.ts, and the table of the kinds is 077-quiz.ts; tests/quiz.test.ts checks their answers against what those panels compute.',
    ],
    ja: [
      '2 冊目の教科書のための自己採点の演習を 6 種類、メニュー「演習」の 4 つの新しい話題の下に加えた：不確かなゲインの安定余裕（構造化された不確かさと μ）、2 変数の LMI（線形行列不等式）、1 次の制御対象のカルマンフィルタと 1 次の制御対象の LQR（H2 制御と LQG）、0 次ホールドによる離散化とサンプル値のループのゲインの限界（サンプル値制御）。どれも小さな数で手で解け、途中の計算を示し、「シミュレーターで試す」で答えを読めるパネル（構造化特異値 μ、線形行列不等式（LMI）、H2 制御とカルマンフィルタ、LQG とループ伝達回復、ディジタル制御）を開く。',
      '開発：2 冊目の演習の種類は 076-quiz-robust2.ts に、種類の表は 077-quiz.ts にした。tests/quiz.test.ts が、その答えをそれぞれのパネルの計算と照らし合わせる。',
    ],
  },
  {
    v: '0.72.10',
    d: '2026-12-31',
    en: [
      'Development: the public API of the core (scripts/core-api.ts) has what each panel shows (muPanel, lmiDesignSteps, ltrCurves, sdController, weightsOf, dkRun and the others), the table of the settings (SETTING_FIELDS, takes) and closeAt, so that a page (the Web edition of the textbooks) can draw what the panels draw without the page of GammaDelta.',
      "Development: more files are the same as LambdaPhi's (scripts/shared.ts): the dialog of the user manual (480) and its script of generated parts, the handles of the panels (488), the site for GitHub Pages with its icons and its test (its names from scripts/app.ts), and the coverage of the tests. The rows of the text of a matrix are read by one function of the shared parser (matrixRows of 040-parser.ts), for the matrices of numbers and of transfer functions alike.",
    ],
    ja: [
      '開発：コアの公開 API（scripts/core-api.ts）に、各パネルが示すもの（muPanel、lmiDesignSteps、ltrCurves、sdController、weightsOf、dkRun ほか）、設定の表（SETTING_FIELDS、takes）と closeAt を加えた。ほかのページ（教科書の Web 版）が、GammaDelta のページなしでパネルと同じものを描ける。',
      '開発：LambdaPhi と同じファイルを増やした（scripts/shared.ts）：利用者マニュアルのダイアログ（480）と生成部分のスクリプト、パネルの取っ手（488）、GitHub Pages のサイトとアイコンとそのテスト（名前は scripts/app.ts から）、テストの網羅率。行列の文字列の行は共有の構文解析の 1 つの関数（040-parser.ts の matrixRows）で読み、数の行列と伝達関数の行列の両方に使う。',
    ],
  },
  {
    v: '0.72.9',
    d: '2026-12-31',
    en: [
      'Development: what the panels computed themselves is in the computing layer, where it is tested (tests/panel-computations.test.ts) and can be used by the textbook: μ, the responses at the vertices and robust performance of the panel Structured singular value μ (muPanel of 099-structured.ts), the responses of an LMI design (lmiDesignSteps of 101-lmi-design.ts), the frequency responses of the LQR and LQG loops (ltrCurves of 103-lqg-ltr.ts), the three controllers of sampled-data control (sdController of 106-sampled.ts), the weights of the settings (weightsOf of 093-genplant.ts), and the D–K iteration of the settings with the gains of its fits (108-dk-run.ts).',
      'Development: the inputs of the settings (fieldNumber, fieldSelect, fieldOptions, fieldCheck, fieldList, fieldItem, with options and onChange) are one file, 419-setting-inputs.ts, which the panels import alone; the shorter function closeAt (099-structured.ts) closes the channels of the blocks.',
      'Development: the page takes from the toolkits below 050 (matrices, systems, norms, the solvers of H∞, LMIs and μ) only types, the errors of the parser and the writing of numbers (tests/structure.test.ts).',
    ],
    ja: [
      '開発：パネルが自分で計算していたものを計算の層に移し、そこでテストし（tests/panel-computations.test.ts）、教科書からも使えるようにした：パネル「構造化特異値 μ」の μ・頂点の応答・ロバスト性能（099-structured.ts の muPanel）、LMI による設計の応答（101-lmi-design.ts の lmiDesignSteps）、LQR と LQG のループの周波数応答（103-lqg-ltr.ts の ltrCurves）、サンプル値制御の 3 つの制御器（106-sampled.ts の sdController）、設定の重み（093-genplant.ts の weightsOf）、設定の D–K 反復とその当てはめのゲイン（108-dk-run.ts）。',
      '開発：設定の入力（fieldNumber・fieldSelect・fieldOptions・fieldCheck・fieldList・fieldItem と options・onChange）を 1 つのファイル 419-setting-inputs.ts にまとめ、パネルはこれだけを import するようにした。ブロックの通り道を閉じる closeAt（099-structured.ts）を 1 つの関数にした。',
      '開発：ページが 050 未満の道具（行列、系、ノルム、H∞・LMI・μ のソルバー）から取るのは、型、構文解析のエラー、数の書き方だけにした（tests/structure.test.ts）。',
    ],
  },
  {
    v: '0.72.8',
    d: '2026-12-31',
    en: [
      'Development: the choices of SETTING_FIELDS (061-read-state.ts) carry the names of their values, and the selects of the settings take their options from them (fieldOptions of 420-settings.ts): the names written in the page (src/index.html), in the panels and in other tables are gone (the names of the reduction methods, the norms and the examples of the LMI panel are tables of their kinds: RED_NAMES, NORM_NAMES, LMI_EXAMPLES). A select of a whole number (the order of the prefilter, the order of the fits of D) takes its options from the limits of its field.',
      'Development: the lists of numbers are fields too (the factors of the varied parameter, the cost and the range of the LMI plane, q of loop transfer recovery, the gain errors, the bounds of the interval polynomial, read together), with their inputs fieldList and fieldItem (422-settings-events.ts) in place of four parsers that repeated their limits. tests/settings-read.test.ts checks the lists too.',
    ],
    ja: [
      '開発：SETTING_FIELDS（061-read-state.ts）の選択肢がその値の名前を持ち、設定の選択欄はその選択肢をここから取るようにした（420-settings.ts の fieldOptions）。ページ（src/index.html）やパネル、ほかの表に書いていた名前はなくなった（低次元化の方法、ノルムの系、LMI の例の名前はそれぞれの種類の表 RED_NAMES・NORM_NAMES・LMI_EXAMPLES に）。整数の選択欄（前置補償器の次数、D の当てはめの次数）は項目の範囲から選択肢を作る。',
      '開発：数のリストも項目にした（変える倍率、LMI 平面のコストと範囲、ループ伝達回復の q、ゲインの誤差、区間多項式の上下限（一緒に読む））。入力は 422-settings-events.ts の fieldList・fieldItem で、範囲を繰り返していた 4 つの読み取りの関数はなくなった。tests/settings-read.test.ts がリストも確かめる。',
    ],
  },
  {
    v: '0.72.7',
    d: '2026-12-31',
    en: [
      'Development: one table of the settings, SETTING_FIELDS (061-read-state.ts, as LambdaPhi): each setting by its path with its kind and limits or the values it takes. A saved state and a link are read by it, and the inputs of the page take their limits from it (fieldNumber, fieldSelect, fieldCheck of 422-settings-events.ts) in place of limits written twice (some differed: an input could take a value the reading of a link refused). A new setting is one entry; tests/settings-read.test.ts checks that every setting has one, that each default is valid and that each field reads what it takes and keeps its default otherwise.',
      'Fix: a saved state or a link with a kind of reference or disturbance named as a property of every object (such as toString) was read as a kind.',
    ],
    ja: [
      '開発：設定の 1 つの表 SETTING_FIELDS（061-read-state.ts、LambdaPhi と同じ考え方）。各設定をその道筋で、種類と範囲または取る値とともに書く。保存した設定とリンクはこの表で読み、ページの入力も範囲をこの表から取る（422-settings-events.ts の fieldNumber・fieldSelect・fieldCheck）。範囲を 2 か所に書かなくなった（以前は一部が食い違い、入力では受け付ける値をリンクの読み込みが捨てることがあった）。新しい設定は 1 項目でよく、tests/settings-read.test.ts が全設定に項目があること、既定値が正しいこと、各項目が受け付ける値を読み、それ以外では既定値を保つことを確かめる。',
      '修正：保存した設定やリンクの目標値・外乱の種類が、どのオブジェクトにもある名前（toString など）のとき、種類として読んでいた。',
    ],
  },
  {
    v: '0.72.6',
    d: '2026-12-31',
    en: [
      'Development: the operations on complex matrices that μ used (conjugate transpose, sum, scaling, eigenvalues, the Cholesky factor, the inverse of a triangular matrix) are in the file of complex matrices (031-complex.ts), so that 045-mu.ts keeps the bounds of μ (550 lines before, 479 now).',
      'Development: the next longest functions are split into named parts: the elimination and the back substitution of the complex linear systems (031), the drawing of the parameter plane and its table (426), and the double QR step of the eigenvalues, its start and its reflections (030-matrix.ts, the same file as in LambdaPhi). No function is longer than 69 lines.',
    ],
    ja: [
      '開発：μ が使っていた複素行列の演算（共役転置、和、スカラー倍、固有値、コレスキー分解、三角行列の逆行列）を複素行列のファイル（031-complex.ts）に移し、045-mu.ts は μ の上界と下界だけを持つようにした（550 行から 479 行）。',
      '開発：次に長い関数を名前のある部分に分けた：複素数の連立方程式の消去と後退代入（031）、パラメータ平面の描画とその表（426）、固有値の 2 重 QR ステップのはじめと鏡映（030-matrix.ts、LambdaPhi と同じファイル）。最も長い関数は 69 行になった。',
    ],
  },
  {
    v: '0.72.5',
    d: '2026-12-31',
    en: [
      'Development: the files and functions at the limits of tests/modules.test.ts are split by topic. The panels of the transfer functions have a file of their own (449-tf-views.ts); the panels of D–K iteration, LQG and controller reduction take what they compute from the computing layer (muFreqs and rpOfSettings of 099-structured.ts, fitLog10 of 049-dk.ts, settingsLoops and paramMarginOf of 103-lqg-ltr.ts, reductionCurves of 105-reduction.ts), and import from at most 13 files.',
      'Development: the longest functions are split into named parts: the readers of expressions are classes on one reader of a text (TextReader of 040-parser.ts, the same file as in LambdaPhi, with its test tests/parser.test.ts), and robust performance (peak, sensitivity integral, bounds of the unstable zeros and poles), the steps of the SDP solver (measure, direction), the margins (gain, phase, vector) and the panel LMI design (poles, steps) are made of parts. No function is longer than 73 lines.',
    ],
    ja: [
      '開発：tests/modules.test.ts の上限ぎりぎりのファイルと関数を話題ごとに分けた。伝達関数のパネルを独立したファイル（449-tf-views.ts）にし、D–K 反復・LQG・制御器の低次元化のパネルは計算を計算の層から受け取るようにした（099-structured.ts の muFreqs と rpOfSettings、049-dk.ts の fitLog10、103-lqg-ltr.ts の settingsLoops と paramMarginOf、105-reduction.ts の reductionCurves）。どれも import するファイルは 13 個以下になった。',
      '開発：長い関数を名前のある部分に分けた。式の読み取りは、テキストを読む 1 つの道具（040-parser.ts の TextReader。LambdaPhi と同じファイルで、テスト tests/parser.test.ts も共有）の上のクラスにした。ロバスト性能（ピーク、感度積分、不安定零点と不安定極による下界）、SDP ソルバーの反復（評価、方向）、安定余裕（ゲイン、位相、ベクトル）、パネル「LMI による設計」（極、応答）もそれぞれ部分に分けた。最も長い関数は 73 行になった。',
    ],
  },
  {
    v: '0.72.4',
    d: '2026-12-30',
    en: [
      'Development: the panels that compute after the page is drawn (μ, LMI analysis and design, LQG, D–K iteration, controller reduction, sampled-data control, comparison of designs) share one helper for it (later and stepLater of 412-view-kit.ts) in place of eight hand-written timers and busy flags.',
      'Development: the reading of a saved or linked state is a module of its own (061-read-state.ts), and the page reads the settings kept in the browser where it saves them (loadSaved of 440-update.ts).',
    ],
    ja: [
      '開発：ページを描いた後に計算するパネル（構造化特異値 μ、LMI による解析と設計、LQG、D–K 反復、制御器の低次元化、サンプル値制御、ロバスト設計の比較）が、手書きの 8 つのタイマーと実行中の印に代えて、1 つの道具（412-view-kit.ts の later と stepLater）を使うようにした。',
      '開発：保存やリンクの設定の読み込みを独立したモジュール（061-read-state.ts）にし、ブラウザに保存した設定は保存する場所（440-update.ts の loadSaved）で読むようにした。',
    ],
  },
  {
    v: '0.72.3',
    d: '2026-12-30',
    en: [
      'The Japanese name of balanced truncation is 平衡化打ち切り, as in the textbooks (it was 平衡打ち切り in the panel Controller reduction).',
    ],
    ja: [
      '平衡化打ち切り（balanced truncation）の日本語の名前を教科書に合わせて「平衡化打ち切り」にした（パネル「制御器の低次元化」では「平衡打ち切り」だった）．',
    ],
  },
  {
    v: '0.72.2',
    d: '2026-12-30',
    en: [
      'Fix: a stable loop whose output does not rise (such as the zero controller a design task starts with) counted as unstable in the verdicts of the set, and its settling time was 0 and met the specification; it now counts as stable, and its overshoot and settling time are both infinite.',
    ],
    ja: [
      '修正：出力が立ち上がらない安定なループ（設計課題の始めの 0 の制御器など）が，集合の判定で不安定と数えられ，整定時間は 0 で仕様を満たしていた．安定と数え，オーバーシュートと整定時間をどちらも無限大にした．',
    ],
  },
  {
    v: '0.72.1',
    d: '2026-12-30',
    en: [
      'Fix: in the panel Comparison of the robust designs the peak of μ of robust performance is computed also at the frequencies near the pole that the worst parameters put on the axis, as in the panel Structured singular value μ: μ of real parameters peaks sharply there, between the points of the grid, and the peak of the mixed-sensitivity controller was 0.26 instead of 1.04.',
    ],
    ja: [
      '修正：パネル「ロバスト設計の比較」で，ロバスト性能の μ のピークを，パネル「構造化特異値 μ」と同じく，最悪のパラメータが虚軸上に置く極の近くの周波数でも計算するようにした．実数パラメータの μ はそこで格子の点の間に鋭いピークをもち，混合感度の制御器のピークが 1.04 ではなく 0.26 になっていた．',
    ],
  },
  {
    v: '0.72.0',
    d: '2026-12-30',
    en: [
      'The panel Comparison of the robust designs (menu Analysis and design; the second textbook, chapter 14): after Run the designs is pressed, the designs of the two textbooks for the loop of the uncertain parameters of the settings, made one at a time (H∞ mixed sensitivity, H∞ loop shaping, LQG, μ synthesis by D–K iteration, the μ controller reduced to order 4 by the weights of the closed loop) and measured the same way: the order, the peak of μ of robust performance, the margin k_m of the uncertain parameters, the overshoot and the settling time of the nominal response and of the worst vertex of the box, the largest period of a Tustin implementation stable at the samples, and the time of the design; with their step responses and their bounds of μ against frequency.',
      'The design task Robust digital control of a two-inertia system (Exercises › Design tasks): the load inertia and the stiffness in ranges, and two more conditions graded, a controller of at most a given order (reduced if need be) and its loop, discretized by Tustin with the period of the task, stable for every plant of the set; it opens the panels Model reduction and Digital control too.',
      'Development: ROB_DESIGNS, ROB_REDUCED_ORDER, robFreqs, robustDesign, tustinLimit and designMetrics are in the public API of the core.',
    ],
    ja: [
      'パネル「ロバスト設計の比較」（メニュー「解析・設計」；2 冊目の教科書の第 14 章）：「設計を実行」を押すと，設定の不確かなパラメータのループについて 2 冊の教科書の設計を 1 つずつ行い（H∞ 混合感度，H∞ ループ整形，LQG，D–K 反復による μ 設計，閉ループの重みで 4 次に低次元化した μ の制御器），同じ尺度で測る：次数，ロバスト性能の μ のピーク，不確かなパラメータの余裕 k_m，公称の応答と箱の最悪の頂点の応答のオーバーシュートと整定時間，サンプル点で安定な Tustin による実装の最大の周期，設計の時間．ステップ応答と周波数に対する μ の上界の図も示す．',
      '設計課題「2 慣性系のロバストなディジタル制御」（「演習」›「設計課題」）：負荷の慣性とばね定数が範囲にあり，さらに 2 つの条件を判定する．制御器の次数が与えた値以下であること（必要なら低次元化する），課題の周期の Tustin で離散化したループが集合のすべての制御対象で安定であること．パネル「低次元化」と「ディジタル制御」も開く．',
      '開発：ROB_DESIGNS，ROB_REDUCED_ORDER，robFreqs，robustDesign，tustinLimit，designMetrics をコアの公開 API に加えた．',
    ],
  },
  {
    v: '0.71.2',
    d: '2026-12-30',
    en: [
      'Fix: the panel Sampled-data control computes nothing before its new button Run the designs is pressed (then its plots, its two designs and the sweep, again for every change of the settings): before, a page that showed every panel spent minutes on them as soon as it opened.',
    ],
    ja: [
      '修正：パネル「サンプル値制御」は，新しいボタン「設計を実行」を押すまで何も計算しない（押した後は図，2 つの設計，掃引を計算し，設定を変えるたびに計算し直す）．以前は，すべてのパネルを示すページが開くとすぐに数分をそれに費やしていた．',
    ],
  },
  {
    v: '0.71.1',
    d: '2026-12-30',
    en: [
      'The panel Sampled-data control: its legends name the controllers shortly (Tustin, discrete, sampled-data, continuous), so that all fit, and a note below its table counts the points of the sweep of the period while they are computed.',
    ],
    ja: [
      'パネル「サンプル値制御」：凡例で制御器を短く書き（Tustin，離散時間，サンプル値系，連続時間），すべてが収まるようにした．周期の掃引を計算している間は，表の下に計算した点の数を示す．',
    ],
  },
  {
    v: '0.71.0',
    d: '2026-12-30',
    en: [
      'The panel Sampled-data control (menu Analysis and design; the second textbook, chapter 13): the plant of the settings with a digital controller of period h (input held, output sampled), for the mixed sensitivity of the weights of the settings with the reference through the low-pass (ω_r/(s + ω_r))². Three controllers: the controller of the settings discretized by Tustin, the discrete H∞ design at the samples, and the sampled-data H∞ design of the plant lifted with N fast samples in each period (by LMIs through the bilinear map, computed after the page is drawn). Its plots show the step responses between the samples with the samples as dots and the continuous loop, and (with Sweep the period) the sampled-data norms of the three controllers for periods from h/2 to 3h; the table gives the norms at the samples and between them (lifting with 32 instants), the spectral radius and the peaks of y between and at the samples.',
      'Development: sdPlant, liftPlant, toContinuous, toDiscrete, dhinfnorm, sdNorm, sdDesign, sdStep, SD_EVAL_N, sdProblem, sdEvaluate, sdContinuous, sdPeriods and c2d are in the public API of the core.',
    ],
    ja: [
      'パネル「サンプル値制御」（メニュー「解析・設計」；2 冊目の教科書の第 13 章）：設定の制御対象に周期 h のディジタルの制御器を置く（入力はホールド，出力はサンプル）．問題は設定の重みによる混合感度で，目標値は低域通過 (ω_r/(s + ω_r))² を通して加わる．3 つの制御器を比べる：設定の制御器を Tustin で離散化したもの，サンプル点での離散時間の H∞ 設計，各周期に N 個の速いサンプルをもつリフティングした制御対象のサンプル値系の H∞ 設計（双一次変換を通した LMI による．ページを描いた後に計算する）．図はサンプル点の間のステップ応答（サンプル点は点）と連続時間のループ，および（「周期を掃引する」で）h/2 から 3h までの周期での 3 つの制御器のサンプル値系のノルムを示す．表はサンプル点でのノルムとサンプル点の間を含むノルム（32 個の時刻のリフティング），スペクトル半径，サンプル点の間とサンプル点での y の最大を示す．',
      '開発：sdPlant，liftPlant，toContinuous，toDiscrete，dhinfnorm，sdNorm，sdDesign，sdStep，SD_EVAL_N，sdProblem，sdEvaluate，sdContinuous，sdPeriods，c2d をコアの公開 API に加えた．',
    ],
  },
  {
    v: '0.70.0',
    d: '2026-12-30',
    en: [
      'The panel Controller reduction (menu Analysis and design; the second textbook, chapter 12): the controller of the settings, or the best controller of the run of D–K iteration, reduced to each order below its own by balanced truncation, the optimal Hankel norm approximation (Glover; ‖K − K_r‖_H = σᵣ₊₁ and ‖K − K_r‖∞ ≤ Σ σᵢ), balanced truncation of the normalized coprime factors (for an unstable controller; the loop stays stable while their error is below the stability margin b(G, K)) or the frequency-weighted balanced truncation with the weights of the closed loop (Enns; input weight S, output weight S G). The unstable part of the controller is kept by the other three methods. Its plots show the gains of K and K_r of a chosen order, the step responses of the two loops, and the peak of μ of robust performance against the order (or ‖T − T_r‖∞); the table gives for each order the value truncated, the bound, ‖K − K_r‖∞, ‖S G (K − K_r)‖∞ (below 1: stable for sure), ‖T − T_r‖∞ and μ.',
      'Development: stableSplit, hankelApprox, leftCoprime, loopWeights, reduceController, reductionError, hankelNorm, stabilityMargin and RED_METHODS are in the public API of the core; balanced truncation shares its truncation with the weighted method (truncateBalanced, the same results).',
    ],
    ja: [
      'パネル「制御器の低次元化」（メニュー「解析・設計」；2 冊目の教科書の第 12 章）：設定の制御器，または D–K 反復の実行の最良の制御器を，その次数より低いそれぞれの次数に，平衡打ち切り，最適ハンケルノルム近似（Glover；‖K − K_r‖_H = σᵣ₊₁，‖K − K_r‖∞ ≤ Σ σᵢ），正規化既約分解の平衡打ち切り（不安定な制御器にも．分解の誤差が安定余裕 b(G, K) より小さい間はループは安定），または閉ループの重みによる周波数重み付き平衡打ち切り（Enns；入力の重み S，出力の重み S G）で低次元化する．ほかの 3 つの方法は制御器の不安定な部分を残す．図は選んだ次数の K と K_r のゲイン，2 つのループのステップ応答，次数に対するロバスト性能の μ のピーク（または ‖T − T_r‖∞）を示し，表は次数ごとに打ち切る値，上界，‖K − K_r‖∞，‖S G (K − K_r)‖∞（1 より小さければ必ず安定），‖T − T_r‖∞，μ を示す．',
      '開発：stableSplit，hankelApprox，leftCoprime，loopWeights，reduceController，reductionError，hankelNorm，stabilityMargin，RED_METHODS をコアの公開 API に加えた．平衡打ち切りは打ち切りの部分を重み付きの方法と共有する（truncateBalanced．結果は同じ）．',
    ],
  },
  {
    v: '0.69.1',
    d: '2026-12-30',
    en: [
      'Fix: in the panel Gain scheduling and LPV the legend of the norms with θ frozen names its five curves shortly and has room above them, so that none is hidden.',
    ],
    ja: [
      '修正：パネル「ゲインスケジューリングと LPV」の θ を固定したノルムの図の凡例で，5 本の線を短く書き，その上に余白をとった．どの線の凡例も隠れない．',
    ],
  },
  {
    v: '0.69.0',
    d: '2026-12-30',
    en: [
      'The panel Gain scheduling and LPV (menu Analysis and design; the second textbook, chapter 11): one parameter of an example system (by default the load inertia of the two-inertia system) varies over ±r %; the fixed robust H∞ state feedback (one Lyapunov matrix for both ends, any rate of variation) against the LPV gain K(θ) of a Lyapunov matrix that depends on θ, for the largest rate of a sinusoidal variation of a given period. Its plots show the norms of the two closed loops with θ frozen over the range with the bounds of the LMIs, and their responses to a unit step of the disturbance (with u, or as the derivative of a state) while θ varies; the table gives the rate, the bounds (fixed, LPV, frozen), the gains at the ends, the peaks of the responses and the distance of the plants from the polytope.',
      'Design with LMIs: its state feedback accepts a disturbance input B_w other than B (used by the panel above).',
      'Development: lpvPolytope, pdlfDesign, rateOf, lpvDesign and lpvRun are in the public API of the core.',
    ],
    ja: [
      'パネル「ゲインスケジューリングと LPV」（メニュー「解析・設計」；2 冊目の教科書の第 11 章）：例の系のパラメータ 1 つ（既定は 2 慣性系の負荷の慣性）を ±r % 変化させ，固定のロバストな H∞ 状態フィードバック（両端に共通の 1 つのリアプノフ行列，どの速さの変化でも成り立つ）と，θ に依存するリアプノフ行列による LPV のゲイン K(θ)（与えた周期の正弦波の変化の最大の速さに対して）を比べる．図は，θ を範囲で固定したときの 2 つの閉ループのノルムと LMI の上界，θ が変わる間の外乱（u と同じところ，または状態の微分）の単位ステップへの応答を示す．表は速さ，上界（固定，LPV，θ を固定），両端のゲイン，応答の最大，制御対象のポリトープからの距離を示す．',
      'LMI による設計：状態フィードバックが B と異なる外乱の入力 B_w を受け付けるようにした（上のパネルが使う）．',
      '開発：lpvPolytope，pdlfDesign，rateOf，lpvDesign，lpvRun をコアの公開 API に加えた．',
    ],
  },
  {
    v: '0.68.1',
    d: '2026-12-30',
    en: [
      'Fix: in the panel LQG and loop transfer recovery the legends name the loops shortly (LQR, q = …), so that every loop has its legend; an interval of gains without an upper end is written [a, ∞).',
    ],
    ja: [
      '修正：パネル「LQG とループ伝達回復」の凡例でループを短く書く（LQR，q = …）．どのループにも凡例が付くようにした．上端のないゲインの範囲は [a, ∞) と書く．',
    ],
  },
  {
    v: '0.68.0',
    d: '2026-12-30',
    en: [
      'The panel LQG and loop transfer recovery (menu Analysis and design; the second textbook, chapter 10): for a plant with one input and one output, the loop of the LQR K(sI − A)⁻¹B against the loops K(s)G(s) of LQG controllers whose filters have the process noise W + q² (loop transfer recovery at the input, Doyle and Stein), as Nyquist plots near −1 with the circle |1 + L| = 1 and as gains; a table of the interval of the gains that keep each loop stable, the phase margin, the least |1 + L| and the margin k_m of the uncertain parameters, also for the controller of the settings (H2 against H∞).',
      'Development: lqgGeneral (the LQG controller of any weights and noise input, as for Doyle’s example), loopMargins and ltrLoops are in the public API of the core; ACCURACY.md checks Doyle’s example against its closed form and the guaranteed margins of the LQR.',
    ],
    ja: [
      'パネル「LQG とループ伝達回復」（メニュー「解析・設計」；2 冊目の教科書の第 10 章）：1 入力 1 出力の制御対象について，LQR のループ K(sI − A)⁻¹B と，フィルタのプロセス雑音を W + q² とした LQG 制御器のループ K(s)G(s)（入力でのループ伝達回復，Doyle と Stein）を，−1 の近くのナイキスト線図（円 |1 + L| = 1 とともに）とゲインで比べる．表は各ループを安定に保つゲインの範囲，位相余裕，|1 + L| の最小，不確かなパラメータの余裕 k_m を，設定の制御器についても示す（H2 と H∞ の比較）．',
      '開発：lqgGeneral（任意の重みと雑音の入力の LQG 制御器．Doyle の例など），loopMargins，ltrLoops をコアの公開 API に加えた．ACCURACY.md で Doyle の例を閉じた式と，LQR の保証された余裕を確かめる．',
    ],
  },
  {
    v: '0.67.1',
    d: '2026-12-30',
    en: [
      'Fix: in the panel H2 control and the Kalman filter the weight ρ of u has the meaning it has in Design with LMIs, z = [y; ρu] (the LQR of J = E[yᵀy + ρ²uᵀu], R = ρ²I), with the default 0.1; it was R = ρI.',
    ],
    ja: [
      '修正：パネル「H2 制御とカルマンフィルタ」の u の重み ρ を，「LMI による設計」と同じ意味 z = [y; ρu]（J = E[yᵀy + ρ²uᵀu] の LQR，R = ρ²I）にし，既定値を 0.1 にした．これまでは R = ρI だった．',
    ],
  },
  {
    v: '0.67.0',
    d: '2026-12-30',
    en: [
      'The panel H2 control and the Kalman filter (menu Analysis and design; the second textbook, chapter 9): the plant of the settings with white process noise W (entering with u) and white measurement noise V; the Kalman filter (its gain L and the steady covariance P of the error), the LQR of the weight ρ and the H2 (LQG) controller u = −Kx̂. Its plots show the true, measured and estimated output for a unit step of u, or the output of the LQG loop and of the plant without control under the same noise, and a state with its estimate and the band x̂ ± 2σ; the table gives L, √P_ii against the RMS of the errors in the simulation, the poles of the filter and of the regulator, K, the H2 norm of the LQG loop with its two parts tr(CᵀCP) + tr(XLVLᵀ), and the separation of the poles.',
      'Development: kalmanFilter, lqrGain, h2Control, samePoles, noisyEnd, noisyRun, errorRms and h2Panel are in the public API of the core; ACCURACY.md checks the filter and the LQR against closed forms and the H2 norm of the LQG loop against its two parts.',
    ],
    ja: [
      'パネル「H2 制御とカルマンフィルタ」（メニュー「解析・設計」；2 冊目の教科書の第 9 章）：設定の制御対象に白色のプロセス雑音 W（u と同じところに入る）と白色の観測雑音 V を加え，カルマンフィルタ（ゲイン L と誤差の定常の共分散 P），重み ρ の LQR，H2（LQG）制御器 u = −Kx̂ を求める．図は u の単位ステップに対する真の出力・観測した出力・推定した出力，または同じ雑音のもとでの LQG ループと制御なしの制御対象の出力と，状態とその推定値と帯 x̂ ± 2σ を示す．表は L，√P_ii とシミュレーションの誤差の RMS，フィルタとレギュレータの極，K，LQG ループの H2 ノルムとその 2 つの部分 tr(CᵀCP) + tr(XLVLᵀ)，極の分離を示す．',
      '開発：kalmanFilter，lqrGain，h2Control，samePoles，noisyEnd，noisyRun，errorRms，h2Panel をコアの公開 API に加えた．ACCURACY.md で，フィルタと LQR を閉じた式と，LQG ループの H2 ノルムをその 2 つの部分の和と比べる．',
    ],
  },
  {
    v: '0.66.1',
    d: '2026-12-30',
    en: [
      'Fix: the H∞ controller by LMIs is made on the diagonally balanced realization when its γ is within 1 % of γ_opt, and the controller of the closed-loop Lyapunov matrix is taken whenever it reaches γ (the change of variables only when it does not): in D–K iteration the controllers of 0.66.0 could give a poor step response.',
    ],
    ja: [
      '修正：LMI による H∞ 制御器を，対角につり合わせた実現の γ が γ_opt の 1 % 以内ならその実現で作り，閉ループのリアプノフ行列による制御器が γ に届けばそれをとる（変数変換は届かないときだけ）．0.66.0 では D–K 反復の制御器のステップ応答が悪くなることがあった．',
    ],
  },
  {
    v: '0.66.0',
    d: '2026-12-30',
    en: [
      'The H∞ control by LMIs (used by D–K iteration) reaches γ_opt of the Riccati equations also for badly scaled plants, such as the mixed-sensitivity plants whose weights have poles far apart (0.025 and 6000 rad/s), where it gave a γ far too large or none: the LMIs are solved also on the balanced realization of equal Gramians and with growing bounds on tr X + tr Y (one of X, Y grows without bound as γ approaches γ_opt), and the controller is also made by the linearizing change of variables of Scherer, Gahinet and Chilali, which stays well conditioned when X or Y is large.',
      'The panel Design with LMIs also gives γ_opt of the H∞ output feedback of the mixed-sensitivity weights by the Riccati equations and by LMIs, and ‖F_l(P, K)‖∞ and the order of the LMI controller.',
      'Development: ofbCompare is in the public API of the core; ACCURACY.md compares γ_opt by LMIs with the Riccati design for the mixed-sensitivity plants of the examples.',
    ],
    ja: [
      'LMI による H∞ 制御（D–K 反復が使う）が，条件の悪い制御対象でもリカッチ方程式の γ_opt に達するようになった．たとえば重みの極が遠く離れた（0.025 と 6000 rad/s）混合感度の一般化制御対象では，これまで大きすぎる γ を返すか解けなかった．グラミアンの等しい平衡実現でも LMI を解き，tr X + tr Y の上限を大きくしていき（γ が γ_opt に近づくと X，Y の一方が限りなく大きくなる），制御器を Scherer，Gahinet，Chilali の線形化する変数変換でも作る（X や Y が大きくても条件がよい）．',
      'パネル「LMI による設計」に，混合感度の重みの H∞ 出力フィードバックの γ_opt をリカッチ方程式と LMI で求めたものと，LMI 制御器の ‖F_l(P, K)‖∞ と次数を加えた．',
      '開発：ofbCompare をコアの公開 API に加えた．ACCURACY.md で，例の系の混合感度の一般化制御対象について LMI の γ_opt をリカッチ方程式による設計と比べる．',
    ],
  },
  {
    v: '0.65.0',
    d: '2026-12-30',
    en: [
      'New: the panel Design with LMIs, for chapter 8 of the second textbook: a state feedback u = Kx designed by LMIs in X and Y = KX (K = YX⁻¹) for the H2 or H∞ norm from an input disturbance to z = [y; ρu], with an LMI region of the closed-loop poles (decay rate α and damping ζ) in the same X, on the plant or on every vertex of the box of the uncertain parameters; the poles with the region, the responses to a step of the disturbance, and a table of K, the bound of the LMIs, the actual norms and the poles.',
      'Development: lmiDesign, sfDesign, sfClosedLoop and sfPlants are in the public API of the core.',
    ],
    ja: [
      '新規：パネル「LMI による設計」（2 冊目の教科書の第 8 章のため）。状態フィードバック u = Kx を X と Y = KX（K = YX⁻¹）の LMI で設計する。入力外乱から z = [y; ρu] への H2 または H∞ ノルムを評価とし，同じ X で閉ループの極の LMI 領域（減衰率 α と減衰係数 ζ）を求め，制御対象または不確かなパラメータの箱のすべての頂点で設計する。極と領域，外乱のステップへの応答，K・LMI の上界・実際のノルム・極の表を示す。',
      '開発：lmiDesign，sfDesign，sfClosedLoop，sfPlants をコアの公開 API に加えた。',
    ],
  },
  {
    v: '0.64.0',
    d: '2026-12-30',
    en: [
      'New: the panel Analysis with LMIs, for chapter 7 of the second textbook: the H∞ norm of T, S or KS by the bounded real lemma and its H2 norm by its LMI, beside the Hamiltonian bisection and the Gramian; and the robust stability of the box of the uncertain parameters by LMIs at its vertices: quadratic stability (one Lyapunov matrix) at the box and the largest scaling k_Q of the box with it, and, on a press of the button Parameter-dependent X, the same with a Lyapunov matrix for each vertex and common slack matrices (the largest scaling k_P), beside the exact margin k_m of the real parameters, with a chart of the three scalings.',
      'The verdicts of the LMIs are checked on the matrices found (their eigenvalues), not taken from the solver; the very fast modes of a controller (faster than 1000 times the fastest pole of the plant) are replaced by their static gains for the LMIs, as the panel says.',
      'Development: lmiLoop, brlNorm, h2Lmi, boxLmi, vertexMatrices, quadStab, pdStab, provenAt, largestScaling and residualize are in the public API of the core.',
    ],
    ja: [
      '新規：パネル「LMI による解析」（2 冊目の教科書の第 7 章のため）。T，S，KS の H∞ ノルムを有界実補題で，H2 ノルムを LMI で求め，ハミルトン行列の二分法とグラミアンによる値と並べる。不確かなパラメータの箱のロバスト安定を頂点の LMI で調べる：箱での 2 次安定（1 つのリアプノフ行列）と，2 次安定となる箱の最大の倍率 k_Q。ボタン「パラメータ依存の X」で，頂点ごとのリアプノフ行列と共通のスラック行列による同じ判定（最大の倍率 k_P）。実数パラメータの厳密な余裕 k_m と並べ，3 つの倍率を図で比べる。',
      'LMI の判定は，ソルバーの状態ではなく，求めた行列（の固有値）で確かめる。制御器の非常に速いモード（制御対象の最も速い極の 1000 倍より速いもの）は，LMI のために静的ゲインで置き換え，パネルにそのことを示す。',
      '開発：lmiLoop，brlNorm，h2Lmi，boxLmi，vertexMatrices，quadStab，pdStab，provenAt，largestScaling，residualize をコアの公開 API に加えた。',
    ],
  },
  {
    v: '0.63.0',
    d: '2026-12-29',
    en: [
      'New: the panel Linear matrix inequalities (LMI), for chapter 6 of the second textbook: the feasible set of an LMI F(x) ⪰ 0 in two variables on the plane (the Schur complement [[x₁, 1], [1, x₂]] ⪰ 0, the Lyapunov inequality of a 2 × 2 matrix A with X₂₂ = 1, or F₀ + x₁F₁ + x₂F₂ ⪰ 0 of entered symmetric matrices), and the semidefinite program minimize cᵀx over it, solved by the primal–dual interior-point method with the path of its iterates, the line cᵀx = the optimal cost, the gap and the residual of each iterate, the primal and dual costs, the duality gap and the smallest eigenvalue of each block at the solution.',
      'Development: the semidefinite programs keep the path of their iterates on request (opts.path); lmiProblem, lmiPlane and lmiSolve are in the public API of the core.',
    ],
    ja: [
      '新規：パネル「線形行列不等式（LMI）」（2 冊目の教科書の第 6 章のため）。2 変数の LMI F(x) ⪰ 0 の実行可能領域を平面に描き（シュール補元 [[x₁, 1], [1, x₂]] ⪰ 0，X₂₂ = 1 とした 2 × 2 の行列 A のリアプノフ不等式，入力した対称行列の F₀ + x₁F₁ + x₂F₂ ⪰ 0），その上で cᵀx を最小にする半正定値計画を主双対内点法で解く。反復点の道筋，直線 cᵀx = 最適値，各反復のギャップと残差，主問題と双対問題の値，双対ギャップ，解での各ブロックの最小固有値を示す。',
      '開発：半正定値計画が求めに応じて反復点の道筋を残す（opts.path）。lmiProblem，lmiPlane，lmiSolve をコアの公開 API に加えた。',
    ],
  },
  {
    v: '0.62.1',
    d: '2026-12-29',
    en: [
      'Fix: the Japanese notes of the uncertain parameters and the manual name the mass-spring-damper as the menu Model does.',
    ],
    ja: [
      '修正：不確かなパラメータの注記とマニュアルの日本語で，ばね・質量・ダンパ系をメニュー「モデル」と同じ名前で書く。',
    ],
  },
  {
    v: '0.62.0',
    d: '2026-12-29',
    en: [
      'New: in the card Uncertain parameters, the dynamics left out of the model at the input, G(I + W_I Δ_I) with the weight W_I of the card Uncertainty of the plant, as a full complex block of Δ after the real parameters: the panels Structure of the uncertainty, Structured singular value μ and D–K iteration take it in; the margin k_m, the parameter plane and the vertices of the box are those of the real parameters with Δ_I = 0.',
    ],
    ja: [
      '新規：カード「不確かなパラメータ」で，入力側のモデル化されていない動特性 G(I + W_I Δ_I)（重み W_I はカード「制御対象の不確かさ」のもの）を，実数パラメータのあとに Δ の複素の全ブロックとして加えられる。パネル「不確かさの構造」「構造化特異値 μ」「D–K 反復」がこれを含める。余裕 k_m，パラメータ平面，箱の頂点は Δ_I = 0 とした実数パラメータのもの。',
    ],
  },
  {
    v: '0.61.1',
    d: '2026-12-29',
    en: [
      'Fix: D–K iteration holds each scaling d_i(ω) within a factor of 30 of its geometric mean before fitting it. A scaling that ran over many decades (as that of the mass of the mass-spring-damper) made the scaled plant too badly conditioned for the next K step, and the iteration stopped after its first step; now the peak of μ falls on every example (the mass-spring-damper from 3.2 to 0.96 in three iterations).',
    ],
    ja: [
      '修正：D–K 反復は，各スケーリング d_i(ω) を当てはめる前に幾何平均の 30 倍以内に抑える。何桁にもわたるスケーリング（ばね・マス・ダンパ系の質量など）では，スケーリングした制御対象の条件が悪くなりすぎて次の K の段階が解けず，最初の反復で止まっていた。これでどの例でも μ の山が下がる（ばね・マス・ダンパ系は 3 回で 3.2 から 0.96）。',
    ],
  },
  {
    v: '0.61.0',
    d: '2026-12-29',
    en: [
      'New: robust performance in the panel Structured singular value μ (main loop theorem): with its box ticked, a full block of performance from [W_S e; W_u u] (the weights of the card Controller) to the reference is added to Δ; the panel draws μ of robust performance and gives its peak, its verdict and the nominal performance.',
      'New: the panel D–K iteration: μ synthesis for robust performance with the uncertain parameters, one iteration at a time or to the end, with the order of the fits of D and the most iterations; the upper bound of μ of each iteration, the scalings of the last D step with their fits, the record of the iterations, and the step responses of the best controller at the vertices of the box.',
      'Fix: H∞ control by LMIs takes the controller of the X, Y of the largest margin when the least trace stops short and gives a worse controller; D–K iteration tries γ further from γ_opt when the controller of the LMIs does not stabilize the loop (before, the iteration often stopped after its first step).',
      'Development: the iterations of D–K one at a time (dkSteps), the generalized plant and μ of robust performance (rpPlant, rpAnalysis) in the core, and the manual (6.5, 7.10).',
    ],
    ja: [
      '新規：パネル「構造化特異値 μ」のロバスト性能（主ループ定理）。チェックを入れると，[W_S e; W_u u]（カード「制御器」の重み）から目標値への性能の全ブロックを Δ に加え，ロバスト性能の μ を描き，その山，判定，公称性能を示す。',
      '新規：パネル「D–K 反復」。不確かなパラメータでのロバスト性能のための μ 設計を，1 回ずつ，または最後まで実行する（D の当てはめの次数，反復の最大回数）。各反復の μ の上界，最後の D の段階のスケーリングとその当てはめ，反復の記録，最良の制御器での箱の頂点のステップ応答を示す。',
      '修正：LMI による H∞ 制御で，最小のトレースの計算が途中で止まって制御器が悪くなるときは，最小の余裕を最大にした X，Y の制御器を使う。D–K 反復は，LMI の制御器でループが安定にならないとき γ_opt から離れた γ で解き直す（以前は最初の反復で止まることが多かった）。',
      '開発：D–K の反復を 1 回ずつ進める関数（dkSteps），ロバスト性能の一般化制御対象と μ（rpPlant，rpAnalysis）をコアに入れ，マニュアル（6.5，7.10）を書いた。',
    ],
  },
  {
    v: '0.60.1',
    d: '2026-12-29',
    en: [
      'The default ranges of the uncertain parameters are milder: J_L and k ±5 % and c ±20 % for the two-inertia systems (before ±30 %, ±30 % and ±50 %), m ±15 % and k ±20 % for the mass-spring-damper (before ±20 % and ±30 %). With its default controller every example is now robustly stable; the two-inertia system (motor speed) with H∞ mixed sensitivity by a small margin (k_m ≈ 1.1).',
    ],
    ja: [
      '不確かなパラメータの範囲の既定値を緩めた：2 慣性系は J_L と k を ±5 %，c を ±20 %（以前は ±30 %，±30 %，±50 %），ばね・マス・ダンパ系は m を ±15 %，k を ±20 %（以前は ±20 %，±30 %）。既定の制御器でどの例もロバスト安定になる。2 慣性系（モータ速度）と H∞ 混合感度では余裕はわずか（k_m ≈ 1.1）。',
    ],
  },
  {
    v: '0.60.0',
    d: '2026-12-29',
    en: [
      'New: the card Uncertain parameters: the range of each parameter of the two-inertia systems, the mass-spring-damper and the first-order lag as a percentage of its value, each model written as its physics so that each parameter is one real scalar block of Δ.',
      'New: the panel Structure of the uncertainty: the blocks of Δ and their ranges, the size of the loop M–Δ, and the check of the LFT against the model at the vertices of the box.',
      'New: the panel Parameter plane: the stability of the loop on the plane of two parameters, with the box of the ranges, the largest box in which every loop is stable (the margin k_m) and the box the small-gain theorem guarantees.',
      'New: the panel Structured singular value μ: the upper and lower bounds of μ over frequency with σ̄(M), robust stability with μ and by the small-gain theorem, the margin k_m with the worst combination of the parameters, and the step responses at the vertices of the box. μ is computed after the page is drawn, only while the panel is shown.',
      'Development: the computing functions of these panels in the core (uplant, ustructure, muAnalysis, paramPlane, boxBounds, lftCheck, vertexSteps), the test structured, and the manual (4.9, 6.5).',
    ],
    ja: [
      '新規：カード「不確かなパラメータ」。2 慣性系，ばね・マス・ダンパ系，1 次遅れの各パラメータの範囲を値の百分率で与える。各モデルを物理の式で書き，パラメータごとに Δ の実数スカラーのブロックが 1 つになる。',
      '新規：パネル「不確かさの構造」。Δ のブロックとその範囲，M–Δ ループの大きさ，箱の頂点での LFT とモデルの比較。',
      '新規：パネル「パラメータ平面」。2 つのパラメータの平面でのループの安定と，範囲の箱，すべてのループが安定な最大の箱（余裕 k_m），スモールゲイン定理が保証する箱。',
      '新規：パネル「構造化特異値 μ」。周波数ごとの μ の上界と下界と σ̄(M)，μ とスモールゲイン定理によるロバスト安定の判定，最悪のパラメータの組合せを添えた余裕 k_m，箱の頂点でのステップ応答。μ はページを描いたあと，パネルを表示しているときだけ計算する。',
      '開発：これらのパネルの計算の関数をコアに入れた（uplant，ustructure，muAnalysis，paramPlane，boxBounds，lftCheck，vertexSteps）。テスト structured とマニュアル（4.9，6.5）を加えた。',
    ],
  },
  {
    v: '0.59.0',
    d: '2026-12-29',
    en: [
      'Development: the computing layer of the second textbook, part 2 (not yet on the screen): μ synthesis by D–K iteration (049-dk.ts). The K step by the Riccati equations when they apply, otherwise by LMIs; the D step by the scalings of the upper bound of μ, each fitted by a stable minimum-phase D(s) (047-dfit.ts); the record of each iteration and the best one.',
      'Development: H∞ control by LMIs (Gahinet and Apkarian), which needs neither D₁₁ = 0 nor the rank conditions (048-hinflmi.ts).',
      'Development: semidefinite programs start as SDPT3 does, may start from a feasible point, and take variables on which no block depends; μ takes D = diag(d_i I) when asked.',
      'Development: their accuracy in ACCURACY.md, and the test dk.',
    ],
    ja: [
      '開発：2 冊目の教科書のための計算の層，その 2（画面にはまだ出さない）：D–K 反復による μ 設計（049-dk.ts）。K の段階はリカッチ方程式が使えるときはそれで，それ以外は LMI で。D の段階は μ の上界のスケーリングを，安定で最小位相の D(s) に当てはめる（047-dfit.ts）。各反復の記録と最良の反復を返す。',
      '開発：LMI による H∞ 制御（Gahinet と Apkarian）。D₁₁ = 0 もランクの条件も要らない（048-hinflmi.ts）。',
      '開発：半正定値計画は SDPT3 と同じ初期点から始め，実行可能な点からも始められ，どのブロックにも関わらない変数も扱う。μ は求めに応じて D = diag(d_i I) とする。',
      '開発：その精度を ACCURACY.md に書き，テスト dk を加えた。',
    ],
  },
  {
    v: '0.58.0',
    d: '2026-12-29',
    en: [
      'Development: the computing layer of the second textbook, part 1 (not yet on the screen). Uncertain matrices and systems as LFTs: real and complex parameters and full blocks, their sums, products, inverses and concatenations, the structure of Δ with the channels of each parameter reduced, and the interconnection with the uncertainty pulled out (043-ulft.ts).',
      'Development: semidefinite programs (LMIs), by a primal–dual interior-point method (044-sdp.ts).',
      'Development: the structured singular value μ between its bounds (D and G scalings; power iteration and a search for the worst Δ), over frequencies and at ω = ∞ (045-mu.ts), and the stability margin of real parameters in the time domain, with the worst parameters and the crossing frequency (046-param-margin.ts).',
      'Development: their accuracy in ACCURACY.md, and the tests sdp, mu and ulft.',
    ],
    ja: [
      '開発：2 冊目の教科書のための計算の層，その 1（画面にはまだ出さない）。不確かな行列と系の LFT：実数・複素数のパラメータとフルブロック，その和・積・逆・連結，各パラメータのチャンネルを減らした Δ の構造，不確かさを取り出した結合系（043-ulft.ts）。',
      '開発：半正定値計画（LMI）を主双対内点法で解く（044-sdp.ts）。',
      '開発：構造化特異値 μ を上界と下界で求める（D・G スケーリング，べき乗法と最悪の Δ の探索）。周波数ごとと ω = ∞ で（045-mu.ts）。実数パラメータの安定余裕を時間領域で求め，最悪のパラメータと虚軸を横切る周波数を返す（046-param-margin.ts）。',
      '開発：その精度を ACCURACY.md に書き，テスト sdp，mu，ulft を加えた。',
    ],
  },
  {
    v: '0.57.0',
    d: '2026-12-28',
    en: [
      'Eight more languages, as SigmaOmega and LambdaPhi: Chinese (Simplified), Korean, Thai, French, German, Spanish, Portuguese and Russian. Every string of the page is translated, and the page starts in the language of the browser.',
      'The user manual in each of the ten languages, with the names of its page and screenshots of the page in it.',
      'Chinese, Korean and Thai are shown in their Noto fonts.',
    ],
    ja: [
      'SigmaOmega・LambdaPhi と同じく 8 つの言語を加えた：中国語（簡体字），韓国語，タイ語，フランス語，ドイツ語，スペイン語，ポルトガル語，ロシア語。ページのすべての文字列を訳し，最初はブラウザの言語で開く。',
      '利用者マニュアルを 10 の言語それぞれで書いた（その言語のページの名前とスクリーンショット）。',
      '中国語・韓国語・タイ語はそれぞれの Noto フォントで表示する。',
    ],
  },
  {
    v: '0.56.5',
    d: '2026-12-27',
    en: [
      'The formulas typeset by MathJax are shown at 0.9 times their size before version 0.56.4 (--tex-scale 0.9 instead of 0.8).',
    ],
    ja: [
      'MathJax で組んだ式を，版 0.56.4 より前の 0.9 倍の大きさで表示するようにした（--tex-scale を 0.8 から 0.9 に）。',
    ],
  },
  {
    v: '0.56.4',
    d: '2026-12-27',
    en: ['The formulas typeset by MathJax are shown at 0.8 times their former size (the CSS variable --tex-scale).'],
    ja: ['MathJax で組んだ式を，これまでの 0.8 倍の大きさで表示するようにした（CSS の変数 --tex-scale）。'],
  },
  {
    v: '0.56.3',
    d: '2026-12-27',
    en: [
      'The panel Transfer functions of the weights shows its formulas as displayed formulas under their sentences: ‖[W_S S; W_u KS; W_T T]‖∞ < γ after "W_S, W_T and W_u design the H∞ controller of mixed sensitivity", and ‖W_I T‖∞ < 1 after "robust stability".',
    ],
    ja: [
      'パネル「重み関数の伝達関数」で，式を説明文の下に別行立てで示すようにした：「W_S，W_T，W_u で混合感度の H∞ 制御器を設計する」の後に ‖[W_S S; W_u KS; W_T T]‖∞ < γ，「ロバスト安定」の後に ‖W_I T‖∞ < 1。',
    ],
  },
  {
    v: '0.56.2',
    d: '2026-12-27',
    en: [
      'Fix: the poles and zeros beside a long transfer function typeset by MathJax are no longer squeezed into a narrow column.',
    ],
    ja: [
      '修正：MathJax で組んだ長い伝達関数の横の極と零点が，狭い列に押し込まれないようにし，根の 1 つずつを 1 行に収めた。',
    ],
  },
  {
    v: '0.56.1',
    d: '2026-12-27',
    en: [
      'The tab γ (H∞ design) of the card Controller shows the norm that γ bounds as a displayed formula under its sentence: ‖[W_S S; W_u KS; W_T T]‖∞ < γ for mixed sensitivity, and ‖[I; K∞](I + G_s K∞)⁻¹[I G_s]‖∞ < γ with G_s = G W₁ for H∞ loop shaping.',
    ],
    ja: [
      '「制御器」の区画のタブ γ（H∞ 設計）で，γ が抑えるノルムを説明文の下に別行立ての式で示すようにした：混合感度では ‖[W_S S; W_u KS; W_T T]‖∞ < γ，H∞ ループ整形では ‖[I; K∞](I + G_s K∞)⁻¹[I G_s]‖∞ < γ（G_s = G W₁）。',
    ],
  },
  {
    v: '0.56.0',
    d: '2026-12-27',
    en: [
      'The formulas are typeset by MathJax, as in LambdaPhi: the state equations of the panels of the state-space models, the transfer functions (each entry as a fraction, with its name), and the formulas of the card Controller (K(s), W₁(s), W_S(s), W_T(s), W_u, F(s)); the formula of the compensator of loop shaping on three lines. Without the network (MathJax is loaded from jsDelivr) they stay as text.',
    ],
    ja: [
      'LambdaPhi と同じく，数式を MathJax で組むようにした：状態空間表現のパネルの状態方程式，伝達関数（各要素を名前とともに分数で），「制御器」の区画の式（K(s)，W₁(s)，W_S(s)，W_T(s)，W_u，F(s)。ループ整形の補償器の式は 3 行に）。ネットワークがないとき（MathJax は jsDelivr から読み込む）は文字のまま表示する。',
    ],
  },
  {
    v: '0.55.0',
    d: '2026-12-27',
    en: [
      'The page has a home-screen icon (made from the icon by npm run icon), and can be installed as an app from the GitHub Pages site (its web app manifest and icons).',
      'Development: as LambdaPhi, the release workflow (.github/workflows/release.yml: a pushed version tag publishes a GitHub release with index.html, the core and the site, and deploys the site to GitHub Pages when Pages is set to deploy from GitHub Actions), the site written by npm run pages, NOTICE, and CONTRIBUTING.md (with a Japanese version).',
    ],
    ja: [
      'ホーム画面のアイコンを付けた（npm run icon でアイコンから作る）。GitHub Pages のサイトからアプリとしてインストールできる（Web アプリのマニフェストとアイコン）。',
      '開発：LambdaPhi と同じく，リリースのワークフロー（.github/workflows/release.yml：版のタグを push すると index.html・コア・サイトを付けた GitHub のリリースを作り，Pages の公開元が GitHub Actions なら GitHub Pages にサイトを置く），npm run pages が書くサイト，NOTICE，CONTRIBUTING.md（日本語版も）を用意した。',
    ],
  },
  {
    v: '0.54.0',
    d: '2026-12-27',
    en: [
      'The frames of the card Controller are chosen by tabs under Kind (K(s), W₁(s) or C(s), γ, W_S(s), W_T(s), W_u, F(s); the arrow keys, Home and End move between them): one frame is shown at a time, so the card is short. A new kind of controller shows its first tab (the controller itself); otherwise the tab chosen stays.',
    ],
    ja: [
      '「制御器」の区画の枠を，「種類」の下のタブ（K(s)，W₁(s) または C(s)，γ，W_S(s)，W_T(s)，W_u，F(s)。矢印キー・Home・End でも移れる）で選ぶようにした。枠は 1 つずつ表示するので，区画が短くなる。制御器の種類を変えると最初のタブ（制御器そのもの）を表示し，そのほかは選んだタブのままにする。',
    ],
  },
  {
    v: '0.53.0',
    d: '2026-12-27',
    en: [
      'The card Controller puts each transfer function in its own frame, with its formula just before its parameters: the PID controller K(s) (with the decoupler, the PID C(s) of each loop and K(s) = G(0)⁻¹ C(s)), the compensator K(s) or the shaping weight W₁(s), the weights W_S(s), W_T(s) and W_u, and the prefilter F(s); γ / γ_opt or γ / γ_min is in a frame H∞ design with the norm it bounds (after the weights for mixed sensitivity, after W₁ for H∞ loop shaping).',
    ],
    ja: [
      '「制御器」の区画で，伝達関数ごとに枠で囲み，そのパラメータの直前に式を示すようにした：PID 制御器 K(s)（非干渉化では各ループの PID C(s) と K(s) = G(0)⁻¹ C(s)），補償器 K(s) または整形の重み W₁(s)，重み W_S(s)，W_T(s)，W_u，前置補償器 F(s)。γ / γ_opt または γ / γ_min は，それが抑えるノルムとともに枠「H∞ 設計」に入れた（混合感度では重みの後，H∞ ループ整形では W₁ の後）。',
    ],
  },
  {
    v: '0.52.0',
    d: '2026-12-27',
    en: [
      "Bode's sensitivity integral (panel Robust performance and limits) is computed by adaptive Simpson's rule in ln ω instead of trapezoids on 20 001 frequencies, with ln|S| taken from L where |S| is close to 1, over a wider range of frequencies and with the parts outside it added from the way ln|S| behaves there: it now agrees with the formula π Σ Re p − (π/2) lim sL(s) to 10⁻⁷ or better (before: to 10⁻² for some loops), and a change of the settings of a loop of one input and one output is computed 15–40 % faster.",
    ],
    ja: [
      'ボードの感度積分（パネル「ロバスト性能と性能の限界」）を，20 001 個の周波数での台形公式ではなく，ln ω についての適応シンプソン則で計算するようにした。|S| が 1 に近いところでは ln|S| を L から求め，周波数の範囲を広げ，範囲の外は ln|S| のふるまいから足す。式 π Σ Re p − (π/2) lim sL(s) と 10⁻⁷ 以下の誤差で一致するようになり（これまでは系によって 10⁻² 程度），1 入力 1 出力のループでは設定を変えたときの計算が 15〜40 % 速くなった。',
    ],
  },
  {
    v: '0.51.0',
    d: '2026-12-27',
    en: [
      'Faster: a change of the settings is computed 3 to 9 times faster (0.05–0.15 s on an ordinary laptop instead of 0.3–1.1 s), with the same results: the frequency responses are solved in complex arithmetic on flat arrays with their work arrays reused, and the largest singular value of a system of one input and one output is its absolute value.',
      "Fix: the page no longer hides the browser's own performance (the timing API) under the function of robust performance, now robustPerformance.",
      'Development: the documents ACCURACY.md and PERFORMANCE.md (with Japanese versions) explain what is evaluated, how and the results: the accuracy now also against python-control for the stability margins, the step response, discretization and balanced truncation, and against analytic solutions (npm run accuracy, tests/accuracy.test.ts); the time of starting, of a change and of a change of the language in a real browser at two speeds (npm run performance, tests/timing.test.ts). The build fails when an exported name would hide a name of the page.',
    ],
    ja: [
      '高速化：設定を変えたときの計算を 3〜9 倍速くした（普通のノート PC で 0.3〜1.1 s かかっていたのが 0.05〜0.15 s。結果は同じ）。周波数応答を複素数のまま平らな配列で解き作業用の配列を使い回すようにし，1 入力 1 出力の系の最大特異値を絶対値で求めるようにした。',
      '修正：ロバスト性能を計算する関数の名前がブラウザの performance（時間を測る API）を隠していたので，robustPerformance に改めた。',
      '開発：数値精度と時間効率の評価の内容と結果を説明する文書 ACCURACY.md と PERFORMANCE.md（日本語版も）を作った。精度は，安定余裕・ステップ応答・離散化・平衡化打ち切りも python-control と比べ，解析解とも比べる（npm run accuracy，tests/accuracy.test.ts）。時間は，起動・変更・言語の切り替えを実際のブラウザで 2 つの処理速度で測る（npm run performance，tests/timing.test.ts）。ページの名前を隠す名前を書き出すとビルドが失敗するようにした。',
    ],
  },
  {
    v: '0.50.0',
    d: '2026-12-27',
    en: [
      'The card Plant shows the units of the parameters of a physical model after their values (kg·m², N·m/rad and N·m·s/rad for the two-inertia systems; kg, N·s/m and N/m for the mass-spring-damper; s for the distillation column; cm², cm³/(V·s) and V for the four-tank system).',
    ],
    ja: [
      '「制御対象」の区画で，物理モデルのパラメータの単位を値の後ろに表示するようにした（2 慣性系は kg·m²，N·m/rad，N·m·s/rad，ばね・質量・ダンパ系は kg，N·s/m，N/m，蒸留塔は s，4 タンク系は cm²，cm³/(V·s)，V）。',
    ],
  },
  {
    v: '0.49.0',
    d: '2026-12-27',
    en: [
      'The reference can be None (zero-input response): r = 0, so that the time responses show the response of the loop from the initial state of the plant alone (with the disturbance and the noise, if any); the panel Time response of the output then draws no r. The verdicts of the design specifications stay those of the step from rest.',
    ],
    ja: [
      '目標値の種類に「なし（零入力応答）」を加えた。r = 0 で，時間応答は制御対象の初期状態からの閉ループの応答だけになる（外乱やノイズがあればそれも加わる）。出力の時間応答のパネルには r を描かない。設計仕様の判定は静止状態からのステップ応答のまま。',
    ],
  },
  {
    v: '0.48.0',
    d: '2026-12-27',
    en: [
      'The initial state can be set for every plant: for one that is not a physical model (the first-order lag, the lag with an unstable zero, the unstable first-order system, and the plants entered as matrices or transfer functions), the card Plant has an input for each state of its state-space model (the states of the matrices entered, or of the realization of the transfer function shown in the panel State-space model of the plant).',
    ],
    ja: [
      'すべての制御対象で初期状態を設定できるようにした。物理モデルでない制御対象（1 次遅れ系，不安定零点をもつ遅れ系，不安定な 1 次系，行列や伝達関数で入力した制御対象）では，「制御対象」の区画に状態空間表現の状態ごとの欄を出す（入力した行列の状態，または伝達関数の状態空間表現の状態。パネル「制御対象の状態空間表現」に表示される）。',
    ],
  },
  {
    v: '0.47.0',
    d: '2026-12-27',
    en: [
      'As LambdaPhi, the card Plant of a physical model (the two-inertia systems, the mass-spring-damper, the distillation column and the four-tank system) lists its states (symbol, meaning, unit) and has an input for each of its initial state x(0): the time responses add the free response of the loop from x(0) (the controller starting at 0), also with saturation and for the varied parameter; the verdicts of the design specifications stay those of the step from rest. The initial states are kept in files and links.',
      'The mass-spring-damper is a state-space model with the position and the velocity of the mass as its states (the same transfer function).',
    ],
    ja: [
      'LambdaPhi と同様に，物理モデル（2 慣性系，ばね・質量・ダンパ系，蒸留塔，4 タンク系）の「制御対象」の区画に，状態の説明（記号，意味，単位）と，状態ごとの初期状態 x(0) の欄を加えた。時間応答には，x(0) からの閉ループの自由応答（制御器は 0 から）が加わる（飽和やパラメータの変化のときも）。設計仕様の判定は静止状態からのステップ応答のまま。初期状態はファイルとリンクに残る。',
      'ばね・質量・ダンパ系を，質量の位置と速度を状態とする状態空間表現にした（伝達関数は同じ）。',
    ],
  },
  {
    v: '0.46.0',
    d: '2026-12-27',
    en: [
      'The card Plant shows a sketch of the example plant under the choice of the model: the two-inertia system (motor, shaft, load; the speed measured at the motor or at the load), the first-order lag, the mass-spring-damper, the lag with an unstable zero, the unstable first-order system with its actuator, the distillation column and the four-tank system, with the symbols of their parameters, the input u and the output y; the small step responses show the lag, the inverse response of an unstable zero and the growth of an unstable pole.',
    ],
    ja: [
      '設定の「制御対象」の区画に，例の制御対象の概略図を加えた（モデルの選択の下）。2 慣性系（モーター，軸，負荷。モーター側または負荷側の速度を測る），1 次遅れ系，ばね・質量・ダンパ系，不安定零点をもつ遅れ系，アクチュエーターをもつ不安定な 1 次系，蒸留塔，4 タンク系を，パラメータの記号，入力 u と出力 y とともに描く。小さなステップ応答で，遅れ，不安定零点の逆応答，不安定極による発散を示す。',
    ],
  },
  {
    v: '0.45.0',
    d: '2026-12-27',
    en: [
      'An exercise opens only the panels it needs and closes the others: a self-check exercise shows its own panel alone, and Try it in the simulator adds only the panels where its answer is read; a design task shows the panel Design task with the time responses of the output and the input, the verdicts of the design specifications and robust stability.',
    ],
    ja: [
      '演習を始めると，必要なパネルだけを開き，ほかのパネルは閉じるようにした。自己採点の演習は演習のパネルだけを表示し，「シミュレーターで確かめる」は答えを読み取るパネルだけを加える。設計課題は「設計課題」のパネルと，出力・入力の時間応答，設計仕様の判定，ロバスト安定のパネルを表示する。',
    ],
  },
  {
    v: '0.44.1',
    d: '2026-12-27',
    en: [
      'Development: the self-check exercises are part of the public API of the core (QUIZ_NAMES, quizProblem, quizAnswers, quizOk), for the problems and the questions of the Web edition of the textbook.',
    ],
    ja: [
      '開発：自己採点の演習を計算の層の公開 API に入れた（QUIZ_NAMES，quizProblem，quizAnswers，quizOk）。教科書の章末問題と Web 版の問いで使う。',
    ],
  },
  {
    v: '0.44.0',
    d: '2026-12-26',
    en: [
      'Two more kinds of design task: robust stabilization of an unstable first-order system (its gain in a range, an actuator lag) and robust position control of a mass-spring-damper (its mass and its damping in ranges; its reference design is a PID controller). In the menu Exercises the four kinds are in the order of the chapters.',
    ],
    ja: [
      '設計課題に 2 種類を加えた：不安定な 1 次系のロバスト安定化（ゲインの範囲，アクチュエーターの遅れ）と，ばね・質量・ダンパ系のロバストな位置制御（質量と減衰の範囲。参考の設計は PID 制御器）。メニュー「演習」では 4 種類を章の順に並べた。',
    ],
  },
  {
    v: '0.43.0',
    d: '2026-12-26',
    en: [
      "Self-check exercises, as LambdaPhi: fifteen kinds of small problems solved by hand (sensitivity of a first-order loop, gain crossover and phase margin, H∞ and H2 norms, resonance peak, singular values, relative error of a dead time, nominal gain of an uncertain gain, small-gain theorem, Kharitonov's theorem, Bode's sensitivity integral, limit of an unstable zero, relative gain array, weight of the sensitivity, Hankel singular value, Tustin's method). The panel Self-check exercise gives a problem for each number, checks the entries, shows the answer and the steps one at a time, and puts the problem in the simulator with the panel where its answer can be read.",
      'The menu Exercises groups the self-check exercises and the design tasks by topic in the order of the chapters of the textbook, the topics numbered and side by side.',
      'Fix: a PID or loop-shaping controller on a plant with a pole at s = 0 (an integrator) no longer stops the computation.',
      'Development: the kinds are entries of QUIZ_NAMES (052) and of the tables of 074-quiz-loops.ts and 075-quiz-design.ts, under a topic of EXER_TOPICS (059); tests/quiz.test.ts checks that every answer agrees with what the simulator computes for the problem.',
    ],
    ja: [
      '自己採点の演習を LambdaPhi と同じ形で入れた。手で解く小さな問題 15 種類（1 次のループの感度，ゲイン交差周波数と位相余裕，H∞・H2 ノルム，共振ピーク，特異値，むだ時間の相対誤差，不確かなゲインの公称値，スモールゲイン定理，ハリトノフの定理，ボードの感度積分，不安定零点による限界，相対ゲイン配列，感度関数の重み，ハンケル特異値，タスティン変換）。パネル「自己採点の演習」は番号ごとに問題を出し，答え合わせをし，答えと解き方を 1 段ずつ示し，問題をシミュレーターに設定して答えを読み取れるパネルを表示する。',
      'メニュー「演習」で，自己採点の演習と設計課題を教科書の章の順に話題ごとにまとめ，番号を付けて横に並べた。',
      '修正：s = 0 に極をもつ（積分器を含む）制御対象に PID やループ整形の制御器を使うと計算が止まっていた。',
      '開発：種類は QUIZ_NAMES（052）と 074-quiz-loops.ts・075-quiz-design.ts の表の 1 項目で，EXER_TOPICS（059）の話題に入れる。tests/quiz.test.ts で，すべての答えがシミュレーターの計算と一致することを確かめる。',
    ],
  },
  {
    v: '0.42.0',
    d: '2026-12-26',
    en: [
      "The user manual (Help) is rewritten in LambdaPhi's form: numbered chapters with a table of contents — introduction, quick start, the screen, setting up the system, reading the panels, analysing robustness, designing robust control, writing the inputs, design tasks, saving and exporting, and the chapters of the textbook — describing every plant, panel, section of the settings, controller, design task and export; on GitHub with eight screenshots in each language.",
      'Fix: the item Reopen the separate windows of View settings is translated (it was shown in English on the Japanese page); the test of the translations now reads every text of the page.',
      'Development: npm run manual fills the version, the links to the languages and the contents of the manual, and -- --shots retakes its screenshots; tests/manual.test.ts checks the manual (its blocks, the same sections and screenshots in both languages, its links, and that it names every part of the page); the scripts of the manual shared with LambdaPhi are listed in scripts/shared.ts.',
    ],
    ja: [
      '利用者マニュアル（使い方）を LambdaPhi と同じ形に書き直した。目次と番号付きの章（はじめに、クイックスタート、画面の構成、系の設定、パネルの読み方、ロバスト性の解析、ロバスト制御の設計、入力の書き方、設計課題、保存と書き出し、教科書の章との対応）で、すべての制御対象・パネル・設定の区画・制御器・設計課題・書き出しを説明する。GitHub では各言語 8 枚のスクリーンショットが入る。',
      '修正：「表示の設定」の項目「別ウィンドウを開き直す」を訳した（日本語のページで英語のまま表示されていた）。翻訳のテストがページのすべての文字列を読むようにした。',
      '開発：npm run manual でマニュアルの版番号・言語へのリンク・目次を書き、-- --shots でスクリーンショットを撮り直す。tests/manual.test.ts でマニュアルを確かめる（ブロック、両言語で同じ節とスクリーンショット、リンク、ページのすべての部分を書いているか）。LambdaPhi と共有するマニュアルのスクリプトを scripts/shared.ts に挙げた。',
    ],
  },
  {
    v: '0.41.4',
    d: '2026-12-26',
    en: [
      "Development: the core is built by LambdaPhi's script (scripts/build-core.ts, the same file): four files with their types (gammadelta-core.js, .mjs, .d.mts, .d.ts), the texts in English, and a public API (CORE_API of scripts/core-api.ts: the names the textbook uses), checked by tests/core-api.test.ts (the same file as LambdaPhi's); what is GammaDelta's own is in scripts/app.ts.",
      'Development: the files shared with LambdaPhi are listed in scripts/shared.ts (the matrices, the parser, the menus, the separate windows, the bar of a phone, the build of the core and its test); npm run shared lists those that differ from LambdaPhi cloned next to this repository, and a test fails while they differ; REUSE.md tells how to reuse the core and the shared files.',
    ],
    ja: [
      '開発：コアを LambdaPhi のスクリプト（scripts/build-core.ts，同じファイル）で作るようにした。型を含む 4 つのファイル（gammadelta-core.js，.mjs，.d.mts，.d.ts）で，テキストは英語。公開 API（scripts/core-api.ts の CORE_API：教科書が使う名前）を定め，tests/core-api.test.ts（LambdaPhi と同じファイル）で確かめる。GammaDelta に固有のことは scripts/app.ts に書く。',
      '開発：LambdaPhi と共有するファイル（行列，構文解析，メニュー，別ウィンドウ，スマートフォンのバー，コアの作り方とそのテスト）を scripts/shared.ts に挙げた。npm run shared で，隣に clone した LambdaPhi と違うものを示し，違うあいだはテストが失敗する。REUSE.md に，コアと共有ファイルの再利用のしかたを書いた。',
    ],
  },
  {
    v: '0.41.3',
    d: '2026-12-26',
    en: [
      "Development: 088-robust.ts keeps robust stability and the plants of the set (from 13 exports to 7): the test of an interval polynomial is with Kharitonov's polynomials (039-kharitonov.ts), the weight W_I and the Padé approximation of a dead time with the models of uncertainty (087-uncertainty.ts), the gain of a system with the norms (035-norms.ts).",
      'Development: the toolkit the views share (colours, numbers, ranges of dB, an empty plot) is a file of its own (412-view-kit.ts), so that the files of the views depend on it and not on the panels of 430-views.ts; the results are the same as before.',
    ],
    ja: [
      '開発：088-robust.ts はロバスト安定と制御対象の集合だけにした（公開する名前を 13 から 7 に）。区間多項式の判定はハリトノフ多項式のファイル（039-kharitonov.ts）へ，重み W_I とむだ時間のパデ近似は不確かさのモデル（087-uncertainty.ts）へ，系のゲインはノルム（035-norms.ts）へ移した。',
      '開発：ビューが共通に使う道具（色，数の書き方，dB の範囲，空の図）を 1 つのファイル（412-view-kit.ts）にし，ビューのファイルがパネルの描画（430-views.ts）に依存しないようにした。結果は前と同じ。',
    ],
  },
  {
    v: '0.41.2',
    d: '2026-12-26',
    en: [
      'Development: the headings of the panels and of the sections of the settings are written from their tables (PANELS, CARD_NAMES), so that a name is written in one place; the names of the sections are with their keys in one table (CARD_NAMES of 059-kinds.ts, in the order of the menu); tests check that every section of the settings has its card in the page; the README tells how to add a plant, a controller, a panel, a section of the settings, a signal, a design task and a language.',
    ],
    ja: [
      '開発：パネルと設定の区画の見出しを，それぞれの表（PANELS，CARD_NAMES）から書くようにし，名前を 1 か所に書けば済むようにした。区画の名前はキーと同じ表（059-kinds.ts の CARD_NAMES。メニューの順）にした。設定の区画ごとにページのカードがあることをテストで確かめる。README に，制御対象・制御器・パネル・設定の区画・信号・設計課題・言語の足し方を書いた。',
    ],
  },
  {
    v: '0.41.1',
    d: '2026-12-26',
    en: [
      'Development: the tables of names and values of the panels are made in one place (402-tables.ts: keyValueTable, table, yesNo) instead of eight copies; the sizing of a canvas (fitCanvas), the range of dB (dbRangeTo), the gain of a system (gainAt) and the pseudo-random numbers (uniformOf) are written once each; a design kept for comparison is the list of the settings it keeps (DESIGN_KEYS) instead of a second copy of their types.',
      'Development: a test finds six lines of code repeated in the sources (but the parser of entered plants, which follows the parser shared with LambdaPhi); the results are the same as before.',
    ],
    ja: [
      '開発：パネルの名前と値の表を 1 か所（402-tables.ts：keyValueTable，table，yesNo）で作るようにした（8 か所の写しをやめた）。canvas の大きさの設定（fitCanvas），dB の範囲（dbRangeTo），系のゲイン（gainAt），擬似乱数（uniformOf）もそれぞれ 1 か所にした。比較のために残す設計は，残す設定の一覧（DESIGN_KEYS）から作り，型を二重に書かないようにした。',
      '開発：ソースの中で 6 行のコードが繰り返されていないかを確かめるテストを足した（LambdaPhi と共通の構文解析にならう，入力した制御対象の構文解析は除く）。結果は前と同じ。',
    ],
  },
  {
    v: '0.41.0',
    d: '2026-12-26',
    en: [
      "The menu Analysis and design: after H∞ loop shaping come Verdicts of the design specifications, Performance evaluation, Comparison of designs, Model reduction, Digital control and, at the end, Interval polynomial and Kharitonov's theorem.",
    ],
    ja: [
      'メニュー「解析・設計」で，「H∞ ループ整形」のあとを「設計仕様の判定」「性能評価」「設計の比較」「低次元化」「ディジタル制御」の順にし，「区間多項式とハリトノフの定理」を一番下にした。',
    ],
  },
  {
    v: '0.40.0',
    d: '2026-12-26',
    en: [
      'The menu System setup begins with Plant, Uncertainty of the plant and Variations of the plant (simulation), and ends with Interval polynomial.',
    ],
    ja: [
      'メニュー「系の設定」を，「制御対象」「制御対象の不確かさ」「制御対象の変動（シミュレーション）」で始め，「区間多項式」で終わる順にした。',
    ],
  },
  {
    v: '0.39.0',
    d: '2026-12-26',
    en: [
      'In the menu Plots to show, the items of the groups Plant, Controller and Sensitivity and complementary sensitivity leave out the words of the heading (State-space model, Transfer function, Set and weight, Bode diagram, Transfer functions); the full name is their tooltip and the heading of the panel.',
    ],
    ja: [
      'メニュー「表示する図」で，グループ「制御対象」「制御器」「感度関数と相補感度関数」の項目から見出しの言葉を省いた（状態空間表現，伝達関数，集合と重み，ボード線図）。省かない名前はツールチップとパネルの見出しに示す。',
    ],
  },
  {
    v: '0.38.0',
    d: '2026-12-26',
    en: [
      'The menu Plots to show is in groups with headings: Control system (the block diagram and the time responses), Plant, Controller, Sensitivity and complementary sensitivity, and Open loop (the Bode diagram of the open loop and the Nyquist plot, now near the end).',
    ],
    ja: [
      'メニュー「表示する図」を，見出しのあるグループに分けた：制御系（ブロック線図と時間応答），制御対象，制御器，感度関数と相補感度関数，開ループ系（開ループのボード線図とナイキスト線図。下の方に移した）。',
    ],
  },
  {
    v: '0.37.0',
    d: '2026-12-26',
    en: ['The panel Results (menu Analysis and design) is named Performance evaluation.'],
    ja: ['パネル「結果」（メニュー「解析・設計」）の名前を「性能評価」にした。'],
  },
  {
    v: '0.36.0',
    d: '2026-12-26',
    en: [
      'The panel Reduction and implementation (menu Analysis and design) is now two panels: Model reduction (the balanced truncation of the controller) and Digital control (the sampled loop). The settings, layouts and links of earlier versions show both.',
      'Digital control says when the controller it samples is the one reduced in Model reduction.',
    ],
    ja: [
      'パネル「低次元化と実装」（メニュー「解析・設計」）を，「低次元化」（制御器の平衡化打ち切り）と「ディジタル制御」（サンプル値系）の 2 つのパネルに分けた。以前の版の設定・配置・リンクでは両方を表示する。',
      '「ディジタル制御」は，離散化している制御器が「低次元化」で次数を下げたものであるとき，そのことを示す。',
    ],
  },
  {
    v: '0.35.0',
    d: '2026-12-26',
    en: [
      'The sections Uncertainty and Variations of the plant of the settings (menu System setup) are named Uncertainty of the plant and Variations of the plant (simulation).',
    ],
    ja: [
      '設定の区画「不確かさ」と「制御対象の変動」（メニュー「系の設定」）の名前を，「制御対象の不確かさ」と「制御対象の変動（シミュレーション）」にした。',
    ],
  },
  {
    v: '0.34.0',
    d: '2026-12-26',
    en: [
      'The section Simulation of the settings is named Variations of the plant (the gain errors and the parameter varied by factors); the end time of the time responses is set in the panels Time response of the output and Time response of the input, as in LambdaPhi (one value for both).',
    ],
    ja: [
      '設定の区画「シミュレーション」の名前を「制御対象の変動」（ゲインの誤差と倍率で変えるパラメータ）にし，時間応答の終了時刻は LambdaPhi と同じく，パネル「出力の時間応答」と「入力の時間応答」で設定するようにした（両方で同じ値）。',
    ],
  },
  {
    v: '0.33.0',
    d: '2026-12-26',
    en: [
      'The panel Design specifications (menu Analysis and design) is named Verdicts of the design specifications, apart from the section Design specifications of the settings (menu System setup), where they are written.',
    ],
    ja: [
      'パネル「設計仕様」（メニュー「解析・設計」）の名前を「設計仕様の判定」にし，仕様を書く設定の区画「設計仕様」（メニュー「系の設定」）と区別した。',
    ],
  },
  {
    v: '0.32.0',
    d: '2026-12-26',
    en: [
      'The panel Time response is named Time response of the output (menu Plots to show and its title), as Time response of the input.',
    ],
    ja: [
      'パネル「時間応答」の名前を，「入力の時間応答」に合わせて「出力の時間応答」にした（メニュー「表示する図」とパネルの題名）。',
    ],
  },
  {
    v: '0.31.0',
    d: '2026-12-26',
    en: [
      'The panel Sensitivity and complementary sensitivity is named Bode diagram of the sensitivity and complementary sensitivity (menu Plots to show and its title), as the Bode diagram of the open loop.',
    ],
    ja: [
      'パネル「感度関数と相補感度関数」の名前を，「開ループのボード線図」に合わせて「感度関数と相補感度関数のボード線図」にした（メニュー「表示する図」とパネルの題名）。',
    ],
  },
  {
    v: '0.30.0',
    d: '2026-12-26',
    en: [
      'The section Actuator saturation (menu System setup, as LambdaPhi): Limit each input to |u| ≤ u_max, and the largest input u_max. Every input the controller computes is limited before it enters the plant; the time responses (with the reference, the disturbance and the noise, and those of the plants with a varied parameter or gain errors) are then simulated step by step, with no anti-windup. The block diagram draws its block (which opens the section), and the panel Time response of the input the limits ±u_max. The design specifications and the comparison of designs stay on the response without it.',
    ],
    ja: [
      '区画「操作量の飽和」（メニュー「系の設定」，LambdaPhi と同じ）：各入力を |u| ≤ u_max に制限するかどうかと，入力の最大値 u_max。制御器が計算したすべての入力を，制御対象に入る前に制限する。このとき時間応答（目標値・外乱・ノイズへの応答，パラメータを変えた制御対象やゲインの誤差のある制御対象の応答）を刻みごとに模擬する（アンチワインドアップなし）。ブロック線図に飽和の要素（押すとこの区画を開く）を，パネル「入力の時間応答」に ±u_max を描く。設計仕様と設計の比較は飽和のない応答のまま。',
    ],
  },
  {
    v: '0.29.0',
    d: '2026-12-26',
    en: [
      'The panel Time response of the input (menu Plots to show): every input u of the loop to the reference, the disturbance and the noise, with the limit ±|u|max of the design specifications when it is set.',
      'The panel Step response is named Time response, in the menu and in its title, whatever the signals (it shows the step response with the default reference). The export of the results saves the time response (gammadelta_time_response.csv: t, r, every output y and every input u).',
    ],
    ja: [
      'パネル「入力の時間応答」（メニュー「表示する図」）：目標値・外乱・ノイズへの閉ループのすべての入力 u を，設計仕様の |u| の上限 ±|u|max を設けたときはそれとともに示す。',
      'パネル「ステップ応答」の名前を，信号に関わらずメニューでも題名でも「時間応答」にした（既定の目標値ではステップ応答を示す）。結果の書き出しは時間応答を保存する（gammadelta_time_response.csv：t，r，すべての出力 y と入力 u）。',
    ],
  },
  {
    v: '0.28.0',
    d: '2026-12-26',
    en: [
      'The panel Transfer functions of S and T (menu Plots to show): the sensitivity S = (I + GK)⁻¹ and the complementary sensitivity T = GK(I + GK)⁻¹ of the loop, each entry as a ratio of polynomials in its lowest terms with its poles and zeros (S_ij and T_ij from the reference r_j to the error e_i and to the output y_i).',
    ],
    ja: [
      'パネル「感度関数と相補感度関数の伝達関数」（メニュー「表示する図」）：閉ループの感度関数 S = (I + GK)⁻¹ と相補感度関数 T = GK(I + GK)⁻¹ の各要素を，既約な多項式の比と極・零点で示す（S_ij，T_ij は目標値 r_j から偏差 e_i，出力 y_i へ）。',
    ],
  },
  {
    v: '0.27.0',
    d: '2026-12-26',
    en: [
      'The reference, the disturbance and the measurement noise in three sections of the settings, Reference, Disturbance and Measurement noise (as LambdaPhi), each chosen in the menu System setup, after Controller.',
      'The block diagram: r opens the section Reference; a disturbance of amplitude 0 or a noise of standard deviation 0 is not drawn.',
    ],
    ja: [
      '目標値，外乱，観測ノイズを，設定の 3 つの区画「目標値」「外乱」「観測ノイズ」に分けた（LambdaPhi と同じ）。それぞれメニュー「系の設定」の「制御器」の次で選ぶ。',
      'ブロック線図：r を押すと区画「目標値」を開く。大きさ 0 の外乱と標準偏差 0 のノイズは描かない。',
    ],
  },
  {
    v: '0.26.1',
    d: '2026-12-26',
    en: [
      'Fix: a number typed into the settings (the end time of the simulation, a parameter, …) was used only after Enter or after leaving the input, so the time response seemed not to follow it; it is now used as it is typed (0.4 s after the last key), an invalid one still marked when the input is left. The arrows of the end time stepped from 4 to 4.001 (from the smallest value 0.001); they now step by 0.1.',
    ],
    ja: [
      '修正：設定に打ち込んだ数（シミュレーションの終了時刻，パラメータなど）は，Enter を押すか欄を離れるまで使われず，時間応答が変わらないように見えた。打ち込むと（最後のキーから 0.4 秒後に）使うようにした。不正な値は欄を離れたときに印を付ける。終了時刻の矢印は最小値 0.001 を起点に 4 から 4.001 へ進んでいたので，0.1 ずつ進むようにした。',
    ],
  },
  {
    v: '0.26.0',
    d: '2026-12-26',
    en: [
      'The card Reference, disturbance and noise (menu System setup): the reference r₁ as a step, a ramp or a sine (amplitude, angular frequency); a disturbance, a step or a sine, at the input (u + d) or at the output (y + d) of the plant, on one channel, from a start time t₀; measurement noise of a given standard deviation added to every measured output (normal pseudo-random numbers, the same each time). The responses are exact at the samples. The panel Step response then shows the time response (titled Time response) with r, the plants with a varied parameter or gain errors get the same signals, and the block diagram draws the summing points of d and n. The design specifications stay on the step response.',
      'Development: 056-signal-kinds.ts (the kinds of the signals) and 072-signals.ts (the signals, the noise and the response of a loop to them); a step reference alone gives the same numbers as before.',
    ],
    ja: [
      'カード「目標値・外乱・ノイズ」（メニュー「系の設定」）：目標値 r₁ をステップ，ランプ，正弦波（大きさ，角周波数）に。外乱（ステップ，正弦波）を制御対象の入力（u + d）か出力（y + d）の 1 つのチャンネルに時刻 t₀ から。観測ノイズ（指定した標準偏差の正規分布の擬似乱数。毎回同じ）をすべての観測出力に。応答はサンプル時刻で厳密に計算する。このときパネル「ステップ応答」は時間応答（題名「時間応答」）を r とともに示し，パラメータを変えた制御対象やゲインの誤差のある制御対象にも同じ信号を加え，ブロック線図に d と n の加え合わせ点を描く。設計仕様はステップ応答のまま。',
      '開発：信号の種類の 056-signal-kinds.ts と，信号・ノイズとそれへの閉ループの応答の 072-signals.ts を足した。目標値がステップだけのときは前と同じ数値になる。',
    ],
  },
  {
    v: '0.25.1',
    d: '2026-12-26',
    en: [
      'Fix: a panel in a separate window did not follow the size of its window: its plot kept the height it had and was not drawn again at the new width (the panel was stretched by the window, so its height could not be fitted, and the redrawing waited on the timers of the page behind it, which the browser delays). It now fills the window and is drawn again whenever the window is resized.',
    ],
    ja: [
      '修正：別ウィンドウに出した区画が，ウィンドウの大きさに合わなかった。図の高さが変わらず，新しい幅でも描き直されなかった（区画がウィンドウに引き伸ばされて高さを合わせられず，描き直しが裏にある元のページのタイマーを待っていて，ブラウザがそれを遅らせていた）。ウィンドウの大きさを変えるたびに，図がウィンドウいっぱいになるよう描き直す。',
    ],
  },
  {
    v: '0.25.0',
    d: '2026-12-26',
    en: [
      'A plant of one’s own (card Plant, menu Model): State-space model (entered), the matrices A, B, C, D written as in MATLAB, or Transfer function (entered), each entry an expression in s (a product may be written without *, and binds closer than /), brought to its lowest terms, several entries as a matrix (entries separated by commas, rows by ;). A text with an error is marked with its message and not used; the size of the plant is shown. As many inputs as outputs (at most 4), at most 20 states. An entered plant has no parameters: its set of plants has its dead time only, and no parameter is varied. Saved and linked with the settings.',
      'Development: 040-parser.ts, the parser of numbers and matrices of LambdaPhi (the same file), and 041-rational.ts, the transfer functions written in s; the test of the translations also checks the messages of the errors of the texts.',
    ],
    ja: [
      '自分の制御対象（カード「制御対象」，メニュー「モデル」）：状態空間表現（入力）は行列 A，B，C，D を MATLAB と同じように書く。伝達関数（入力）は各要素を s の式で書き（積は * を省いてよく，そのときは / より先に計算する），既約にする。複数の要素は行列にする（要素をコンマ，行を ; で区切る）。誤りのある入力は印とメッセージを付けて使わず，制御対象の大きさを示す。入力と出力は同じ数で 4 個まで，状態は 20 個まで。入力した制御対象にはパラメータがないので，制御対象の集合はむだ時間だけで，パラメータは変えない。設定と一緒に保存し，リンクにも入る。',
      '開発：LambdaPhi の数と行列の構文解析 040-parser.ts（同じファイル）と，s で書いた伝達関数の 041-rational.ts を足した。翻訳のテストは入力の誤りのメッセージも確かめる。',
    ],
  },
  {
    v: '0.24.0',
    d: '2026-12-26',
    en: [
      'The panel Transfer functions of the weights (menu Plots to show): W_S, W_T and W_u of the settings, the weight W_I of the set of plants when it is on, and the shaping weight W₁ of the H∞ loop shaping, each as a ratio of polynomials in its lowest terms with its poles and zeros, and what each is used for (with several loops, each acts on every channel).',
    ],
    ja: [
      'パネル「重み関数の伝達関数」（メニュー「表示する図」）：設定の W_S，W_T，W_u，制御対象の集合を使うときの重み W_I，H∞ ループ整形の整形の重み W₁ を，それぞれ既約な多項式の比と極・零点で示し，用途を添える（多ループでは各重みがすべてのチャンネルにかかる）。',
    ],
  },
  {
    v: '0.23.10',
    d: '2026-12-26',
    en: [
      'Development: where a dragged panel goes (in the views or under the settings) and the mark of that place are in a file of their own (487-panel-drop.ts, with the panels of the page as elements), reading the layout they are given; the layout of the page (490-panel-layout.ts, from 487 to 414 lines) keeps the state of the layout, the handles and the changes.',
    ],
    ja: [
      '開発：ドラッグ中のパネルの行き先（パネルの区画の中か設定パネルの下か）とその印を専用のファイル（487-panel-drop.ts。ページのパネルの要素も）に分け，渡された配置を読むだけにした。ページの配置（490-panel-layout.ts，487 行から 414 行）には配置の状態，取っ手，変更が残る。',
    ],
  },
  {
    v: '0.23.9',
    d: '2026-12-26',
    en: [
      'Development: the results (090-analysis.ts, from 486 to 319 lines) keep only how the results of the settings are put together; the computations they used go to the files of their topics: the step of a loop and the worst measures of a set to the specifications (086), the plants of the set, the gain errors and the loops of the varied parameter to robust stability (088), the sampled loop to the discrete-time systems (071). The design task now imports them from there.',
      'Development: the comments that named files of the sister apps as files of GammaDelta now name the files of GammaDelta, and a test checks that every file named in the comments exists.',
    ],
    ja: [
      '開発：結果（090-analysis.ts，486 行から 319 行）には設定の結果のまとめ方だけを残し，使っていた計算を話題のファイルに移した：閉ループの段階応答と集合の最悪の測定値を設計仕様（086）に，制御対象の集合・ゲインの誤差・パラメータを変えた閉ループをロバスト安定（088）に，サンプル値の閉ループを離散時間系（071）に。設計課題はそこから import するようにした。',
      '開発：姉妹アプリのファイル名を GammaDelta のファイルとして挙げていたコメントを GammaDelta のファイルに直し，コメントで挙げたファイルが実在することをテストで確かめるようにした。',
    ],
  },
  {
    v: '0.23.8',
    d: '2026-12-25',
    en: [
      'Development: the kinds of controller are one table (CONTROLLERS of 059-kinds.ts: the name in the menu and in the block diagram, and the inputs each kind uses), from which the card Controller shows its inputs, and their designs a table keyed by the kind (DESIGNS of 082-controller.ts, which the type makes complete), instead of conditions on each kind in several files. A new kind of controller is an entry of each table; a new test designs and draws every kind for every example plant.',
    ],
    ja: [
      '開発：制御器の種類を 1 つの表（059-kinds.ts の CONTROLLERS：メニューとブロック線図での名前，各種類が使う設定の欄）にまとめ，カード「制御器」の欄の表示をそこから決めるようにした。設計も種類をキーにした表（082-controller.ts の DESIGNS。型ですべての種類を求める）にし，いくつものファイルにあった種類ごとの条件をなくした。新しい制御器の種類は各表の 1 項目で足せる。すべての種類をすべての例の制御対象で設計し，描くテストを足した。',
    ],
  },
  {
    v: '0.23.7',
    d: '2026-12-25',
    en: [
      'Development: the inputs inside the panels (the block diagram, the norms, the design task, the comparison of designs, the reduction and implementation) are set up by the views of their panels, registered with their drawing (408-panel-views.ts: build writes their values from the settings, init their events), instead of the settings panel (420, 422); the panel Norms and singular values has its own file (431-norm-views.ts). A panel with inputs is now added in the file of its view only.',
    ],
    ja: [
      '開発：パネル内の入力（ブロック線図，ノルム，設計課題，設計の比較，低次元化と実装）を，設定パネル（420，422）ではなく各パネルの描画と一緒に登録するようにした（408-panel-views.ts：build が設定から値を書き，init がイベントを設定する）。パネル「ノルムと特異値」は専用のファイル（431-norm-views.ts）に分けた。入力のあるパネルも，描画のファイルだけで足せるようになった。',
    ],
  },
  {
    v: '0.23.6',
    d: '2026-12-25',
    en: [
      'Development: every panel registers its drawing in one table (408-panel-views.ts, as LambdaPhi), which update() and redraw() draw; a new panel is now its entry of PANELS, its section in the page and one addView in the file of its drawing, with no change of update(). A test checks that each panel has the three.',
      'Fix: redrawing (after a change of the size, the language or the layout) drew the transfer functions and the state-space model of the controller twice.',
    ],
    ja: [
      '開発：各パネルの描画を 1 つの表（408-panel-views.ts，LambdaPhi と同じ）に登録し，update() と redraw() がそれを描くようにした。新しいパネルは PANELS の項目，ページの区画，描画ファイルの addView の 3 つで足せ，update() を変える必要がなくなった。3 つが揃っていることをテストで確かめる。',
      '修正：描き直し（大きさ・言語・配置の変更の後）で，伝達関数と制御器の状態空間表現を二重に描いていた。',
    ],
  },
  {
    v: '0.23.5',
    d: '2026-12-25',
    en: [
      'Development: more tests, raising the coverage of src/ts by both kinds of tests from 91.8 % to 97.8 % of the code lines: browser tests of the layout (moving and sizing the panels, presets, a panel under the settings, the bar of a smartphone), of the separate windows (a panel, a section of the settings, the manual), of every export of the menu File, and of the inputs of the settings; unit tests of the operations of the layout, of stacked systems and of the sampled loop of a set of plants. The browser tests share their setup and helpers in ui/fixtures.ts.',
    ],
    ja: [
      '開発：テストを足し，両方のテストによる src/ts の網羅率をコードの行で 91.8 % から 97.8 % に上げた。ブラウザのテストに，配置（パネルの移動と大きさ，並べ方，設定パネルの下，スマートフォンのバー），別ウィンドウ（パネル，設定の区画，マニュアル），メニュー「ファイル」のすべての書き出し，設定の入力を，単体テストに配置の操作，縦に並べた系，制御対象の集合のサンプル値の閉ループを足した。ブラウザのテストは共通の準備と道具を ui/fixtures.ts にまとめた。',
    ],
  },
  {
    v: '0.23.4',
    d: '2026-12-25',
    en: [
      'Development: npm run coverage measures the coverage of src/ts by the browser tests too, as LambdaPhi: the JavaScript coverage of the page, taken back to the source files with the source map of the bundle (scripts/build.ts: pageScript), together with that of the unit tests, by file (code lines, functions), with the functions never run and the lines not run in coverage/.',
    ],
    ja: [
      '開発：npm run coverage で，LambdaPhi と同じく，ブラウザのテストによる src/ts の網羅率も測る。ページの JavaScript の網羅率を，バンドルのソースマップ（scripts/build.ts の pageScript）で元のファイルに戻し，単体テストの網羅率と合わせてファイルごと（コードの行，関数）に示し，一度も動かない関数と動かない行を coverage/ に書く。',
    ],
  },
  {
    v: '0.23.3',
    d: '2026-12-25',
    en: [
      'Development: the modules follow the rules of LambdaPhi, checked by tests/modules.test.ts: at most 600 lines a file and 80 a function, at most 14 files imported and 16 names exported (but the files named with their reason), every export used outside its file, no name exported twice. The results 090 are split into the controller 082 and the norms 083; the block diagram 094 into its parts and drawing toolkit 094, the controller 096, the generalized plant 097 and the control system 098; the settings panel into its building 420 and its events 422; the kinds of the settings 059 apart from the settings 060; the long functions into named parts; unused code removed. The page and every result stay the same (compared before and after on many settings).',
      'Development: npm run docs makes MODULES.md (the layers, imports and exports of the modules) and CITATION.cff; npm run test:all runs both kinds of tests, npm run coverage the unit tests with the coverage of the computing layer by file; Dependabot proposes the updates of the tools once a week.',
    ],
    ja: [
      '開発：モジュールを LambdaPhi と同じ決まりに合わせ，tests/modules.test.ts で確かめる：1 ファイル 600 行・1 関数 80 行まで，import するファイル 14 個・export する名前 16 個まで（理由を書いたファイルを除く），export はすべてファイルの外で使われる，同じ名前を 2 つのファイルから export しない。結果 090 から制御器 082 とノルム 083 を分け，ブロック線図 094 を部分と描画の道具 094・制御器 096・一般化プラント 097・制御系 098 に，設定パネルを組み立て 420 とイベント 422 に分け，設定の種類 059 を設定 060 から分けた。長い関数は名前のある部分に分け，使われないコードを消した。画面とすべての結果は変わらない（多くの設定で前後を比べた）。',
      '開発：npm run docs で MODULES.md（モジュールの層，import と export）と CITATION.cff を作る。npm run test:all で両方のテスト，npm run coverage で単体テストと計算の層のファイルごとの網羅率。Dependabot が週 1 回，道具の更新を提案する。',
    ],
  },
  {
    v: '0.23.2',
    d: '2026-12-25',
    en: [
      'Fix: in the transfer functions, a pole or zero at the origin (an integrator) was shown as a tiny number such as −1.2e−13; it is now 0, and so is the constant coefficient.',
    ],
    ja: [
      '修正：伝達関数で，原点の極・零点（積分器）が −1.2e−13 のような小さな数で示されていた。0 と示し，定数項も 0 にした。',
    ],
  },
  {
    v: '0.23.1',
    d: '2026-12-25',
    en: ['The Japanese screen writes the generalized plant as 一般化プラント, as the textbook does.'],
    ja: ['日本語の画面で，一般化制御対象を教科書と同じ「一般化プラント」と書く。'],
  },
  {
    v: '0.23.0',
    d: '2026-12-25',
    en: [
      'Three panels in Plots to show: Transfer function of the plant, State-space model of the controller and Transfer function of the controller. The transfer functions show each entry (G_ij from u_j to y_i, K_ij from e_j to u_i) as a ratio of polynomials in its lowest terms (the poles and zeros that cancel removed, the denominator monic) with its poles and zeros; the state-space model of the controller shows [A_K B_K; C_K D_K] with its rows and columns labelled by x_K, e and u (the reduced controller when it is reduced).',
    ],
    ja: [
      '表示する図に 3 つのパネルを加えた：「制御対象の伝達関数」「制御器の状態空間表現」「制御器の伝達関数」。伝達関数は各要素（u_j から y_i への G_ij，e_j から u_i への K_ij）を既約な多項式の比（打ち消し合う極と零点を除き，分母の最高次の係数を 1 にしたもの）で示し，その極と零点を添える。制御器の状態空間表現は [A_K B_K; C_K D_K] を示し，行と列に x_K，e，u を付ける（低次元化したときは低次元化した制御器）。',
    ],
  },
  {
    v: '0.22.3',
    d: '2026-12-25',
    en: ['The block of the plant in the block diagram is named only “Plant” (no longer by the example chosen).'],
    ja: ['ブロック線図の制御対象のブロックは，選んだ例の名前ではなく，単に「制御対象」と書く。'],
  },
  {
    v: '0.22.2',
    d: '2026-12-25',
    en: ['The panel Set of plants and weight is in the menu Plots to show (no longer in Analysis and design).'],
    ja: ['パネル「制御対象の集合と重み」を，メニュー「解析・設計」から「表示する図」に移した。'],
  },
  {
    v: '0.22.1',
    d: '2026-12-25',
    en: [
      'The panels State-space model of the plant and State-space model of the generalized plant are in the menu Plots to show (no longer in Analysis and design).',
    ],
    ja: [
      'パネル「制御対象の状態空間表現」と「一般化制御対象の状態空間表現」を，メニュー「解析・設計」から「表示する図」に移した。',
    ],
  },
  {
    v: '0.22.0',
    d: '2026-12-25',
    en: [
      'Two panels in Analysis and design: State-space model of the plant (the matrix [A B; C D] of G with its rows and columns labelled by x, u and y, and the sizes of A, B, C, D; for a set of plants, the nominal plant) and State-space model of the generalized plant (the matrix [A B₁ B₂; C₁ D₁₁ D₁₂; C₂ D₂₁ D₂₂] of the generalized plant P the block diagram shows in its mode Generalized plant, its states, inputs [w; u] and outputs [z; y] labelled by their parts, such as x_G, x_S (W_S), w = r, z₁ = W_S e, and the sizes of the nine blocks: the plant of mixed sensitivity with the weights of the settings, with the channel w_Δ, z_Δ of the uncertainty for a single loop with a set of plants, or for H∞ loop shaping the plant of the coprime-factor problem of G_s = G W₁).',
      'The export of the matrices for MATLAB/Octave or Python adds the generalized plant P (Ap, Bp, Cp, Dp and the sizes nw, nu, nz, ny of its parts); the files are named gammadelta_matrices.m and .py.',
    ],
    ja: [
      '解析・設計に 2 つのパネルを加えた：「制御対象の状態空間表現」（G の行列 [A B; C D]。行と列に x，u，y を付け，A，B，C，D の大きさを示す。制御対象の集合ではノミナルな制御対象）と「一般化制御対象の状態空間表現」（ブロック線図の一般化制御対象のモードで描く P の行列 [A B₁ B₂; C₁ D₁₁ D₁₂; C₂ D₂₁ D₂₂]。状態，入力 [w; u]，出力 [z; y] に x_G，x_S (W_S)，w = r，z₁ = W_S e などの部分の名前を付け，9 つのブロックの大きさを示す。設定の重みによる混合感度の一般化制御対象，1 入出力で制御対象の集合があるときは不確かさの入出力 w_Δ，z_Δ を加えたもの，H∞ ループ整形では G_s = G W₁ の既約分解の問題の一般化制御対象）。',
      'MATLAB/Octave・Python の行列の書き出しに一般化制御対象 P（Ap，Bp，Cp，Dp と部分の大きさ nw，nu，nz，ny）を加えた。ファイル名は gammadelta_matrices.m と .py。',
    ],
  },
  {
    v: '0.21.0',
    d: '2026-12-25',
    en: [
      'The block diagram can show the generalized plant (Show: Generalized plant, kept in links and files): the plant P in a dashed box with its inputs w, u and outputs z, y, and the controller below it (the standard problem F_l(P, K)). For H∞ loop shaping, the plant of the robust stabilization of the normalized coprime factors of G_s = G W₁ (w₁ at its input, w₂ at its output, z = [y_s; u_s], e = −y_s, the controller K∞); for the other controllers, the plant of mixed sensitivity (w = r, z = [W_S e; W_u u; W_T G u], y = e), with, for a single loop with a set of plants, its uncertainty z_Δ = W_I G u, w_Δ = Δ z_Δ and Δ above P (lines crossing others are drawn with a gap).',
    ],
    ja: [
      'ブロック線図に一般化制御対象を描くモードを加えた（表示：一般化制御対象。リンクとファイルに保つ）。一般化制御対象 P を破線の枠に描き，入力 w，u と出力 z，y を示し，制御器をその下に置く（標準問題 F_l(P, K)）。H∞ ループ整形では G_s = G W₁ の正規化既約分解のロバスト安定化の一般化制御対象（入力側に w₁，出力側に w₂，z = [y_s; u_s]，e = −y_s，制御器 K∞），ほかの制御器では混合感度の一般化制御対象（w = r，z = [W_S e; W_u u; W_T G u]，y = e）。1 入出力で制御対象の集合があるときは，その不確かさ z_Δ = W_I G u，w_Δ = Δ z_Δ を加え，Δ を P の上に描く（ほかの線と交わる線は切れ目を入れて描く）。',
    ],
  },
  {
    v: '0.20.1',
    d: '2026-12-25',
    en: [
      'The block diagram of the controller Loop shaping draws again only the elements used (those of 0.20.0 not used are no longer drawn); the single arrow before W₁ stays.',
    ],
    ja: [
      '制御器「ループ整形」のブロック線図は，ふたたび使っている要素だけを描く（0.20.0 で描いた使わない要素は描かない）。W₁ の前の矢印を 1 本にした修正はそのまま。',
    ],
  },
  {
    v: '0.20.0',
    d: '2026-12-25',
    en: [
      'The block diagram of the controller Loop shaping (gain, PI, lead, notch, filter) shows its whole structure: the five elements in series, those not used (a frequency of 0, or α = 1) drawn dashed and grey with the reason under them, so that the place of each element is seen before it is used.',
      'Fix: the arrow before the shaping weight W₁ of H∞ loop shaping was drawn twice.',
    ],
    ja: [
      '制御器「ループ整形（ゲイン・PI・進み・ノッチ・フィルター）」のブロック線図に構造全体を描く：5 つの要素を直列に並べ，使わない要素（周波数が 0，または α = 1）は破線と灰色で描いてその理由を下に書く。使う前から各要素の位置が分かる。',
      '修正：H∞ ループ整形の整形の重み W₁ の前の矢印が二重になっていた。',
    ],
  },
  {
    v: '0.19.0',
    d: '2026-12-25',
    en: [
      'The block diagram shows the structure of the controller, in a dashed box named after its kind with the values of its parameters under it: the PID controller as its parallel terms K_P, K_I/s and K_D s/(τs + 1) (those not zero); the decoupler as these terms then G(0)⁻¹; the compensator of loop shaping as its elements in series (gain, PI, lead or lag, notch, filter: those used); H∞ loop shaping as K∞ then the shaping weight W₁ with its elements (and G(0)⁻¹ when aligned); the H∞ mixed-sensitivity controller with the weights it is designed for, W_S on e, W_u on u and W_T on y, and their outputs z₁, z₂, z₃.',
      'Fix: the frequency response of a controller with a large spread of coefficients (a compensator with a notch and a filter) could fail as if its matrix were singular; the rows are now scaled before the solution.',
    ],
    ja: [
      'ブロック線図に制御器の構造を描く。制御器の種類の名前を付けた破線の枠の中に描き，パラメータの値を下に書く。PID 制御器は並列の項 K_P，K_I/s，K_D s/(τs + 1)（0 でないもの），非干渉化はその項と G(0)⁻¹，ループ整形の補償器は直列の要素（ゲイン，PI，進みまたは遅れ，ノッチ，フィルターのうち使うもの），H∞ ループ整形は K∞ と整形の重み W₁ とその要素（方向をそろえるときは G(0)⁻¹ も），H∞ 混合感度の制御器は設計に使う重み（e に W_S，u に W_u，y に W_T）とその出力 z₁，z₂，z₃。',
      '修正：係数の大きさが大きく違う制御器（ノッチとフィルターを含む補償器）の周波数応答の計算が，行列が特異であるとして止まることがあった。解く前に行の大きさをそろえるようにした。',
    ],
  },
  {
    v: '0.18.0',
    d: '2026-12-25',
    en: [
      'The layout and the interface of LambdaPhi: the menu bar with icons (File, Plots to show, System setup, Analysis and design, Exercises, View settings, Help), shortened on narrow screens.',
      'The settings panel shows one section at a time (System setup: plant, controller, uncertainty, design specifications, interval polynomial, simulation); ≪ folds it, ⇔ widens it and its right edge sets its width. A part of the block diagram shows its section.',
      'The panels in rows: ⠿ moves a panel (or the arrow keys), its bottom edge sets its height, the border of two panels side by side their widths; × hides it, ⇤ places it under the settings panel, ⧉ opens it (or a section of the settings) in a popup of its own. View settings: 1 column, 2 columns, side by side, reset the layout. At first the block diagram, the step response, S and T, the Bode diagram and the results are shown; links and files keep the panels and the section shown (panels: "all" shows every panel).',
      'Exercises starts a design task of its kind and shows its panel at the top. File: open and save the settings as a file, and export the step response and the frequency responses (CSV), the block diagram (PNG, SVG) and the plant and the controller (MATLAB/Octave, Python). Help opens the user manual. On a phone a bar at the bottom shows the settings or the panels.',
    ],
    ja: [
      'LambdaPhi と同じレイアウトとユーザーインターフェース：アイコン付きのメニューバー（ファイル，表示する図，系の設定，解析・設計，演習，表示の設定，使い方）。狭い画面では短くする。',
      '設定パネルは区画を 1 つずつ表示する（系の設定：制御対象，制御器，不確かさ，設計仕様，区間多項式，シミュレーション）。≪ でたたみ，⇔ で広げ，右端で幅を変える。ブロック線図の部分を押すと，その区画を表示する。',
      'パネルは行に並ぶ：⠿ で動かし（矢印キーでも），下端で高さを，横に並んだ 2 つの境界で幅の割合を変える。× で隠し，⇤ で設定パネルの下に置き，⧉ で別ウィンドウに開く（設定の区画も）。表示の設定：1 列，2 列，横一列，配置を元に戻す。初めはブロック線図，ステップ応答，S と T，ボード線図，結果を表示する。リンクとファイルは表示するパネルと区画を保つ（panels: "all" ですべて表示）。',
      '演習で設計課題の種類を選ぶと課題が始まり，そのパネルがいちばん上に出る。ファイル：設定をファイルに保存・ファイルから開く，ステップ応答と周波数応答（CSV），ブロック線図（PNG・SVG），制御対象と制御器（MATLAB/Octave・Python）の書き出し。使い方で利用者マニュアルを開く。スマートフォンでは下のバーで設定とパネルを切り替える。',
    ],
  },
  {
    v: '0.17.0',
    d: '2026-12-25',
    en: [
      'The panel Block diagram (first in the area of the panels, across its width): the system the settings describe, drawn from the parts they use — the prefilter F, the controller (K; PID then G(0)⁻¹ for the decoupler; K∞ then W₁ for H∞ loop shaping; the order of a reduced controller), the digital controller with its sampler, zero-order hold and period, the plant with its name and a varied parameter, the gain errors I + E at its input or output, and the set of plants as the uncertainty W_I Δ (relative) or W_A Δ (additive); for a multivariable plant, the numbers of signals. A click on a part goes to its setting.',
    ],
    ja: [
      'パネル「ブロック線図」（図の区画の先頭，全幅）：設定が表す系を，使っている部分だけで描く。前置補償器 F，制御器（K。非干渉化は PID と G(0)⁻¹，H∞ ループ整形は K∞ と W₁。低次元化した次数），ディジタル制御器（サンプラー，0 次ホールド，周期），制御対象（名前と変えるパラメータ），入力側・出力側のゲインの誤差 I + E，不確かさとしての制御対象の集合（相対誤差は W_I Δ，加法的な誤差は W_A Δ）。多入出力の系では信号の数を示す。部分をクリックすると，その設定に移る。',
    ],
  },
  {
    v: '0.16.0',
    d: '2026-12-25',
    en: [
      "Design tasks (the panel Design task, shown from the menu of the panels): a kind and a number make a task of one's own — the plant, the set of plants and the specifications on the worst plant of the set, met by a reference design (a PI controller found by a search, with some slack). Kinds: robust speed control of a two-inertia system, and robust control of a first-order lag with a dead time. The panel shows the goal, whether the conditions of the task are unchanged, the verdict of each specification and of the task; Reference design shows a design that meets it.",
    ],
    ja: [
      '設計課題（パネル「設計課題」。表示するパネルのメニューから出す）：種類と番号で一人ひとりの課題（制御対象，制御対象の集合，集合の最悪での仕様）を作る。仕様は参考の設計（探索で求めた PI 制御器）の性能に余裕を持たせて決めるので，どの課題も満たせる。種類は 2 慣性系のロバストな速度制御と，むだ時間のある 1 次遅れ系のロバスト制御。パネルに課題の説明，課題の条件が変わっていないか，仕様ごとと課題全体の判定を示す。「参考の設計」で課題を満たす設計の一つを示す。',
    ],
  },
  {
    v: '0.15.0',
    d: '2026-12-25',
    en: [
      'The reduction of the controller by balanced truncation (K∞ for H∞ loop shaping, the whole controller otherwise): the order kept, the Hankel singular values, the bound 2 Σ σᵢ and the actual error ‖K − K_r‖∞ against the error that keeps the loop stable for sure, 1/‖S G_s‖∞; the reduced controller is the one the page uses.',
      'The digital implementation: a sampling period Ts with the controller discretized by Tustin or a zero-order hold and the plant held over each period; the step response at the samples, the spectral radius and the margins of the sampled loop, the plants of the set with a stable sampled loop, and the update equations of the discrete controller.',
      'The panel Reduction and implementation shows both. The Hankel singular values are computed by the square-root method (more accurate when they are far apart), on a realization scaled to balance A.',
    ],
    ja: [
      '平衡化打ち切りによる制御器の低次元化（H∞ ループ整形では K∞，それ以外は制御器全体）：残す次数，ハンケル特異値，誤差の上限 2 Σ σᵢ と実際の誤差 ‖K − K_r‖∞，閉ループの安定が保証される誤差 1/‖S G_s‖∞。ページは低次元化した制御器を使う。',
      'ディジタル実装：サンプリング周期 Ts で制御器を Tustin または 0 次ホールドで離散化し，制御対象を周期ごとに保持する。サンプル点のステップ応答，サンプル値の閉ループのスペクトル半径と余裕，サンプル値の閉ループが安定な集合の制御対象，離散時間の制御器の更新式を示す。',
      'パネル「低次元化と実装」に両方を示す。ハンケル特異値は平方根の方法で計算する（値が大きく離れているときに正確）。A を釣り合わせるように状態をスケーリングしてから計算する。',
    ],
  },
  {
    v: '0.14.1',
    d: '2026-12-25',
    en: ['Fix: the comparison of designs writes an interaction below 10⁻⁹ (rounding of a decoupled loop) as 0.'],
    ja: ['修正：設計の比較で，10⁻⁹ より小さい干渉（非干渉化したループの丸めの誤差）を 0 と書く。'],
  },
  {
    v: '0.14.0',
    d: '2026-12-25',
    en: [
      'The four-tank system (2 × 2), linearized at the operating point of the pump voltage v₀ (the model of LambdaPhi).',
      'H∞ loop shaping of several loops: the shaping weight may include G(0)⁻¹ (W₁ = G(0)⁻¹ diag(W), the shaped plant aligned at low frequencies) instead of the diagonal weight.',
      'The comparison of designs of a plant with several inputs and outputs is made over the plants with the gain errors at every combination of their signs (when the gain errors are on), and shows the interaction: the largest |y₂| after a step of r₁, nominal and worst.',
    ],
    ja: [
      '4 タンク系（2 × 2）：ポンプの電圧 v₀ の動作点で線形化したモデル（LambdaPhi と同じ）。',
      '多入出力の H∞ ループ整形：対角の整形の重みの代わりに，G(0)⁻¹ を含めた重み（W₁ = G(0)⁻¹ diag(W)，整形した制御対象の方向を低周波でそろえる）を選べる。',
      '多入出力の制御対象の設計の比較を，ゲインの誤差の符号のすべての組合せの制御対象で行い（ゲインの誤差があるとき），干渉（r₁ のステップの後の |y₂| の最大値，公称と最悪）を示す。',
    ],
  },
  {
    v: '0.13.0',
    d: '2026-12-25',
    en: [
      'The controller kind H∞ loop shaping (Glover–McFarlane): the compensator of loop shaping is the shaping weight W₁, the shaped plant G W₁ is robustly stabilized against perturbations of its normalized coprime factors, and K = W₁ K∞; γ/γ_min sets its γ. The panel H∞ loop shaping shows |G W₁| and |G K|, γ_min, ε_max = 1/γ_min, ε = 1/γ, the order and poles of the controller and the margins.',
      'A prefilter of the reference F(s) = 1/(s/ω_F + 1)ⁿ (n = 1 or 2) for every controller (two degrees of freedom): it shapes the step responses without changing S and T.',
      'The panel Comparison of designs: keep up to four designs (controller and prefilter) and compare them on the plant and the set of the settings: the step responses of y and u, the nominal and worst overshoot, settling time and |u|, the stable loops of the set, ‖S‖∞ and ε; optionally with the control input limited to |u| ≤ a limit.',
    ],
    ja: [
      '制御器の種類「H∞ ループ整形」（Glover–McFarlane）：ループ整形の補償要素を整形の重み W₁ とし，整形した制御対象 G W₁ を正規化既約因子の摂動に対してロバスト安定化して K = W₁ K∞ とする。γ は γ/γ_min で決める。パネル「H∞ ループ整形」に |G W₁| と |G K|，γ_min，ε_max = 1/γ_min，ε = 1/γ，制御器の次数と極，余裕を示す。',
      'どの制御器にも使える目標値の前置補償器 F(s) = 1/(s/ω_F + 1)ⁿ（n = 1 または 2，2 自由度）：S と T を変えずにステップ応答を整える。',
      'パネル「設計の比較」：設計（制御器と前置補償器）を 4 つまで残し，設定の制御対象と集合で比べる：y と u のステップ応答，公称と最悪の行き過ぎ量・整定時間・|u|，安定な集合の数，‖S‖∞，ε。操作量を |u| ≤ 制限値に制限することもできる。',
    ],
  },
  {
    v: '0.12.0',
    d: '2026-12-25',
    en: [
      'The panel Mixed-sensitivity design: |W_S S|, |W_u KS| and |W_T T| against γ (which term sets γ at each frequency), |S|, |T| and |KS| against the bounds γ/|W_S|, γ/|W_T|, γ/|W_u|, and the evaluation of the design: the peaks of the three terms and the largest, the bandwidths of S and T (|S|, |T| = 1/√2), ‖S‖∞, ‖T‖∞, the largest |u| of the step response, the slope of |K| at high frequencies, the orders of G and the weights against the order of the controller, and with the set of plants ‖W_I T‖∞ and the stable loops of the set. For another controller the bounds are drawn for γ = 1.',
    ],
    ja: [
      'パネル「混合感度設計」：|W_S S|，|W_u KS|，|W_T T| と γ（各周波数でどの項が γ を決めるか），|S|，|T|，|KS| と境界 γ/|W_S|，γ/|W_T|，γ/|W_u|，設計の評価（3 つの項の最大値と最も大きい項，S と T の帯域（|S|，|T| = 1/√2），‖S‖∞，‖T‖∞，ステップ応答の |u| の最大値，高い周波数での |K| の傾き，G と重みの次数と制御器の次数，制御対象の集合があれば ‖W_I T‖∞ と安定な集合の数）を示す。H∞ 以外の制御器では γ = 1 の境界を描く。',
    ],
  },
  {
    v: '0.11.0',
    d: '2026-12-25',
    en: [
      'The panel H∞ design: the levels γ tested by the bisection (whether a controller exists, and why not: no stabilizing X∞ or Y∞, not positive semidefinite, or ρ(X∞Y∞) ≥ γ²), and at the γ of the controller the least eigenvalues of X∞ and Y∞, ρ(X∞Y∞) against γ², ‖F_l(P, K)‖∞, and the order and poles of the controller.',
      'γ/γ_opt may be set below 1 (down to 0.5): no controller is made, and the panel tells which condition fails at that γ.',
    ],
    ja: [
      'パネル「H∞ 設計」：二分法で調べた γ（制御器があるか，ないときの理由：安定化解 X∞・Y∞ がない，半正定でない，ρ(X∞Y∞) ≥ γ²）と，制御器の γ での X∞・Y∞ の最小固有値，ρ(X∞Y∞) と γ²，‖F_l(P, K)‖∞，制御器の次数と極を示す。',
      'γ/γ_opt を 1 より小さく（0.5 まで）できるようにした：制御器は作らず，その γ で成り立たない条件をパネルに示す。',
    ],
  },
  {
    v: '0.10.1',
    d: '2026-12-25',
    en: [
      'Fix: the row γ/γ_opt was shown for every controller (an element of the settings with a display of its own stayed visible when hidden); the note of the weights tells the H∞ design only for that controller.',
    ],
    ja: [
      '修正：γ/γ_opt の行がどの制御器でも表示されていた（独自の表示をもつ設定の要素が，隠しても見えていた）。重みの説明の H∞ 設計の文は，その制御器のときだけ示す。',
    ],
  },
  {
    v: '0.10.0',
    d: '2026-12-25',
    en: [
      'A controller kind for classical loop shaping: K(s) = k · (s + ω_I)/s · lead or lag · notch · low-pass filter, each element left out when its frequency is 0.',
      'The Bode diagram of the open loop shows the bounds of |L| from the weights: |L| > |W_S| + 1 (enough for |S| < 1/|W_S|) where |W_S| > 1, and |L| < 1/(|W_T| + 1) (enough for |T| < 1/|W_T|) where |W_T| > 1.',
    ],
    ja: [
      '古典的なループ整形の制御器の種類：K(s) = k · (s + ω_I)/s · 進みまたは遅れ · ノッチ · ローパスフィルター。周波数を 0 にした要素は使わない。',
      '開ループのボード線図に，重みから決まる |L| の境界を描く：|W_S| > 1 の周波数で |L| > |W_S| + 1（|S| < 1/|W_S| に十分），|W_T| > 1 の周波数で |L| < 1/(|W_T| + 1)（|T| < 1/|W_T| に十分）。',
    ],
  },
  {
    v: '0.9.0',
    d: '2026-12-25',
    en: [
      'The card and the panel Design specifications: limits on the overshoot (relative to the final value), the settling time (±2 %) and the largest |u| of the step response from r₁ to y₁, for the nominal plant and, if asked, for every plant of the set (with the number of its stable loops); and the verdicts of nominal performance, robust stability and robust performance. The panel shows each specification with its limit, the nominal and the worst value, and whether it is met.',
    ],
    ja: [
      'カードとパネル「設計仕様」：r₁ から y₁ へのステップ応答の行き過ぎ量（最終値に対する），整定時間（±2 %），|u| の最大値の上限を，公称の制御対象と，求めれば集合のすべての制御対象（安定な閉ループの数も）について判定し，公称性能・ロバスト安定・ロバスト性能の判定も加える。パネルには各仕様の上限，公称の値，最悪の値，判定を示す。',
    ],
  },
  {
    v: '0.8.0',
    d: '2026-12-25',
    en: [
      'A controller kind, the decoupler G(0)⁻¹ with PID: the same PID controller on every channel followed by the inverse of the steady-state gain (with K_P/K_I equal to the time constant of the distillation column it is the inverse-based controller (K_I/s)G⁻¹).',
      'Gain errors of the plant (card Simulation): the plant G(I + E) or (I + E)G with E = diag(e₁, e₂, …) and the same controller; its step responses are drawn dashed, and the results tell whether its loop is stable.',
      'The panel Norms and singular values shows the relative gain array at ω₀ of a square system, and can show the input sensitivity S_I and the input complementary sensitivity T_I.',
      'A PID controller of a multivariable plant takes on each channel the sign of the diagonal element of G(0), so that each loop has negative feedback.',
    ],
    ja: [
      '制御器の種類「非干渉化 G(0)⁻¹ と PID」：各チャンネルに同じ PID 制御器を置き，定常ゲインの逆行列をつなぐ（K_P/K_I を蒸留塔の時定数にすると，逆系による制御器 (K_I/s)G⁻¹ になる）。',
      '制御対象のゲインの誤差（カード「シミュレーション」）：E = diag(e₁, e₂, …) として G(I + E) または (I + E)G に同じ制御器をつなぎ，ステップ応答を破線で描き，閉ループが安定かを結果に示す。',
      'パネル「ノルムと特異値」で，正方の系の ω₀ での相対ゲイン配列を示し，入力側の感度関数 S_I と相補感度関数 T_I も選べるようにした。',
      '多入出力の制御対象の PID 制御器は，各チャンネルで G(0) の対角要素の符号をとり，各ループが負のフィードバックになるようにした。',
    ],
  },
  {
    v: '0.7.1',
    d: '2026-12-25',
    en: ['The weights W_S, W_T and W_u are shown with the PID controller too, to evaluate its performance.'],
    ja: ['重み W_S，W_T，W_u を PID 制御器のときにも示し，性能の評価に使えるようにした。'],
  },
  {
    v: '0.7.0',
    d: '2026-12-25',
    en: [
      'The panel Robust performance and the limits: |W_S S|, |W T| and |W_S S| + |W T| over frequency (W the weight W_I of the set when it is on, else W_T), the verdicts of nominal performance, robust stability and robust performance, ln|S| over a linear frequency axis, Bode’s sensitivity integral computed and by its formula, and the unstable zeros and poles of G with the lower bounds |W_S(z)| and |W(p)|.',
      'Two example plants: a lag with an unstable zero, K(1 − s/z)/(Ts + 1), and an unstable first-order system, K/((s − p)(Ts + 1)).',
    ],
    ja: [
      'パネル「ロバスト性能と性能の限界」：|W_S S|，|W T|，|W_S S| + |W T| の周波数応答（W は集合を作るときはその重み W_I，そうでなければ W_T），公称性能・ロバスト安定・ロバスト性能の判定，線形の周波数軸での ln|S|，ボードの感度積分（計算値と公式の値），G の不安定な零点と極，下限 |W_S(z)| と |W(p)| を示す。',
      '例の制御対象を 2 つ加えた：不安定な零点をもつ 1 次遅れ系 K(1 − s/z)/(Ts + 1) と，不安定な 1 次系 K/((s − p)(Ts + 1))。',
    ],
  },
  {
    v: '0.6.0',
    d: '2026-12-25',
    en: [
      'The panel Robust stability: for the weight W_I of the card Uncertainty, |T|, 1/|W_I| and |W_I T| (|W_A KS| with W_A = W_I G for additive errors) over frequency, ‖W_I T‖∞ with its frequency, the verdict of the small-gain theorem, the stability margin 1/‖W_I T‖∞, and how many plants of the set have a stable loop with the controller (a dead time by its Padé approximation of order 2). The Nyquist plot shows the discs |W_I L| around L(jω), in red where a disc contains −1.',
      "The card Interval polynomial and the panel Interval polynomial and Kharitonov's theorem: the lower and upper bounds of the coefficients, Kharitonov's four polynomials with the stability of each (and their roots), the verdict, and the value sets p(jω) from ω = 0 to a largest ω with the origin.",
    ],
    ja: [
      'パネル「ロバスト安定」：カード「不確かさ」の重み W_I について，|T|，1/|W_I|，|W_I T|（加法的な誤差では W_A = W_I G として |W_A KS|）の周波数応答，‖W_I T‖∞ とその周波数，スモールゲイン定理による判定，安定余裕 1/‖W_I T‖∞，集合の制御対象のうち閉ループが安定なものの数（むだ時間は 2 次のパデ近似）を示す。ナイキスト線図に L(jω) を中心とする半径 |W_I L| の円を描き，−1 を含む円は赤くする。',
      'カード「区間多項式」とパネル「区間多項式とハリトノフの定理」：係数の下限と上限から，ハリトノフの 4 つの多項式と各々の安定性（と根），判定，ω = 0 から最大値までの値集合 p(jω) と原点を示す。',
    ],
  },
  {
    v: '0.5.0',
    d: '2026-12-25',
    en: [
      'The card Uncertainty and the panel Set of plants and weight: a set of plants from ranges of factors of up to two parameters and a dead time up to a largest value; the gains of the set over the nominal one; the relative (multiplicative) or additive errors with their largest value and the weight W_I(s) = (τs + r₀)/((τ/r∞)s + 1) (|W_I G| for the additive errors); whether the weight covers the set; and a button that fits the weight to the set.',
    ],
    ja: [
      'カード「不確かさ」とパネル「制御対象の集合と重み」：パラメータ 2 つまでの倍率の範囲と最大値までのむだ時間から制御対象の集合を作り，集合のゲインを公称のものに重ね，相対（乗法的）または加法的な誤差とその最大値，重み W_I(s) = (τs + r₀)/((τ/r∞)s + 1)（加法的な誤差には |W_I G|）を描く。重みが集合を覆うかを示し，重みを集合に合わせるボタンを加えた。',
    ],
  },
  {
    v: '0.4.0',
    d: '2026-12-24',
    en: [
      'The panel Norms and singular values: the singular values over frequency of G, L, S, T or KS, its H∞ norm with its frequency (and the largest value on the grid of the plot), its H2 norm, the singular value decomposition at a chosen frequency ω₀ with the principal directions, the condition number, and for two inputs the gain in an input direction θ.',
      'A 2 × 2 example plant, the distillation column; a multivariable plant is controlled by the same PID controller (or weights) on each channel, and its step responses show every output.',
    ],
    ja: [
      'パネル「ノルムと特異値」：G・L・S・T・KS の特異値の周波数応答，H∞ ノルムとその周波数（と図の周波数での最大値），H2 ノルム，指定した周波数 ω₀ での特異値分解と主方向，条件数，2 入力のときは入力の方向 θ のゲイン。',
      '2 × 2 の例「蒸留塔」を加えた。多入出力の制御対象は各チャンネルに同じ PID 制御器（または重み）をつけて制御し，ステップ応答にはすべての出力を描く。',
    ],
  },
  {
    v: '0.3.1',
    d: '2026-12-24',
    en: ['Fix: the Nyquist plot is drawn on a finer grid, so that its loop near a resonance is smooth.'],
    ja: ['修正：ナイキスト線図を細かい周波数で描き，共振の近くのループが滑らかになるようにした。'],
  },
  {
    v: '0.3.0',
    d: '2026-12-24',
    en: [
      'The panel Bode diagram of the open loop: the gains of G, K and L and, below, the phase of L with the gain crossover.',
      'The panel Nyquist plot: L(jω) for positive and negative ω, the point −1, the unit circle and the circle of the vector margin.',
      'The results give the gain margin, the phase margin and the vector margin 1/‖S‖∞, with their frequencies.',
    ],
    ja: [
      'パネル「開ループのボード線図」：G・K・L のゲインと，その下に L の位相とゲイン交差。',
      'パネル「ナイキスト線図」：正と負の ω の L(jω)，点 −1，単位円，ベクトル余裕の円。',
      '結果にゲイン余裕・位相余裕・ベクトル余裕 1/‖S‖∞ とその周波数を示すようにした。',
    ],
  },
  {
    v: '0.2.0',
    d: '2026-12-24',
    en: [
      'Vary a parameter of the plant (Simulation): the plant with one parameter multiplied by each factor, with the controller of the nominal plant; their step responses and |S| are drawn over the nominal ones, and the results list whether each closed loop is stable.',
      'The results list the closed-loop poles.',
      'The step responses are sampled finely enough for the fastest oscillation of the closed loops.',
    ],
    ja: [
      '制御対象のパラメータを変える（シミュレーション）：1 つのパラメータを各倍率で変えた制御対象に，公称の制御対象の制御器をつなぐ。ステップ応答と |S| を公称のものに重ねて描き，結果に各閉ループが安定かを示す。',
      '結果に閉ループ極を示すようにした。',
      'ステップ応答のサンプル数を，閉ループの最も速い振動に合わせて決めるようにした。',
    ],
  },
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
