// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The modules of src/ts: their layers, imports, exports and elements of the page =================
   MODULES.md is made from them (npm run docs); tests/modules.test.ts checks that it is up to date and that the rules
   hold (as in LambdaPhi and SigmaOmega).
     node scripts/modules.ts           write MODULES.md
     node scripts/modules.ts --check   exit 1 when MODULES.md is out of date */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(import.meta.dirname, '..');
export const DIR = path.join(ROOT, 'src', 'ts');
export const MODULES_MD = path.join(ROOT, 'MODULES.md');
/** The modules, in their order */
export const files = (): string[] =>
  fs
    .readdirSync(DIR)
    .filter(f => /^\d{3}-[\w-]+\.ts$/.test(f))
    .sort();
export const num = (f: string) => Number(f.slice(0, 3));
/* The layers, from the bottom: the numbers of their files, and whether they may use the page. A new file gets a free
   number in its layer, between the files it belongs with, and the other numbers do not change. */
export const LAYERS = [
  { name: 'basics', first: 10, last: 49, page: false }, // change log, languages, translation, matrices, systems, norms, designs
  { name: 'model', first: 50, last: 69, page: false }, // example plants and weights, panels, layout, settings
  { name: 'computing', first: 70, last: 399, page: false }, // responses, scenarios, analyses, results, diagrams, exports
  { name: 'page basics', first: 400, last: 419, page: true }, // elements, hooks, menus, windows, plots
  { name: 'page', first: 420, last: 989, page: true }, // settings panel, views, update(), files, language, layout
  { name: 'start-up', first: 990, last: 999, page: true },
];
export const layerOf = (f: string) => LAYERS.find(l => num(f) >= l.first && num(f) <= l.last);
export const source = (f: string) => fs.readFileSync(path.join(DIR, f), 'utf8');
/** The files a file imports from */
export const importsOf = (f: string) => [
  ...new Set([...source(f).matchAll(/^import (?:type )?\{[^}]*\} from '\.\/([\w.-]+\.ts)';/gm)].map(m => m[1])),
];
/** The names a file exports */
export const exportsOf = (f: string) =>
  [...source(f).matchAll(/^export (?:async )?(?:const|let|function|interface|type|class) (\w+)/gm)].map(m => m[1]);
/** The title of a file: what it holds (the line after the license) */
export const titleOf = (f: string) =>
  source(f)
    .split('\n')[2]
    .replace(/^\/\*\s*=+\s*/, '')
    .replace(/\s*=+\s*(\*\/)?\s*$/, '');
/** The source of a file without its comments */
const noComments = (f: string) =>
  source(f)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
/** The elements of the page a file reads or writes by their id ($('id'), getElementById('id')); ids built in the
 *  script are left out */
export function elementsOf(f: string): string[] {
  const s = noComments(f);
  return [
    ...new Set(
      [...s.matchAll(/(?:\$|getElementById)(?:<[^>()]*>)?\(\s*['"`]([A-Za-z][\w-]*)['"`]\s*\)/g)].map(m => m[1]),
    ),
  ];
}
/** Each element of the page and the files that read or write it */
export function elementUsers(): Map<string, string[]> {
  const users = new Map<string, string[]>();
  for (const f of files()) for (const id of elementsOf(f)) users.set(id, [...(users.get(id) ?? []), f]);
  return new Map([...users].sort((a, b) => a[0].localeCompare(b[0])));
}
/** Each hook of 401-hooks.ts and the files that run it (emit) and add to it (on) */
export function hookUses(): Map<string, { emit: string[]; on: string[] }> {
  const hooks = [
    ...(source('401-hooks.ts').match(/interface Hooks \{([\s\S]*?)\n\}/)?.[1] ?? '').matchAll(/^  (\w+):/gm),
  ].map(m => m[1]);
  const uses = new Map(hooks.map(h => [h, { emit: [] as string[], on: [] as string[] }]));
  for (const f of files())
    for (const m of noComments(f).matchAll(/\b(emit|on)\(\s*'(\w+)'/g)) {
      const u = uses.get(m[2]) ?? { emit: [], on: [] };
      uses.set(m[2], u);
      if (!u[m[1] as 'emit' | 'on'].includes(f)) u[m[1] as 'emit' | 'on'].push(f);
    }
  return uses;
}
// the imports between the layers, as a Mermaid graph: an arrow from a layer to a layer it imports from, with the
// number of imports
function layerGraph(all: string[]): string[] {
  const count = new Map<string, number>();
  for (const f of all)
    for (const g of importsOf(f)) {
      const a = layerOf(f)!.name,
        b = layerOf(g)!.name;
      if (a !== b) count.set(`${a}|${b}`, (count.get(`${a}|${b}`) ?? 0) + 1);
    }
  const id = (n: string) => n.replace(/\W/g, ''),
    span = (l: (typeof LAYERS)[number]) => `${String(l.first).padStart(3, '0')}–${String(l.last).padStart(3, '0')}`;
  return [
    '```mermaid',
    'flowchart TD',
    ...LAYERS.map(l => `  ${id(l.name)}["${l.name} ${span(l)}"]`),
    ...[...count].map(([k, n]) => {
      const [a, b] = k.split('|');
      return `  ${id(a)} -->|${n}| ${id(b)}`;
    }),
    '```',
  ];
}
// the table of the files of a layer: what each holds, the files it imports from, the number of its exports, and
// the files that import it
function layerTable(all: string[], l: (typeof LAYERS)[number]): string[] {
  const short = (f: string) => f.slice(0, 3),
    usedBy = (f: string) => {
      const u = all.filter(g => importsOf(g).includes(f)).map(short);
      return u.length > 12 ? `${u.length} files` : u.join(' ');
    };
  return [
    '',
    `## ${l.name} (${String(l.first).padStart(3, '0')}–${String(l.last).padStart(3, '0')}${l.page ? ', the page' : ''})`,
    '',
    '| File | What it holds | Imports from | Exports | Used by |',
    '|---|---|---|---|---|',
    ...all
      .filter(f => layerOf(f) === l)
      .map(
        f =>
          `| \`${f}\` | ${titleOf(f).replace(/\|/g, '\\|')} | ${importsOf(f).map(short).sort().join(' ')} | ${exportsOf(f).length} | ${usedBy(f)} |`,
      ),
  ];
}
/** The text of MODULES.md */
export function modulesMd(): string {
  const all = files(),
    shared = [...elementUsers()].filter(([, u]) => u.length > 1);
  return [
    '# Modules of GammaDelta',
    '',
    '> Made by `npm run docs` (`scripts/modules.ts`) from the files of `src/ts`: do not edit it. The rules (a file',
    '> imports only from files with lower numbers; the files below 400 do not touch the page; at most 600 lines a',
    '> file and 80 a function; at most 14 files imported and 16 names exported by a file, but the shared toolkits;',
    '> every export used outside its file) are checked by `tests/modules.test.ts`.',
    '',
    '## Layers',
    '',
    'An arrow goes from a layer to a layer it imports from, with the number of imports.',
    '',
    ...layerGraph(all),
    ...LAYERS.flatMap(l => layerTable(all, l)),
    '',
    '## Elements of the page used by more than one file',
    '',
    'Every other element with an id is read and written by one file only (the ids built in the script are not listed).',
    '',
    '| Element | Files |',
    '|---|---|',
    ...shared.map(([id, u]) => `| \`#${id}\` | ${u.map(f => `\`${f}\``).join(', ')} |`),
    '',
    '## Hooks',
    '',
    'A file tells the other files of a moment, without importing them, by running a hook of `401-hooks.ts` (`emit`); the files that act then add to it (`on`).',
    '',
    '| Hook | Run by | Added to by |',
    '|---|---|---|',
    ...[...hookUses()].map(
      ([h, u]) => `| \`${h}\` | ${u.emit.map(f => `\`${f}\``).join(', ')} | ${u.on.map(f => `\`${f}\``).join(', ')} |`,
    ),
    '',
  ].join('\n');
}

if (process.argv[1] === import.meta.filename) {
  const text = modulesMd(),
    cur = fs.existsSync(MODULES_MD) ? fs.readFileSync(MODULES_MD, 'utf8') : '';
  if (process.argv.includes('--check')) {
    if (cur !== text) {
      console.error('MODULES.md is out of date (npm run docs)');
      process.exitCode = 1;
    }
  } else if (cur !== text) fs.writeFileSync(MODULES_MD, text);
}
