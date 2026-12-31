// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The user manual: its generated blocks are up to date, every screenshot it shows exists, its links to sections
// reach a heading, the page has its HTML in each language, and it names every part of the page
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MANUAL_DIR, MANUAL_LANGS, filled, manualPath } from '../scripts/manual.ts';
import { mdToHtml } from '../scripts/manual-html.ts';
import { MANUAL_SHOTS } from '../scripts/manual-shots.ts';
import { manualHtml } from '../scripts/build.ts';

const read = (l: string) => fs.readFileSync(manualPath(l as 'en'), 'utf8');

test('the generated blocks of the manual are up to date (npm run manual)', () => {
  for (const l of MANUAL_LANGS) assert.equal(read(l), filled(l), l);
});

test('the manuals have the same sections and screenshots, and every screenshot exists', () => {
  const heads = (l: string) => [...read(l).matchAll(/^(#{2,3}) (\d+(\.\d+)?)/gm)].map(m => m[2]);
  for (const l of MANUAL_LANGS) assert.deepEqual(heads(l), heads('en'), l);
  for (const l of MANUAL_LANGS) {
    const imgs = [...read(l).matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map(m => m[1]);
    assert.deepEqual(
      imgs,
      MANUAL_SHOTS.map(s => `img/${s.name}.${l}.png`),
      l,
    );
    for (const f of imgs) assert.ok(fs.existsSync(path.join(MANUAL_DIR, f)), f);
  }
});

test('every link to a section reaches a heading, and the page has the manual of each language', () => {
  for (const l of MANUAL_LANGS) {
    const html = mdToHtml(read(l)),
      ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
    for (const m of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(m[1]), `${l}: #${m[1]}`);
  }
  const pages = manualHtml();
  assert.deepEqual(Object.keys(pages).sort(), [...MANUAL_LANGS].sort());
  for (const l of MANUAL_LANGS) assert.doesNotMatch(pages[l], /<img/, l);
});

// What a new entry of a table lacks: its description in the manual of each language (the name of the entry as the
// page shows it, in English and translated by src/i18n.json)
test('the manuals name every plant, panel, section of the settings, controller, exercise, export and menu', async () => {
  const { MODELS } = await import('../src/ts/050-models.ts'),
    { ANALYSIS_TOPICS, PANEL_IDS, panelName, PLOT_GROUPS } = await import('../src/ts/057-panels.ts'),
    { CARD_NAMES, CONTROLLERS, TOPIC_NAMES } = await import('../src/ts/059-kinds.ts'),
    { TASKS } = await import('../src/ts/092-task.ts'),
    { QUIZ_NAMES } = await import('../src/ts/052-quiz-kinds.ts'),
    dict = JSON.parse(fs.readFileSync(new URL('../src/i18n.json', import.meta.url), 'utf8')) as Record<
      string,
      Record<string, string>
    >,
    // the labels of File › Export results (448-export.ts: a file of the page, read as text)
    exportSrc = fs.readFileSync(new URL('../src/ts/448-export.ts', import.meta.url), 'utf8'),
    exports = [...exportSrc.matchAll(/^\/\/ T: (.+)$/gm)].map(m => m[1]),
    html = fs.readFileSync(new URL('../src/index.html', import.meta.url), 'utf8'),
    menus = [...html.matchAll(/<span class="mb-full" data-i18n>([^<]+)</g)].map(m => m[1]),
    names: [string, string][] = [
      ...Object.values(MODELS).map((m): [string, string] => ['plant', m.name]),
      ...PANEL_IDS.map((id): [string, string] => ['panel', panelName(id)]),
      ...Object.values(PLOT_GROUPS).map((n): [string, string] => ['group of Plots to show', n]),
      ...Object.values(ANALYSIS_TOPICS).map((n): [string, string] => ['topic of Analysis and design', n]),
      ...Object.values(TOPIC_NAMES).map((n): [string, string] => ['topic of Exercises', n]),
      ...Object.values(CARD_NAMES).map((n): [string, string] => ['section', n]),
      ...Object.values(CONTROLLERS).map((c): [string, string] => ['controller', c.name]),
      ...Object.values(QUIZ_NAMES).map((n): [string, string] => ['self-check exercise', n]),
      ...Object.values(TASKS).map((t): [string, string] => ['design task', t.name]),
      ...exports.map((n): [string, string] => ['export', n]),
      ...menus.map((n): [string, string] => ['menu', n]),
    ],
    md = Object.fromEntries(MANUAL_LANGS.map(l => [l, read(l)]));
  assert.ok(exports.length >= 6 && menus.length >= 6);
  const text = (n: string, l: string) => (l === 'en' ? n : (dict[n]?.[l] ?? n));
  const missing = names.flatMap(([kind, n]) =>
    MANUAL_LANGS.filter(l => !md[l].includes(text(n, l))).map(l => `${kind} "${text(n, l)}" in manual.${l}.md`),
  );
  assert.deepEqual(missing, [], 'describe these in docs/manual:\n' + missing.join('\n'));
});
