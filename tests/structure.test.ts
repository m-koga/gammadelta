// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The structure of the sources: the order of the modules, the license lines, the dictionary and the built page
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { build, PAGE_LAYER, scriptFiles } from '../scripts/build.ts';
import { LANGUAGES } from '../src/ts/015-languages.ts';

const ROOT = path.join(import.meta.dirname, '..');
const read = (f: string) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('each module imports only modules with a lower number; the computing layer does not touch the page', () => {
  for (const f of scriptFiles()) {
    const src = read(`src/ts/${f}`),
      n = Number(f.slice(0, 3));
    for (const m of src.matchAll(/from '\.\/(\d{3})-[\w-]+\.ts'/g))
      assert.ok(Number(m[1]) < n, `${f} imports a module with the number ${m[1]}`);
    // (the history of changes is text, which may speak of windows)
    if (n < PAGE_LAYER && f !== '010-changelog.ts')
      assert.ok(!/\bdocument\b|\bwindow\b/.test(src.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '')), f);
  }
});

test('every source file starts with the two license lines', () => {
  const files = [
    ...fs.readdirSync(path.join(ROOT, 'src/ts')).map(f => `src/ts/${f}`),
    ...fs.readdirSync(path.join(ROOT, 'src/css')).map(f => `src/css/${f}`),
    ...['scripts', 'tests', 'ui'].flatMap(d =>
      fs.existsSync(path.join(ROOT, d))
        ? fs
            .readdirSync(path.join(ROOT, d))
            .filter(f => /\.(ts|py)$/.test(f))
            .map(f => `${d}/${f}`)
        : [],
    ),
    'tests/reference/make.py',
  ].filter(f => /\.(ts|css|py)$/.test(f) && !f.endsWith('.d.ts'));
  for (const f of files) {
    const head = read(f).split('\n').slice(0, 2).join('\n');
    assert.match(head, /SPDX-License-Identifier: Apache-2\.0/, f);
    assert.match(head, /Copyright 2026 Masanobu Koga/, f);
  }
});

test('every string of the page has its translation in every language', () => {
  const dict = JSON.parse(read('src/i18n.json')) as Record<string, Record<string, string>>,
    keys = new Set<string>();
  for (const f of scriptFiles()) {
    const src = read(`src/ts/${f}`);
    for (const m of src.matchAll(/\bT\(\s*'((?:[^'\\]|\\.)+)'/g)) keys.add(m[1]);
    for (const m of src.matchAll(/\/\/ T: (.+)/g)) keys.add(m[1].trim());
    // the errors of the texts the user wrote, shown translated (T(e.message))
    for (const m of src.matchAll(/new InputError\(\s*'((?:[^'\\]|\\.)+)'/g)) keys.add(m[1]);
  }
  const html = read('src/index.html');
  for (const m of html.matchAll(/data-i18n>([^<]+)</g)) keys.add(m[1]);
  for (const m of html.matchAll(/data-i18n-title="([^"]+)"/g)) keys.add(m[1]);
  const langs = Object.keys(LANGUAGES).filter(l => l !== 'en');
  for (const k of keys) for (const l of langs) assert.ok(dict[k]?.[l], `no ${l} text for "${k}"`);
  for (const k of Object.keys(dict)) assert.ok(keys.has(k), `the dictionary has "${k}", which the page does not use`);
});

test('index.html is up to date', () => {
  assert.equal(read('index.html'), build().html, 'run npm run build');
});
