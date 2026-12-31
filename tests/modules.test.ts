// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The modules of src/ts, as in LambdaPhi: each holds one topic, said in its title, and is not too long; no function
// is too long; a file needs few others and offers few names, all of them used outside it; MODULES.md and CITATION.cff
// are up to date (npm run docs)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as prettier from 'prettier';
import { PAGE_LAYER, scriptFiles } from '../scripts/build.ts';
import { citation } from '../scripts/gen-docs.ts';
import { exportsOf, files, importsOf, layerOf, MODULES_MD, modulesMd } from '../scripts/modules.ts';

const ROOT = path.join(import.meta.dirname, '..'),
  TS = path.join(ROOT, 'src', 'ts');
const src = (f: string) => fs.readFileSync(path.join(TS, f), 'utf8');

// The longest a file may be (lines): a longer one holds more than one topic and is split. The change log is data.
const MAX_FILE_LINES = 600;
const DATA_FILES = ['010-changelog.ts'];
test(`each file has a title (its third line) and at most ${MAX_FILE_LINES} lines`, () => {
  for (const f of scriptFiles()) {
    const lines = src(f).split('\n');
    assert.match(lines[2], /^\/\* =+ \S/, `${f}: the title of the file on its third line, as /* ===== Title ===== */`);
    if (!DATA_FILES.includes(f)) assert.ok(lines.length <= MAX_FILE_LINES, `${f}: ${lines.length} lines`);
  }
});

// The longest a function may be: a longer one is split into named parts (each with a comment saying what it does),
// so that every function can be read and tested on its own
const MAX_FUNCTION_LINES = 80;
// the syntax tree of a file, from the parser Prettier formats the sources with (not part of Prettier's typed API)
const parse = (text: string) =>
  (prettier as unknown as { __debug: { parse(t: string, o: object): Promise<{ ast: unknown }> } }).__debug.parse(text, {
    parser: 'babel-ts',
  });
type Node = {
  type?: string;
  loc?: { start: { line: number }; end: { line: number } };
  id?: { name?: string };
} & Record<string, unknown>;
/** The functions of a file longer than MAX_FUNCTION_LINES, as 'file:line name: n lines' */
async function longFunctions(file: string, text: string): Promise<string[]> {
  const long: string[] = [];
  const walk = (n: unknown, name: string) => {
    if (!n || typeof n !== 'object') return;
    const node = n as Node;
    let here = name;
    if (typeof node.type === 'string' && /Function|ObjectMethod|ClassMethod/.test(node.type) && node.loc) {
      here = node.id?.name ?? name;
      const lines = node.loc.end.line - node.loc.start.line + 1;
      if (lines > MAX_FUNCTION_LINES)
        long.push(`${file}:${node.loc.start.line} ${here || '(function)'}: ${lines} lines`);
    }
    for (const [k, v] of Object.entries(node)) {
      if (k === 'loc' || k.endsWith('omments')) continue;
      const child =
        node.type === 'VariableDeclarator' && k === 'init' ? ((node.id as { name?: string }).name ?? here) : here;
      if (Array.isArray(v)) v.forEach(c => walk(c, child));
      else walk(v, child);
    }
  };
  walk((await parse(text)).ast, '');
  return long;
}
test(`no function of src/ts or scripts is longer than ${MAX_FUNCTION_LINES} lines`, async () => {
  const SCRIPTS = path.join(ROOT, 'scripts'),
    all: [string, string][] = [
      ...scriptFiles().map(f => [f, src(f)] as [string, string]),
      ...fs
        .readdirSync(SCRIPTS)
        .filter(f => f.endsWith('.ts'))
        .map(f => [`scripts/${f}`, fs.readFileSync(path.join(SCRIPTS, f), 'utf8')] as [string, string]),
    ],
    long = (await Promise.all(all.map(([f, t]) => longFunctions(f, t)))).flat();
  assert.deepEqual(long, [], `functions longer than ${MAX_FUNCTION_LINES} lines:\n` + long.join('\n'));
});

test('every file has its own number and is in a layer that may or may not touch the page', () => {
  const nums = files().map(f => f.slice(0, 3));
  assert.equal(new Set(nums).size, nums.length, files().join(', '));
  assert.deepEqual(
    files().filter(f => !layerOf(f)),
    [],
  );
  for (const f of files()) assert.equal(!!layerOf(f)!.page, Number(f.slice(0, 3)) >= PAGE_LAYER, f);
});

test('imports and exports have the one form the other checks read (named, from ./NNN-name.ts)', () => {
  const bad: string[] = [];
  for (const f of files()) {
    const s = src(f),
      all = s.match(/^import\b/gm)?.length ?? 0,
      named = s.match(/^import (?:type )?\{[^}]*\} from '\.\/\d{3}-[\w-]+\.ts';$/gm)?.length ?? 0;
    if (all !== named) bad.push(`${f}: ${all - named} other import(s)`);
    for (const m of s.matchAll(/^export (?:\*|\{|default\b).*/gm)) bad.push(`${f}: ${m[0]}`);
  }
  assert.deepEqual(bad, []);
});

/* Every exported name becomes a name of the page (scripts/build.ts), so two files may not export the same name: the
   page would stop at its start */
test('no two files export the same name', () => {
  const seen = new Map<string, string>(),
    twice: string[] = [];
  for (const f of files())
    for (const n of exportsOf(f)) {
      if (seen.has(n)) twice.push(`${n}: ${seen.get(n)} and ${f}`);
      seen.set(n, f);
    }
  assert.deepEqual(twice, []);
});

/* A file that needs many others does too much, and is split by what it does (as the controller 082 and the norms 083
   from the results 090). The files that gather everything are named with their reason. */
const MAX_IMPORTS = 14;
const MANY_IMPORTS: Record<string, string> = {
  '090-analysis.ts': 'gathers every result of the settings',
  '990-init.ts': 'starts every part of the page (one call of each file that sets one up)',
};
test(`no file imports from more than ${MAX_IMPORTS} files, but those that gather everything`, () => {
  assert.deepEqual(
    files()
      .filter(f => !MANY_IMPORTS[f])
      .map(f => [f, importsOf(f).length] as const)
      .filter(([, n]) => n > MAX_IMPORTS),
    [],
  );
  for (const f of Object.keys(MANY_IMPORTS)) assert.ok(files().includes(f), `${f} exists`);
});
/* What a file exports is what the others may use; a short list keeps the rest its own. A file with more names is
   split by topic (as the kinds 059 from the settings 060). The shared toolkits offer more. */
const MAX_EXPORTS = 16;
const MANY_EXPORTS: Record<string, string> = {
  '030-matrix.ts': 'the matrices that every computation uses (the same file as in LambdaPhi)',
  '058-layout.ts': 'one operation for each change of the layout',
  '094-block-diagram.ts': 'the drawing toolkit of the block diagrams',
};
test(`no file exports more than ${MAX_EXPORTS} names, but the shared toolkits`, () => {
  assert.deepEqual(
    files()
      .filter(f => !MANY_EXPORTS[f])
      .map(f => [f, exportsOf(f).length] as const)
      .filter(([, n]) => n > MAX_EXPORTS),
    [],
  );
  for (const f of Object.keys(MANY_EXPORTS)) assert.ok(files().includes(f), `${f} exists`);
});

/* A file exports only what is used outside it: by another file, a test, a browser test, a script or the page. The rest
   is its own, and can be changed without looking elsewhere. The matrices 030 are the same file as LambdaPhi's, which
   uses the rest of them. (The textbook calls the computing layers by name: its book.config.mjs and CLAUDE.md say which
   it needs.) */
const SHARED = ['030-matrix.ts', '040-parser.ts'];
test('every export is used outside its file', () => {
  const outside = ['tests', 'ui', 'scripts']
    .flatMap(d =>
      fs
        .readdirSync(path.join(ROOT, d))
        .filter(f => f.endsWith('.ts'))
        .map(f => fs.readFileSync(path.join(ROOT, d, f), 'utf8')),
    )
    .concat(fs.readFileSync(path.join(ROOT, 'src', 'index.html'), 'utf8'))
    .join('\n');
  const unused = files()
    .filter(f => !SHARED.includes(f))
    .flatMap(f =>
      exportsOf(f)
        .filter(n => {
          const re = new RegExp(`\\b${n}\\b`);
          return !files().some(g => g !== f && re.test(src(g))) && !re.test(outside);
        })
        .map(n => `${f}: ${n}`),
    );
  assert.deepEqual(unused, []);
});

test('MODULES.md and CITATION.cff are up to date (npm run docs)', () => {
  assert.equal(fs.readFileSync(MODULES_MD, 'utf8'), modulesMd(), 'MODULES.md');
  assert.equal(fs.readFileSync(path.join(ROOT, 'CITATION.cff'), 'utf8'), citation(), 'CITATION.cff');
});

/* A file named in a comment (NNN-name.ts) is one of src/ts, so that the comments say where a thing is after a file is
   split or renamed; a line that names a file of the sister apps (LambdaPhi, SigmaOmega) and the history of changes are
   left out. */
test('every source file named in the comments of src exists', () => {
  const css = path.join(ROOT, 'src', 'css'),
    texts = [
      ...files()
        .filter(f => f !== '010-changelog.ts')
        .map(f => [f, src(f)]),
      ...fs.readdirSync(css).map(f => [f, fs.readFileSync(path.join(css, f), 'utf8')]),
    ],
    missing = texts.flatMap(([f, text]) =>
      text
        .split('\n')
        .filter(line => !/LambdaPhi|SigmaOmega/.test(line))
        .flatMap(line => line.match(/\b\d{3}-[a-z0-9-]+\.ts\b/g) ?? [])
        .filter(name => !files().includes(name))
        .map(name => `${f}: ${name}`),
    );
  assert.deepEqual(missing, []);
});
