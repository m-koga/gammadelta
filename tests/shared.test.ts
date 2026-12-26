// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The files shared with the sister app (scripts/shared.ts): each is here and names neither app (what is an app's
// own is in its scripts/app.ts), and, when the sister app is cloned next to this one, it is the same file there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { APP } from '../scripts/app.ts';
import { differing, SHARED, sisterDir } from '../scripts/shared.ts';

const ROOT = path.join(import.meta.dirname, '..');

test('every shared file is here and names neither this app nor its sister', () => {
  const apps = new RegExp(`${APP.name}|${APP.sister}`, 'i');
  for (const f of SHARED) {
    const text = fs.readFileSync(path.join(ROOT, f), 'utf8').replaceAll('LambdaPhi and SigmaOmega', '');
    assert.ok(!apps.test(text), `${f} names ${text.match(apps)?.[0]}`);
  }
});

test('the shared files are the same as the sister app’s (when it is cloned next to this one)', t => {
  const dir = sisterDir();
  if (!dir) return t.skip(`${APP.sister} is not cloned next to this repository`);
  assert.deepEqual(differing(dir), [], `different in ${dir} (npm run shared)`);
});

test('the description of the app (scripts/app.ts)', () => {
  assert.match(APP.name, /^[A-Z]\w+$/);
  assert.ok(APP.title.startsWith(APP.name));
  assert.match(APP.repo, /^[\w-]+\/[\w-]+$/);
  assert.notEqual(APP.sister, path.basename(APP.repo));
  assert.match(APP.version(), /^\d+\.\d+\.\d+$/);
  assert.match(APP.core.global, /^[A-Z]\w+$/);
  assert.match(APP.core.file, /^[a-z][\w-]*$/);
  const files = APP.core.files();
  assert.ok(files.length > 0 && files.every(f => fs.existsSync(path.join(ROOT, 'src', 'ts', f))));
});
