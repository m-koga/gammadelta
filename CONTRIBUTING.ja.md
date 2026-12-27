# GammaDelta への貢献

[English](CONTRIBUTING.md) | 日本語

関心を持っていただきありがとうございます。不具合の報告、マニュアルや翻訳の修正、改良の提案を、GitHub の Issue とプルリクエストで歓迎します。

## 準備

- Node.js 22.18 以降（ビルドに Node.js 組み込みの型の除去機能を使います）。その後 `npm ci`。
- ブラウザのテストは Chromium を使います：`npx playwright install chromium`。インストール済みの Chrome を使うときは `CHROME_PATH` を設定します。
- テストの参照値を作り直すときだけ：`control` と `slycot` の入った Python 3（`pip install control slycot`）。

## ビルドとテスト

```
npm run build      # src/ から index.html を作る
npm test           # ビルド、型チェック、単体テスト
npm run test:ui    # ブラウザのテスト（Playwright）
npm run format     # TypeScript のファイルを整形（CI は npm run format:check で確かめる）
npm run docs       # MODULES.md と CITATION.cff を作り直す
npm run manual     # 利用者マニュアルの自動で作る部分を作り直す（-- --shots：スクリーンショットも）
npm run accuracy   # 結果を python-control・SLICOT・解析解と比べる（ACCURACY.md の表）
npm run performance  # Chrome で時間を測る（PERFORMANCE.md の表）
npm run shared     # LambdaPhi と共有するファイルのうち ../lambdaphi と違うもの
```

`npm test`、`npm run test:ui`、`npm run check`、`npm run format:check` がすべて通る必要があります。GitHub Actions がプルリクエストのたびに実行します。テストのファイルとソースファイルはすべて README.ja.md に一覧があります。

## 決まりごと

- **生成物ではなくソースを編集する。** `index.html`、`MODULES.md`、`CITATION.cff`、`docs/manual/*.md` の自動で作る部分はビルドが書きます。マージの衝突を解いた後も含めて、作り直してください（`npm run build`、`npm run docs`、`npm run manual`）。PNG のアイコンは `npm run icon` が `src/icon.svg` から作ります。
- **版と更新履歴。** アプリを変えるたびに、`src/ts/010-changelog.ts` の `CHANGELOG` の先頭に新しい版を書きます（セマンティック バージョニング：新機能は 2 番目の数、修正や言葉の変更は 3 番目）。英語（`en`）と日本語（`ja`）の項目は同じ数・同じ順にします。
- **言語。** UI の文字列、コードのコメント、テストの名前は英語で書きます。UI の文字列は `src/i18n.json` で日本語に訳します（すべての文字列に訳があり、使わない項目がないことを `tests/structure.test.ts` が確かめます）。利用者マニュアルはページのすべての言語で書きます（`docs/manual/manual.<lang>.md`。画面の名前はその言語のもの。`tests/manual.test.ts`）。マニュアルを変えるときはすべての言語で変え、スクリーンショットは `npm run manual -- --shots` で撮り直します。README、SPEC、ACCURACY、PERFORMANCE、CONTRIBUTING は英語と日本語があります。両方を更新してください。
- **拡張。** 新しい例の制御対象、制御器の種類、パネル、設定の区画、目標値・外乱の種類、自己採点の演習、設計課題、書き出し、言語は、それぞれの表の 1 項目です（README の「拡張」）。その後、名前の訳を足し、すべての言語のマニュアルに説明を書き、SPEC と README を両方の言語で更新します。足りないものは型チェックとテストが示します（`tests/kinds.test.ts`、`tests/panels.test.ts`、`tests/structure.test.ts`、`tests/manual.test.ts`）。
- **仕様と計画。** `SPEC.md`・`SPEC.ja.md` に書かれている動作が変わるときは、両方を更新します。計画と進み具合は `PLAN.md` にあります。
- **教科書。** 教科書『動かしてわかるロバスト制御』（`m-koga/gammadelta-textbook`）は、グローバルの `S`、`loadScenarioFromURL`、`<meta name="version">`、`src/ts/015-languages.ts` の言語、リンクのシナリオ `#lang=…&s=…`（`src/ts/080-scenario.ts`）、`npm run core` の計算の層（その公開 API `scripts/core-api.ts`）を使います。断りなしに変えないでください。
- **再利用。** 同じ名前を 2 つのファイルから export しません。ほかのページが使う名前は公開 API（`scripts/core-api.ts`）に入れます。2 度書いたコードは 1 つの関数にします（`tests/structure.test.ts`）。`SHARED`（`scripts/shared.ts`）のファイルは LambdaPhi と同じファイルです。同じままになるように変え（GammaDelta に固有のことは `scripts/app.ts` へ）、`npm run shared -- --copy` で写します（[REUSE.md](REUSE.md)）。
- **計算の層が計算し、ページが表示する。** `src/ts` の 400 未満のファイルはページに触れません。パネルが表示する数はそこで計算し（単体テストつき）、パネルの表示が描きます。
- **ファイルと関数の長さ。** `src/ts` のファイルは 1 つの話題を扱い、題名にそれを書きます。番号は層を表します（README の「スクリプトの構成」）。新しいファイルは層の中の空いた番号にし、番号の小さいファイルからだけ import します。1 ファイル 600 行、1 関数 80 行、import 14 ファイル、export 16 個まで、export はすべてファイルの外で使います（`tests/modules.test.ts`）。長くなったら名前を付けた部分に分けます。
- **数値精度。** 計算を変えても `tests/core.test.ts`、`tests/accuracy.test.ts`、`tests/hinf.test.ts` が通るようにします。結果が変わったら `npm run accuracy` を実行し、`ACCURACY.md` と `ACCURACY.ja.md` の表を更新します。
- **時間効率。** 計算や描画を変えても `tests/timing.test.ts` が通るようにします。時間が目立って変わったら `npm run performance` を実行し、`PERFORMANCE.md` と `PERFORMANCE.ja.md` の表を更新します。
- **ライセンスの行。** 新しいソースファイルは `SPDX-License-Identifier: Apache-2.0` と `Copyright 2026 Masanobu Koga` の 2 行のコメントで始めます（`tests/structure.test.ts`）。

## 保守

- **依存するもの。** Dependabot（`.github/dependabot.yml`）が、開発のツール（npm）や GitHub Actions に新しい版が出ると、週に 1 度プルリクエストを作ります。マイナーとパッチの更新はまとめて来ます。テストが通ればマージしてください。
- **カバレッジ。** `npm run coverage` で、単体テストとブラウザのテストが実行するコードを測ります（一度も実行しない関数は `coverage/uncovered.txt`、行は `coverage/uncovered-lines.txt`）。新しいコードはテストで実行されるようにしてください。
- **リリース**は、メンテナーが版のタグを push して行います（README.ja.md の「版の管理と更新履歴」）。

## 貢献のライセンス

GammaDelta は Apache License 2.0（[LICENSE](LICENSE)）で公開しています。特に断らない限り、提出された貢献も同じ条件で許諾されたものとします（ライセンスの第 5 条）。

## メンテナー向け

`CLAUDE.md` と `.claude/` は、メンテナーが使う AI のコーディング支援のための手順です。貢献する方は気にしなくてかまいません。
