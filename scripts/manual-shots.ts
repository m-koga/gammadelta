// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The screenshots of the user manual, docs/manual/img/<name>.<lang>.png: each opens the page in the language with a
// scenario (the settings of a state, as a link of the textbook opens them) and takes the part of the page named
// (npm run manual -- --shots; needs index.html built).
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './browser.ts';
import { MANUAL_DIR, MANUAL_LANGS } from './manual-paths.ts';

const PAGE = 'file://' + path.join(import.meta.dirname, '..', 'index.html');

// the two-inertia system with its load inertia between half and twice its value, and a PI controller
const PI = { ctrl: 'pid', pid: { kp: 0.2, ki: 1, kd: 0, tau: 0.001 } };
const SET = { ...PI, unc: { on: true, mode: 'mult', ranges: [{ key: 'JL', lo: 0.5, hi: 2 }], n: 5, delay: 0 } };
const SPEC = { os: 20, ts: 1.2, umax: 0.4, np: true, rs: false, rp: false, set: true };
// weights of mixed sensitivity that keep every plant of the set stable
const MIX = { wb: 5, M: 2, A: 0.01, wt: 20, MT: 10, AT: 0.01, wu: 1 };
const HLS = { ...SET, ctrl: 'hinfls', shape: { k: 0.3, wi: 1 }, tEnd: 2, spec: SPEC };

/** The shots: the settings (fields of S; fit: the weight W_I fitted to the set first), the buttons pressed then, the
 *  panels shown (none: those of the settings) and the element taken (none: the top of the page) */
export const MANUAL_SHOTS: {
  name: string;
  state: Record<string, unknown>;
  fit?: boolean;
  click?: string[];
  panels?: string[];
  target?: string;
}[] = [
  { name: 'overview', state: {} },
  { name: 'set', state: SET, fit: true, panels: ['unc'], target: '#panel-unc' },
  { name: 'genplant', state: { ...SET, ctrl: 'mixsyn', block: { mode: 'plant' } }, fit: true, target: '#panel-block' },
  { name: 'robust', state: HLS, fit: true, panels: ['robust'], target: '#panel-robust' },
  { name: 'mix', state: { ...SET, ctrl: 'mixsyn', w: MIX, tEnd: 2 }, fit: true, panels: ['mix'], target: '#panel-mix' },
  { name: 'hls', state: HLS, fit: true, panels: ['hls'], target: '#panel-hls' },
  {
    name: 'compare',
    state: {
      ...HLS,
      compare: {
        items: [
          { name: 'PI', ...PI },
          { name: 'H∞ MS', ctrl: 'mixsyn', w: MIX },
          { name: 'H∞ LS', ctrl: 'hinfls', shape: { k: 0.3, wi: 1 } },
        ],
        sat: 0,
      },
    },
    fit: true,
    panels: ['compare'],
    target: '#panel-compare',
  },
  {
    name: 'quiz',
    state: { quiz: { kind: 'smallgain', n: 1 } },
    click: ['#quizStepsBtn', '#quizStepsBtn'],
    panels: ['quiz'],
    target: '#panel-quiz',
  },
  {
    name: 'task',
    state: { task: { kind: 'twoinertia', n: 1 } },
    click: ['#taskStart', '#taskRef'],
    panels: ['task', 'step'],
    target: '#panel-task',
  },
];

/** The text of a scenario for a link (#s=…) */
const scenario = (name: string, state: Record<string, unknown>, panels?: string[]) =>
  Buffer.from(JSON.stringify({ format: 1, name, ...(panels ? { panels } : {}), ...state })).toString('base64url');

export async function takeShots(only: string[] = []) {
  const dir = path.join(MANUAL_DIR, 'img');
  fs.mkdirSync(dir, { recursive: true });
  const browser = await launchBrowser();
  for (const lang of MANUAL_LANGS)
    for (const s of MANUAL_SHOTS.filter(x => !only.length || only.includes(x.name))) {
      const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
      // no fonts from the network: the shots are the same on every machine
      await page.route(/^https?:/, r => r.abort());
      await page.goto(`${PAGE}#lang=${lang}`);
      await page.evaluate(
        ([hash, fit]) => {
          const g = globalThis as unknown as {
            loadScenarioFromURL: (h: string) => boolean;
            fitWeightI: (e: number[], w: number[]) => object;
            lastResult: { unc?: { envelope: number[] }; w: number[] } | null;
            S: { unc: { wI: object } };
            buildSettings: () => void;
            update: () => void;
          };
          g.loadScenarioFromURL(hash as string);
          const r = g.lastResult;
          if (fit && r?.unc) {
            g.S.unc.wI = g.fitWeightI(r.unc.envelope, r.w);
            g.buildSettings();
            g.update();
          }
        },
        [`#lang=${lang}&s=${scenario(s.name, s.state, s.panels)}`, !!s.fit] as const,
      );
      for (const c of s.click ?? []) await page.locator(c).click();
      await page.waitForTimeout(300);
      const file = path.join(dir, `${s.name}.${lang}.png`);
      if (s.target) await page.locator(s.target).screenshot({ path: file });
      else await page.screenshot({ path: file });
      console.log('wrote', path.relative(path.join(MANUAL_DIR, '..', '..'), file));
      await page.close();
    }
  await browser.close();
}
