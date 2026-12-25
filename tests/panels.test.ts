// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* A panel is three things that go together: its entry of PANELS (057-panels.ts), its section in src/index.html and the
   drawing its view registers (408-panel-views.ts). These tests find a panel that lacks one of them. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PANEL_IDS } from '../src/ts/057-panels.ts';

const ROOT = path.join(import.meta.dirname, '..');
const TS = path.join(ROOT, 'src', 'ts');
const html = fs.readFileSync(path.join(ROOT, 'src', 'index.html'), 'utf8');
const views = fs
  .readdirSync(TS)
  .filter(f => f.endsWith('.ts'))
  .map(f => fs.readFileSync(path.join(TS, f), 'utf8'))
  .join('\n');

test('every panel of PANELS has its section in the page, and every section of a panel is in PANELS', () => {
  for (const id of PANEL_IDS) assert.match(html, new RegExp(`id="panel-${id}"`), id);
  const sections = [...html.matchAll(/id="panel-([a-z0-9]+)"/g)].map(m => m[1]);
  assert.deepEqual([...sections].sort(), [...PANEL_IDS].sort());
});

test('every panel has its view registered once, and only panels of PANELS are registered', () => {
  const registered = [...views.matchAll(/^addView\('([a-z0-9]+)'/gm)].map(m => m[1]);
  assert.deepEqual([...registered].sort(), [...PANEL_IDS].sort());
});
