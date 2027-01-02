// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Build the single-file index.html from the sources in src/ (as LambdaPhi):
//   src/index.html   page template (@@VERSION@@, @@COPYRIGHT@@, @@ICON@@, @@ICON_URI@@, @@TOUCH_ICON@@, /*@@CSS@@*/,
//                    //@@JS@@); src/icon-180.png (npm run icon, from src/icon.svg) is the home-screen icon
//   src/icon.svg     the icon (header and favicon)
//   src/css/*.css    the style sheet, one file for each part of the page, joined in the order of their numbers
//   src/i18n.json    the dictionary (keys are the English strings), put at '@@I18N@@' of 020-i18n.ts
//   docs/manual/manual.<lang>.md  the user manual, as HTML (scripts/manual-html.ts) at '@@MANUAL@@' of 480-manual.ts
//   src/ts/109-work.ts  the heavy computations, bundled alone as the script of the Web Worker at '@@WORKER@@' of
//                    411-worker.ts (the texts in English; the page sends the worker those of its language)
//   src/ts/*.ts      the script: ES modules bundled by esbuild in file-name order (each file imports only files with a
//                    lower number; tests/modules.test.ts checks). The files below 400 are the computing layer (no
//                    page): the unit tests import them and scripts/build-core.ts bundles them for other pages. The
//                    exported names are also reachable on the page (window), for the tests and the textbook's tools.
// The version in <meta name="version"> is the first entry of CHANGELOG (010-changelog.ts).
//   Usage: npm run build            (writes index.html)
//          npm run build -- --check (fails if index.html is not up to date)
import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';
import { mdToHtml } from './manual-html.ts';

const ROOT = path.join(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'index.html');
export const I18N_MARK = '"@@I18N@@"';
export const MANUAL_MARK = '"@@MANUAL@@"';
export const WORKER_MARK = '"@@WORKER@@"';
/** The user manual (docs/manual/manual.<lang>.md) as HTML for the page, by language */
export function manualHtml(): Record<string, string> {
  const dir = path.join(ROOT, 'docs', 'manual');
  return Object.fromEntries(
    fs
      .readdirSync(dir)
      .map(f => f.match(/^manual\.([\w-]+)\.md$/))
      .filter(m => m !== null)
      .map(m => [m[1], mdToHtml(fs.readFileSync(path.join(dir, m[0]), 'utf8'))]),
  );
}
/** The first file of the page layer: the files below it are the computing layer */
export const PAGE_LAYER = 400;
const read = (f: string) => fs.readFileSync(path.join(SRC, f), 'utf8');

/** The files of the style sheet, in the order of their numbers */
export const cssFiles = () =>
  fs
    .readdirSync(path.join(SRC, 'css'))
    .filter(f => /^\d{3}-[\w-]+\.css$/.test(f))
    .sort();
const styleSheet = () =>
  cssFiles()
    .map(f => read(`css/${f}`).split('\n').slice(2).join('\n'))
    .join('');

/** The script files in file-name order (below: only those whose number is below it) */
export function scriptFiles(below = Infinity): string[] {
  return fs
    .readdirSync(path.join(SRC, 'ts'))
    .filter(f => /^\d{3}-[\w-]+\.ts$/.test(f) && Number(f.slice(0, 3)) < below)
    .sort();
}

/** The entry of a bundle: every file in order, then their exported names on globalThis (getters, read live); a name
 *  that the page (or Node) already has is an error */
export function entry(files: string[], target = 'globalThis'): string {
  return `${files.map((f, i) => `import * as m${i} from './${f}';`).join('\n')}
const seen = {};
for (const [file, m] of [${files.map((f, i) => `['${f}', m${i}]`).join(', ')}])
  for (const name of Object.keys(m)) {
    if (seen[name]) throw new Error(name + ' is exported by both ' + seen[name] + ' and ' + file);
    seen[name] = file;
    // a name of the page's own (performance, name, …) would be hidden for every script of the page (the ids of its
    // elements, which the browser also gives as names, are not)
    if (name in ${target} && !(typeof document !== 'undefined' && document.getElementById(name))) throw new Error(name + ' (' + file + ') hides a property of ' + '${target}');
    Object.defineProperty(${target}, name, { get: () => m[name], configurable: true, enumerable: true });
  }
`;
}

/** The version number: the first entry of CHANGELOG */
export function version(): string {
  const m = read('ts/010-changelog.ts').match(/const CHANGELOG\b[^=]*=\s*\[[\s\S]*?\bv: *'([^']+)'/);
  if (!m) throw new Error('the version number was not found in the first entry of CHANGELOG');
  return m[1];
}

// esbuild: the bundle of the entry (and its source map, with sourceMap)
function esbundle(
  entryText: string,
  { minify = false, sourceMap = false, format = 'iife' as 'iife' | 'esm' } = {},
): { js: string; map: string | null } {
  const out = esbuild.buildSync({
    stdin: { contents: entryText, resolveDir: path.join(SRC, 'ts'), sourcefile: 'entry.js', loader: 'js' },
    bundle: true,
    format,
    target: 'es2022',
    charset: 'utf8',
    legalComments: 'none',
    minify,
    write: false,
    logLevel: 'silent',
    ...(sourceMap ? { sourcemap: 'external' as const, outfile: path.join(ROOT, 'page.js') } : {}),
  });
  const js = out.outputFiles.find(f => !f.path.endsWith('.map'))!.text,
    map = out.outputFiles.find(f => f.path.endsWith('.map'));
  return { js, map: map ? map.text : null };
}
// the dictionary, checked
function dictionaryText(dictionary = true): string {
  const dict = dictionary ? read('i18n.json').trim() : '{}';
  JSON.parse(dict);
  return dict;
}

/** Bundles an entry with esbuild and puts the dictionary at its placeholder (or {} with dictionary: false: the texts
 *  in English, as the core has them) */
export function bundle(
  entryText: string,
  { format = 'iife' as 'iife' | 'esm', minify = false, dictionary = true } = {},
): string {
  const { js } = esbundle(entryText, { format, minify });
  if (js.split(I18N_MARK).length !== 2) throw new Error('the placeholder of the dictionary must appear exactly once');
  return js.replace(I18N_MARK, () => dictionaryText(dictionary));
}

/** The script of the Web Worker that runs the heavy computations (109-work.ts): the bundle of what they need alone,
 *  with the texts in English (the page sends the worker those of its language) */
export const workerScript = (): string =>
  bundle(`import { serveWork } from './109-work.ts';\nserveWork(self);\n`, { dictionary: false });

/** The script of the page: the bundle of every file with the dictionary, the manual and the script of the worker put
 *  at their placeholders.
 *  With sourceMap, also the bundle before that (raw), its source map, and where the data were put (for the coverage
 *  of the browser tests, scripts/coverage.ts) */
export function pageScript({ sourceMap = false } = {}): {
  js: string;
  raw: string;
  map: string | null;
  inserted: { at: number; mark: number; length: number }[];
} {
  const { js: raw, map } = esbundle(entry(scriptFiles()), { sourceMap }),
    data: [string, string][] = [
      [I18N_MARK, dictionaryText()],
      [MANUAL_MARK, JSON.stringify(manualHtml())],
      // a string in the script of the page: no </script> in it
      [WORKER_MARK, JSON.stringify(workerScript()).replace(/</g, '\\u003c')],
    ];
  for (const [mark] of data)
    if (raw.split(mark).length !== 2) throw new Error(`the placeholder ${mark} must appear exactly once`);
  const inserted = data
    .map(([mark, what]) => ({ at: raw.indexOf(mark), mark: mark.length, length: what.length, what }))
    .sort((a, b) => a.at - b.at);
  let js = '',
    from = 0;
  for (const x of inserted) {
    js += raw.slice(from, x.at) + x.what;
    from = x.at + x.mark;
  }
  js += raw.slice(from);
  return { js, raw, map, inserted: inserted.map(({ at, mark, length }) => ({ at, mark, length })) };
}

/** The copyright notice: the author in package.json and the years of CHANGELOG */
export function copyright(): string {
  const { author } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as { author?: string };
  const years = [...read('ts/010-changelog.ts').matchAll(/\bd: *'(\d{4})-\d\d-\d\d'/g)].map(m => Number(m[1]));
  const [y0, y1] = [Math.min(...years), Math.max(...years)];
  return `Copyright © ${y0 === y1 ? y0 : `${y0}–${y1}`} ${author}`;
}

/** The page */
export function build(): { html: string; version: string; files: number } {
  const files = scriptFiles(),
    v = version(),
    svg = read('icon.svg')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/>\s+</g, '><')
      .trim(),
    uri = 'data:image/svg+xml,' + encodeURIComponent(svg).replace(/%20/g, ' '),
    touch = 'data:image/png;base64,' + fs.readFileSync(path.join(SRC, 'icon-180.png')).toString('base64');
  const { js } = pageScript();
  let html = read('index.html');
  for (const ph of ['@@VERSION@@', '/*@@CSS@@*/\n', '//@@JS@@\n', '@@ICON@@', '@@ICON_URI@@', '@@TOUCH_ICON@@'])
    if (html.split(ph).length !== 2) throw new Error(`the placeholder ${ph.trim()} must appear exactly once`);
  html = html
    .replaceAll('@@COPYRIGHT@@', copyright())
    .replace('@@VERSION@@', v)
    .replace('@@ICON_URI@@', () => uri)
    .replace('@@TOUCH_ICON@@', () => touch)
    .replace('@@ICON@@', () => svg)
    .replace('/*@@CSS@@*/\n', () => styleSheet())
    .replace('//@@JS@@\n', () => js);
  return { html, version: v, files: files.length };
}

if (process.argv[1] === import.meta.filename) {
  const { html, version: v, files } = build();
  if (process.argv.includes('--check')) {
    const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (cur !== html) {
      console.error('index.html is not up to date with src/. Run: npm run build');
      process.exit(1);
    }
    console.log(`index.html is up to date (v${v})`);
  } else {
    fs.writeFileSync(OUT, html);
    console.log(`index.html built: v${v}, ${files} script files, ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
  }
}
