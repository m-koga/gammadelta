---
name: gammadelta-dev
description: Use when changing, testing or releasing the GammaDelta (Robust Control Simulator) web app (GitHub m-koga/gammadelta): features, UI, refactors, tests, version bump and republish. This copy in the repository is the authoritative one.
---

# GammaDelta（ロバスト制御シミュレーター）の開発

> **開発者（メンテナー）用。** Claude Code がこのリポジトリで作業するときに読む手順書（日本語）。LambdaPhi の手順書（`m-koga/lambdaphi` の `.claude/skills/lambdaphi-dev/SKILL.md`）と同じ考え方。

- リポジトリ：`m-koga/gammadelta`（公開。作業場所 `/home/claude/gammadelta`）。教科書は `m-koga/gammadelta-textbook`（非公開）。
- 公開先：アーティファクト slug `9b3075d0-84ca-44ed-bfc8-39d36c05968b`（このアカウントの持ち物。組織への共有は開発者が claude.ai で行う）。その後 GitHub Pages。
- アーティファクトの中ではアドレスの `#lang=…&s=…` が使えない（ビューアーの制限）。リンクを試すのは手元か GitHub Pages で行う。
- 返答はすべて日本語。UI の文字列・コメント・テスト名は英語。

## 0. 準備

1. `npm ci`（Node ≥ 22.18）。ブラウザのテストは `/usr/bin/google-chrome` を使う。参照値を作り直すときだけ Python の `control` と `slycot`（`pip install --break-system-packages control slycot`）。
2. `git status` が空であることを確かめてから `git pull --rebase`。最新の版番号は `src/ts/010-changelog.ts` の先頭で確かめる。
3. 前回の push の CI を確かめる：`gh run list -L 3`。失敗していたら先に直す。

## 1. 構成

- `src/index.html`（`@@VERSION@@`、`@@COPYRIGHT@@`、`@@ICON@@`、`@@ICON_URI@@`、`/*@@CSS@@*/`、`//@@JS@@`）、`src/icon.svg`、`src/css/NNN-*.css`、`src/i18n.json`（英語をキーにした辞書）、`src/ts/NNN-*.ts`。
- `src/ts` は ES モジュール。`scripts/build.ts` が esbuild でファイル名の順に 1 つのスクリプトにまとめ、`index.html` を作る。各ファイルは番号の小さいファイルだけを import する（`tests/structure.test.ts`）。
  - 計算の層（400 未満、ページに触れない）：010 更新履歴、015 言語、020 翻訳 `T()`、030 行列（LambdaPhi と同じファイル）、040 数と行列の構文解析（LambdaPhi と同じファイル）、041 s の式の伝達関数、031 複素行列、032 特異値分解、033 リアプノフ・リカッチ、034 状態空間・LFT・S と T、035 H∞・H2 ノルム、036 H∞ 設計と混合感度の一般化プラント、037 H∞ ループ整形、038 平衡化打ち切り、039 ハリトノフ、050 例の制御対象・PID・重み `MODELS`、051 入力した制御対象と設定の制御対象 `plantSys()`、056 信号の種類、057 パネルの表 `PANELS`（表示する図のグループか解析・設計の話題 `ANALYSIS_TOPICS`、初めに表示するもの）、058 パネルの配置（行、高さ、設定パネルの下。LambdaPhi の 115・121 と同じ）、059 設定の種類（制御器、区画、ノルムの系、設計課題）、060 設定 `S`（`panels`、表示する区画 `card`）、061 保存・リンクの設定の読み込み `readState()`、070 ステップ応答、072 目標値・外乱・ノイズと閉ループの応答 `loopResponse()`、080 シナリオとリンク、082 設定の制御器 `controllerOf()`（低次元化と前置補償器も）、083 ノルムと特異値、084〜089 解析、090 結果 `analyze()`、091 伝達関数、092 設計課題、093 一般化プラント。単体テストはこれらを直接 import する。`npm run core` がこれらを `GammaDeltaCore`（`core/`）にまとめる。
  - 094 ブロック線図の部分と描画の道具、095 書き出すファイルの文、096 制御器の図、097 一般化プラントの図、098 制御系の図 `diagramOf()`（どれも SVG の文字列）。
  - ページの層（LambdaPhi と同じ作り）：400 要素・翻訳の適用・`hooks`・別ウィンドウの文書、401 フック（`viewsChanged`、`languageChanged`）、405 メニュー（`dropdown`、`fitMenubar`）、406 別ウィンドウの記録、408 パネルの登録（`addView` に描画 `draw`、パネル内の入力の値の書き込み `build`、そのイベント `init`。`drawViews`・`buildViews`・`initViews`）、410 図（canvas）、412 パネルの部品（空の図、描いた後の計算 `later`・段階の計算 `stepLater`）、419 設定の入力（`SETTING_FIELDS` の道筋で：`fieldNumber` ほか、`options`・`onChange`）、420 設定パネルの組み立て、422 設定パネルのイベント、424 系の設定（区画を 1 つずつ）、423〜449 パネルの描画（ファイルの末尾で `addView` する）、440 `update()`（`drawViews` で全パネルを描く）、448 書き出し、450 ファイル、460 言語、480 利用者マニュアル（`docs/manual/manual.<lang>.md` をビルドが HTML にする）、482 更新履歴、487 ドラッグ中のパネルの行き先とその印、488〜490 パネルの取っ手と配置、492 パネルのメニューと演習、494 別ウィンドウ、990 起動（`loadScenarioFromURL`）。
  - パネルが示す値は計算の層（400 未満）の関数で計算し、テストを書く（例：`muPanel`、`lmiDesignSteps`、`ltrCurves`、`sdController`、`weightsOf`。`tests/panel-computations.test.ts`）。ページは描くだけで、050 未満の道具（行列・系・ノルム・H∞・LMI・μ のソルバー）から取るのは型、`040` の `asError`、`042` の数の書き方だけ（`tests/structure.test.ts`）。
- パネルを足すときは `PANELS`（057）に 1 項目、`src/index.html` に `<section class="panel card" id="panel-<id>">`、描画ファイル（423〜449 のどれか、または新しいファイル）の末尾に `addView('<id>', { draw: (r, st) => …, build, init })` を書く（パネル内に入力があれば、値を S から書く `build` と、変更を S に入れる `init`。設定の入力は道筋を渡して `419` の `fieldNumber`・`fieldSelect`・`fieldOptions`・`fieldCheck`・`fieldList`・`fieldItem` を使い、範囲・選択肢と名前は `SETTING_FIELDS` から取る。設定でない入力は `options`・`onChange`）。440・420・422 は変えない。3 つが揃っていることは `tests/panels.test.ts` とブラウザのテストの `missingViews()` が確かめる。
- モジュールの決まり（`tests/modules.test.ts`、LambdaPhi と同じ）：1 ファイル 600 行・1 関数 80 行まで、import するファイル 14 個・export する名前 16 個まで（テストに理由を書いたファイルを除く）、export はすべてファイルの外で使う、同じ名前を 2 つのファイルから export しない（ページの起動が止まる）。超えそうなら話題ごとに名前のある部分へ分ける。`MODULES.md`（`npm run docs`）がモジュールの地図。網羅率は `npm run coverage`（単体テストとブラウザのテスト。実行されない行は `coverage/uncovered-lines.txt`）。
- 設定を足すときは、`State` の欄と既定値（060）、`SETTING_FIELDS`（061）にその種類と範囲（数・整数・オン/オフ・選択肢・名前・テキスト）を 1 項目。保存した設定とリンクの読み込みはこの表から、選択肢はその値と英語の名前の表（`choice({ … })`、名前の前に `// T:`）、数のリストは `list(…)`。ページの入力は `fieldNumber`・`fieldSelect`・`fieldCheck`・`fieldList`・`fieldItem` と選択肢の `fieldOptions`（419）に道筋を渡し、範囲・選択肢・名前を同じ項目から取る（範囲や選択肢を 2 か所に書かない）。制御対象ごとの表のような値だけは `SPECIAL_SETTINGS` として 061 で個別に読む。`tests/settings-read.test.ts` が全設定に項目があることを確かめる。
- 制御器の種類を足すときは `CONTROLLERS`（059）に 1 項目（名前、ブロック線図での短い名前、使う設定の欄：`pid`・`shape`・`w1`・`gamma`・`weights`）、その設計を 082 の `DESIGNS`（型が求める）に足す。新しいパラメータは 050 と設定パネル、新しい形のブロック線図は 096。`tests/kinds.test.ts` が全種類を全例で確かめる。
- 例の制御対象を足すときは `MODELS`（050）に 1 項目を足し、名前とパラメータ名の訳を `src/i18n.json` に足す。表に置いて後で `T()` に渡す文字列は、その前の行に `// T: …` と書く（`tests/structure.test.ts` が辞書と照らす）。
- 数値の計算を変えたら、解析解か参照値（`tests/reference/values.json`、`npm run reference`）と比べるテストを足し、`npm run accuracy`（`-- --lang=ja`）の表を `ACCURACY.md`・`ACCURACY.ja.md` に写す。計算や描画の時間が変わる変更では `npm run performance`（`-- --lang=ja`、約 1 分）の表を `PERFORMANCE.md`・`PERFORMANCE.ja.md` に写す。

## 2. 進め方

1. 今のコードを読む。表に足せるものは表に足す。
2. 画面で確かめる：Playwright の一時スクリプト（`*.tmp.mjs`）でスクリーンショットを撮り、Read で見る。終わったら消す。
3. テスト：単体 `tests/*.test.ts`、ブラウザ `ui/*.spec.ts`（共通の準備と道具は `ui/fixtures.ts` の `test`・`expect`・`open`・`card`・`panel`・`drag`。ページのエラーで失敗する）。新しい機能には、網羅率（`npm run coverage`）が下がらないようテストを足す。
4. 版番号を上げ、更新履歴（en と ja を同じ数・同じ順）を `src/ts/010-changelog.ts` の先頭に書く。README（英語・日本語）を更新する。仕様が変わるなら `SPEC.md`・`SPEC.ja.md` も。`PLAN.md` の進み具合を更新する。

## 3. 公開の手順

```bash
npm run format
npm run docs          # MODULES.md, CITATION.cff
npm run manual        # the generated blocks of docs/manual/*.md (the change log is one of them)
npm run build         # again after the manual: the page holds the manual (CI's npm run check fails otherwise)
npm test              # build + typecheck + unit tests
npm run test:ui       # Playwright
npm run check
npm run format:check
git add -A && git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "vX.Y.Z: <summary>

Co-Authored-By: Claude <model> <noreply@anthropic.com>"
git pull --rebase
git -c push.negotiate=true push origin main
```

- コミットの帰属行は `Co-Authored-By: Claude …` の 1 行だけ。`Claude-Session:` 行は入れない。
- その後、アーティファクトを更新する：`publish_files`（slug `9b3075d0-84ca-44ed-bfc8-39d36c05968b`、files `[{as:'index.html', path:'/home/claude/gammadelta/index.html'}]`、base_version は `get_artifact` で得た公開中の版、共有中なら shared_live、label `vX.Y.Z`）。公開中の版が別のアカウントの更新で変わっていないかは、`list_files` の sha256 を `git show <前の版のコミット>:index.html | sha256sum` と比べて確かめる。
- 別のアカウントから作業していて、`get_artifact` が見つからないと答えるか `publish_files` が所有者専用として拒まれたときは、回避しない：push までで止め、「GitHub には vX.Y.Z を push 済み。アーティファクトの更新は所有者のアカウントで行う必要がある」と報告する（SigmaOmega の手順書の「所有者専用」の項と同じ）。新しいアーティファクトを勝手に作らない。
- タグは開発者が手で作る。`vX.Y.Z` のタグが push されると `.github/workflows/release.yml` が GitHub のリリース（`index.html`、コア、サイトの zip、説明は更新履歴から）を作り、Pages の公開元が GitHub Actions なら GitHub Pages にも置く。タグの版が更新履歴の最新でないと失敗する。リリースの後は `gh api "repos/m-koga/gammadelta/actions/runs?per_page=3"` で結果を確かめる。
- アイコン（`src/icon.svg`）を変えたら `npm run icon` で PNG を作り直してから `npm run build`。

## 4. 報告

日本語で簡潔に：何が変わったか（版、テストの結果、公開の結果）、使い方、見つけて直した不具合。
