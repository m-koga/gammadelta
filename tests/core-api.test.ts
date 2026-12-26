// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The core for other pages and programs (scripts/build-core.ts): its public API (scripts/core-api.ts) is there in the
// script and in the ES module and the page has its own globals, the module runs in Node and computes as the page does,
// and its types check a program and a page script that use it. A shared test (scripts/shared.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { APP } from '../scripts/app.ts';
import { buildCore, coreFiles } from '../scripts/build-core.ts';
import { CORE_SAMPLE, coreApiNames, PAGE_API } from '../scripts/core-api.ts';

const ROOT = path.join(import.meta.dirname, '..'),
  { file, global } = APP.core;
const core = buildCore(),
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'core-api-'));
fs.writeFileSync(path.join(dir, `${file}.js`), core.js);
fs.writeFileSync(path.join(dir, `${file}.mjs`), core.mjs);
fs.writeFileSync(path.join(dir, `${file}.d.mts`), core.dmts);
fs.writeFileSync(path.join(dir, `${file}.d.ts`), core.dts);
process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
const load = () => import(path.join(dir, `${file}.mjs`));

test('every name of the public API is in the script and in the module, and the page has its own', async () => {
  const ctx: Record<string, unknown> = { TextEncoder, TextDecoder, btoa, atob };
  vm.runInNewContext(core.js, ctx);
  const script = Object.keys(ctx[global] as object),
    mod = Object.keys(await load());
  assert.deepEqual(
    coreApiNames().filter(n => !script.includes(n) || !mod.includes(n)),
    [],
  );
  assert.deepEqual(new Set(mod), new Set(script));
  // the names the files of the page export (the build puts them on globalThis)
  const inCore = new Set(coreFiles()),
    page = fs
      .readdirSync(path.join(ROOT, 'src', 'ts'))
      .filter(f => /^\d{2,3}-.*\.ts$/.test(f) && !inCore.has(f))
      .flatMap(f => [
        ...fs
          .readFileSync(path.join(ROOT, 'src', 'ts', f), 'utf8')
          .matchAll(/^export (?:async )?(?:const|let|function) (\w+)/gm),
      ])
      .map(m => m[1]);
  assert.deepEqual(
    PAGE_API.filter(n => !page.includes(n)),
    [],
  );
});

test('the module runs in Node and computes as the page does', async () => {
  const C = await load();
  assert.equal(C.version, core.version);
  assert.deepEqual(CORE_SAMPLE.run(C), CORE_SAMPLE.value);
});

test('the types of the module and of the global check a program and a page script that use them', () => {
  const name = coreApiNames().find(n => n !== 'version')!;
  fs.writeFileSync(
    path.join(dir, 'use.mts'),
    `import * as C from './${file}.mjs';
export const v: string = C.version;
export const f = C.${name};
// @ts-expect-error: not a name of the core
export const no = C.noSuchNameInTheCore;
// @ts-expect-error: the version is text
export const n: number = C.version;
`,
  );
  fs.writeFileSync(
    path.join(dir, 'page.ts'),
    `/// <reference path="./${file}.d.ts" />
export const v: string = ${global}.version;
export const f = ${global}.${name};
`,
  );
  fs.writeFileSync(
    path.join(dir, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'es2022',
        module: 'nodenext',
        strict: true,
        noEmit: true,
        lib: ['es2022', 'dom', 'dom.iterable'],
        types: [],
      },
      files: ['use.mts', 'page.ts'],
    }),
  );
  try {
    execFileSync(path.join(ROOT, 'node_modules', '.bin', 'tsc'), ['-p', dir], { stdio: 'pipe' });
  } catch (e) {
    assert.fail(String((e as { stdout?: Buffer }).stdout ?? e));
  }
});
