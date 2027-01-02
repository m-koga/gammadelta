// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Time efficiency of GammaDelta (see PERFORMANCE.md): measures in a real browser how long the page takes to start, to
// compute and draw everything again after a change (update), how long the panels that compute after the page is
// drawn take to show their results, and to change the language, for typical and for the heaviest settings, at the normal speed of this computer and with the processor slowed down 4 times (like a slower
// laptop or a phone); and, in Node, how long the computation alone (analyze) takes. Prints the tables of
// PERFORMANCE.md (or, with --lang=ja, of PERFORMANCE.ja.md) as Markdown. Made as LambdaPhi's scripts/performance.ts.
// Usage: npm run performance [-- --lang=ja]   (about ten minutes)
// Uses CHROME_PATH, or /usr/bin/google-chrome. The web fonts are not loaded, so the network is not measured.
import type { Page } from '@playwright/test';
import { launchBrowser } from './browser.ts';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { defaultState, designOf } from '../src/ts/060-state.ts';
import { readState } from '../src/ts/061-read-state.ts';
import { analyze } from '../src/ts/090-analysis.ts';

const ja = process.argv.includes('--lang=ja');
const tr = (en: string, j: string) => (ja ? j : en);
const root = path.resolve(import.meta.dirname, '..');
const PAGE = 'file://' + path.join(root, 'index.html');
const SLOW = 4;
const RUNS = 7;

/** A case: its name and the settings, as a scenario of a link (every panel shown unless `first`) */
export interface Case {
  name: string;
  ja: string;
  s: Record<string, unknown>;
  first?: boolean;
}
const UNC = { on: true, mode: 'mult', ranges: [{ key: 'JL', lo: 0.5, hi: 2 }], n: 5 };
const PID = designOf({ ...defaultState(), ctrl: 'pid' }, 'PID');
const SHAPE = designOf({ ...defaultState(), ctrl: 'hinfls' }, 'H∞ loop shaping');
export const CASES: Case[] = [
  {
    name: 'Start-up settings (two-inertia system, H∞ mixed sensitivity), the first panels',
    ja: '起動時の設定（2 慣性系，H∞ 混合感度），初めの区画',
    s: {},
    first: true,
  },
  { name: 'Start-up settings, every panel', ja: '起動時の設定，すべての区画', s: {} },
  { name: 'Two-inertia system, PID controller', ja: '2 慣性系，PID 制御器', s: { ctrl: 'pid' } },
  { name: 'Two-inertia system, H∞ loop shaping', ja: '2 慣性系，H∞ ループ整形', s: { ctrl: 'hinfls' } },
  {
    name: 'Set of plants (5 values of J_L) and robust stability',
    ja: '制御対象の集合（J_L の 5 個の値）とロバスト安定',
    s: { unc: UNC, vary: { on: true, key: 'JL', factors: [0.5, 2] } },
  },
  {
    name: 'Comparison with two designs (PID, H∞ loop shaping)',
    ja: '2 つの設計（PID，H∞ ループ整形）との比較',
    s: { compare: { items: [PID, SHAPE], sat: 0 } },
  },
  {
    name: 'Controller reduced to 3 states and implemented digitally (T = 5 ms)',
    ja: '制御器を 3 状態に低次元化し，ディジタルで実装（T = 5 ms）',
    s: { red: { order: 3 }, disc: { Ts: 0.005, method: 'tustin' } },
  },
  {
    name: 'Four-tank system (2 inputs, 2 outputs), H∞ mixed sensitivity',
    ja: '4 タンク系（2 入力，2 出力），H∞ 混合感度',
    s: { plant: 'fourtank', tEnd: 200 },
  },
];

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const ms = (x: number) => (x < 10 ? x.toFixed(1) : x.toFixed(0));
const stateOf = (k: Case) => readState({ ...k.s, panels: k.first ? undefined : 'all' });

async function openPage(rate = 1): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  // no web fonts: the network is not measured
  await page.route(/^https?:/, r => r.abort());
  if (rate !== 1) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  }
  return page;
}
const ready = (page: Page) =>
  page.waitForFunction(() => (globalThis as unknown as { lastResult: unknown }).lastResult !== null);

/** The time from the start of the navigation to the first drawing (the first results and the next frame) */
async function startup(rate: number): Promise<number> {
  const times: number[] = [];
  for (let i = 0; i < 5; i++) {
    const page = await openPage(rate);
    const t0 = Date.now();
    await page.goto(`${PAGE}#lang=ja`);
    await ready(page);
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => r(null))));
    times.push(Date.now() - t0);
    await page.close();
  }
  return median(times);
}

// the settings of a case put in the page (as a link opens them) and drawn
async function setCase(page: Page, k: Case) {
  await page.evaluate(st => {
    const g = globalThis as unknown as {
      setState: (st: unknown) => void;
      buildSettings: () => void;
      update: () => void;
    };
    g.setState(st);
    g.buildSettings();
    g.update();
  }, stateOf(k));
  const ok = await page.evaluate(() => {
    const r = (globalThis as unknown as { lastResult: { error?: string } | null }).lastResult;
    return !!r && !r.error;
  });
  if (!ok) throw new Error(`the settings of "${k.name}" have an error`);
}
/** Waits until the computations of the panels in workers are over (the page draws their results), so that the times
 *  measured next are those of the page alone: the workers use other processors, but on a computer with two of them
 *  they slow the page down while they run */
async function settled(page: Page) {
  await page.waitForFunction(
    () => {
      const g = globalThis as unknown as { workBusy: () => number };
      return g.workBusy() === 0 && !document.querySelector('.work-stop');
    },
    null,
    { timeout: 120000, polling: 100 },
  );
  await page.waitForTimeout(300);
}
/** The time of update(): everything computed and drawn, with the style and the layout of the page brought up to date
 *  (median of RUNS; between two runs the page waits for a frame) */
async function updateTime(page: Page): Promise<number> {
  return page.evaluate(async runs => {
    const g = globalThis as unknown as { update: () => void },
      times: number[] = [];
    for (let i = 0; i < runs; i++) {
      await new Promise(r => requestAnimationFrame(() => r(null)));
      const t = performance.now();
      g.update();
      void document.body.offsetHeight;
      times.push(performance.now() - t);
    }
    return times.sort((a, b) => a - b)[Math.floor(runs / 2)];
  }, RUNS);
}
/** The time of a change of the language (to English and back), with the style and the layout brought up to date */
async function languageTime(page: Page): Promise<number> {
  const times: number[] = [];
  for (const l of ['en', 'ja', 'en', 'ja', 'en']) {
    const t = await page.evaluate(async lang => {
      await new Promise(r => requestAnimationFrame(() => r(null)));
      const sel = document.getElementById('langSel') as HTMLSelectElement,
        t0 = performance.now();
      sel.value = lang;
      sel.dispatchEvent(new Event('change'));
      void document.body.offsetHeight;
      return performance.now() - t0;
    }, l);
    times.push(t);
  }
  return median(times);
}
/** The computation alone in Node: analyze() of the settings, median of RUNS, in ms */
export function computeTime(k: Case): number {
  const st = stateOf(k),
    times: number[] = [];
  // two runs first, not counted: the code compiled by the engine
  for (let i = -2; i < RUNS; i++) {
    const t = performance.now();
    analyze(st);
    if (i >= 0) times.push(performance.now() - t);
  }
  return median(times);
}

// the rows of the table of update: each case at both speeds, with the computation alone in Node
async function updateRows(): Promise<string[][]> {
  const rows: string[][] = [];
  for (const k of CASES) {
    const a = await openPage(1),
      b = await openPage(SLOW);
    for (const p of [a, b]) {
      await p.goto(`${PAGE}#lang=ja`);
      await ready(p);
      await setCase(p, k);
    }
    for (const p of [a, b]) await settled(p);
    rows.push([
      ja ? k.ja : k.name,
      `${ms(computeTime(k))} ms`,
      `${ms(await updateTime(a))} ms`,
      `${ms(await updateTime(b))} ms`,
    ]);
    await a.close();
    await b.close();
  }
  return rows;
}

/** The panels that compute their results after the page is drawn, in workers (μ, the LMIs, the margins of LQG, LPV,
 *  the reduced controllers): each shows "Computing…" and the button Stop first, then its result */
const LATER: { id: string; en: string; ja: string }[] = [
  {
    id: 'mu',
    en: 'Structured singular value μ (μ over frequency, the margin k_m)',
    ja: '構造化特異値 μ（周波数ごとの μ，余裕 k_m）',
  },
  { id: 'lqg', en: 'LQG and LTR (the margins k_m of three controllers)', ja: 'LQG と LTR（3 つの制御器の余裕 k_m）' },
  { id: 'lmides', en: 'Design with LMIs', ja: 'LMI による設計' },
  { id: 'lpv', en: 'Gain scheduling and LPV', ja: 'ゲインスケジューリングと LPV' },
  {
    id: 'lmian',
    en: 'Analysis with LMIs (norms, quadratic stability of the box)',
    ja: 'LMI による解析（ノルム，箱の 2 次安定）',
  },
  { id: 'kred', en: 'Controller reduction (μ of every order)', ja: '制御器の低次元化（すべての次数の μ）' },
];
/** The time from the change that shows a panel to its result (the computations run in workers: done when the panel
 *  has shown no button Stop for 0.5 s), and the longest task of the page meanwhile (its answer to the user: the
 *  drawing and what the page itself computes); a fresh page for each, so that nothing is kept */
async function doneTime(id: string): Promise<{ t: number; longest: number }> {
  const page = await openPage(1);
  await page.goto(`${PAGE}#lang=ja`);
  await ready(page);
  await page.waitForTimeout(500);
  const t = await page.evaluate(async id => {
    const g = globalThis as unknown as {
      setState: (st: unknown) => void;
      readState: (s: unknown) => unknown;
      buildSettings: () => void;
      update: () => void;
    };
    let longest = 0;
    const obs = new PerformanceObserver(l => {
      for (const e of l.getEntries()) longest = Math.max(longest, e.duration);
    });
    obs.observe({ type: 'longtask' });
    await new Promise(r => requestAnimationFrame(() => r(null)));
    const t0 = performance.now();
    g.setState(g.readState({ panels: [id] }));
    g.buildSettings();
    g.update();
    void document.body.offsetHeight;
    let done = performance.now();
    for (;;) {
      await new Promise(r => setTimeout(r, 25));
      if (document.querySelector(`#panel-${id} .work-stop`)) done = 0;
      else if (!done) done = performance.now();
      else if (performance.now() - done > 500) break;
    }
    obs.disconnect();
    return { t: done - t0, longest };
  }, id);
  await page.close();
  return t;
}

// the panels computed after the drawing: the median of three runs each
async function laterRows() {
  const rows: string[][] = [];
  for (const p of LATER) {
    const ts = [await doneTime(p.id), await doneTime(p.id), await doneTime(p.id)];
    rows.push([ja ? p.ja : p.en, `${ms(median(ts.map(x => x.t)))} ms`, `${ms(median(ts.map(x => x.longest)))} ms`]);
  }
  return rows;
}

// a page at a speed with the settings of every panel shown (CASES[1]), once its workers are idle
async function casePage(speed: number): Promise<Page> {
  const p = await openPage(speed);
  await p.goto(`${PAGE}#lang=ja`);
  await ready(p);
  await setCase(p, CASES[1]);
  await settled(p);
  return p;
}

let browser: Awaited<ReturnType<typeof launchBrowser>>;
async function main() {
  browser = await launchBrowser();
  const out: string[] = [];
  const table = (title: string, head: string[], rows: string[][]) => {
    out.push(`### ${title}`, '', `| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`);
    for (const r of rows) out.push(`| ${r.join(' | ')} |`);
    out.push('');
  };
  // the download
  const html = fs.readFileSync(path.join(root, 'index.html'));
  const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`;
  table(
    tr(
      'Download size of the page (index.html, everything in one file)',
      'ページのダウンロードの大きさ（index.html，すべて 1 つのファイル）',
    ),
    [tr('Form', '形'), tr('Size', '大きさ')],
    [
      [tr('As it is', 'そのまま'), kb(html.length)],
      ['gzip', kb(zlib.gzipSync(html, { level: 9 }).length)],
      ['Brotli', kb(zlib.brotliCompressSync(html).length)],
    ],
  );
  // the start-up
  const s1 = await startup(1),
    s4 = await startup(SLOW);
  table(
    tr('Start-up (without the network): to the first drawing', '起動（ネットワークを除く）：最初の描画まで'),
    [tr('This computer', 'この計算機'), tr(`Processor ${SLOW}× slower`, `処理速度 ${SLOW} 分の 1`)],
    [[`${ms(s1)} ms`, `${ms(s4)} ms`]],
  );
  // update, by case, at both speeds; the computation alone in Node
  const rows = await updateRows();
  table(
    tr(
      'Computing and drawing everything again after a change (update)',
      '変更のあとにすべてを計算して描き直す時間（update）',
    ),
    [
      tr('Settings', '設定'),
      tr('Computation alone (Node)', '計算だけ（Node）'),
      tr('update, this computer', 'update，この計算機'),
      tr(`update, processor ${SLOW}× slower`, `update，処理速度 ${SLOW} 分の 1`),
    ],
    rows,
  );
  table(
    tr(
      'Panels computed after the page is drawn: from the change to the result shown (this computer)',
      '描いた後に計算する区画：変更から結果が出るまで（この計算機）',
    ),
    [
      tr('Panel (shown alone)', '区画（それだけを表示）'),
      tr('Time to the result (in a worker)', '結果までの時間（ワーカーで計算）'),
      tr('Longest task of the page meanwhile', 'その間のページの最長のタスク'),
    ],
    await laterRows(),
  );
  // the language
  const [la, lb] = await Promise.all([casePage(1), casePage(SLOW)]);
  table(
    tr('Changing the language (every panel shown)', '言語の切り替え（すべての区画を表示）'),
    [tr('This computer', 'この計算機'), tr(`Processor ${SLOW}× slower`, `処理速度 ${SLOW} 分の 1`)],
    [[`${ms(await languageTime(la))} ms`, `${ms(await languageTime(lb))} ms`]],
  );
  out.push(
    tr(
      `Measured on ${os.cpus()[0]?.model ?? 'this computer'} (${os.cpus().length} cores), Chrome ${browser.version()}.`,
      `${os.cpus()[0]?.model ?? 'この計算機'}（${os.cpus().length} コア），Chrome ${browser.version()} で測った。`,
    ),
  );
  await browser.close();
  console.log(out.join('\n'));
}
// run when called as a script (the test imports the cases and computeTime only)
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
