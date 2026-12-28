// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The user manual: docs/manual/manual.<lang>.md (one for each language of the page, written by hand). This script fills its
// generated blocks
//   <!-- BEGIN:name --> … <!-- END:name -->
// the version (from the changelog), the links to the other languages, and the table of contents (from the headings
// ## and ###), and with --shots first takes the screenshots of docs/manual/img (scripts/manual-shots.ts). The page
// shows the manual in a dialog: the build puts its HTML there (scripts/manual-html.ts).
//   npm run manual                 fill the blocks
//   npm run manual -- --shots      take the screenshots too (Chrome at CHROME_PATH or /usr/bin/google-chrome);
//                                  names after it take only those: npm run manual -- --shots task
//   node scripts/manual.ts --check exit 1 when a block is out of date (tests/manual.test.ts does the same)
import fs from 'node:fs';
import path from 'node:path';
import { slug } from './manual-html.ts';

import { LANGUAGES } from '../src/ts/015-languages.ts';
import { MANUAL_LANGS, type MLang, ROOT, manualPath } from './manual-paths.ts';

export { MANUAL_DIR, MANUAL_LANGS, manualPath } from './manual-paths.ts';

const NAMES = (l: MLang): string => LANGUAGES[l].name;
/** The line of the version, in each language */
const VERSION: Record<MLang, (v: string, d: string) => string> = {
  ja: (v, d) => `**版 ${v}**（${d}）`,
  en: (v, d) => `**Version ${v}** (${d})`,
  zh: (v, d) => `**版本 ${v}**（${d}）`,
  ko: (v, d) => `**버전 ${v}** (${d})`,
  th: (v, d) => `**รุ่น ${v}** (${d})`,
  fr: (v, d) => `**Version ${v}** (${d})`,
  de: (v, d) => `**Version ${v}** (${d})`,
  es: (v, d) => `**Versión ${v}** (${d})`,
  pt: (v, d) => `**Versão ${v}** (${d})`,
  ru: (v, d) => `**Версия ${v}** (${d})`,
};
/** The heading of the table of contents in each language (left out of the table itself) */
const CONTENTS = /^(目次|Contents|目录|목차|สารบัญ|Sommaire|Inhalt|Índice|Содержание)$/;

function latest(): { v: string; d: string } {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'ts', '010-changelog.ts'), 'utf8'),
    m = src.match(/\bv: *'([^']+)',\s*d: *'([^']+)'/);
  if (!m) throw new Error('no version in the changelog');
  return { v: m[1], d: m[2] };
}

/** The table of contents of a manual: its headings ## and ### (outside the generated blocks) */
function toc(md: string): string {
  const body = md.replace(/<!-- BEGIN:(\w+) -->[\s\S]*?<!-- END:\1 -->/g, '');
  return [...body.matchAll(/^(##|###) (.+)$/gm)]
    .filter(m => !CONTENTS.test(m[2]))
    .map(m => `${m[1] === '###' ? '  ' : ''}- [${m[2]}](#${slug(m[2])})`)
    .join('\n');
}

/** The manual of a language with its blocks filled */
export function filled(l: MLang): string {
  const md = fs.readFileSync(manualPath(l), 'utf8'),
    { v, d } = latest(),
    blocks: Record<string, string> = {
      version: VERSION[l](v, d),
      langs: MANUAL_LANGS.map(k => (k === l ? NAMES(k) : `[${NAMES(k)}](manual.${k}.md)`)).join(' | '),
      toc: toc(md),
    };
  return md.replace(/<!-- BEGIN:(\w+) -->\n[\s\S]*?<!-- END:\1 -->/g, (all, name: string) =>
    name in blocks ? `<!-- BEGIN:${name} -->\n${blocks[name]}\n<!-- END:${name} -->` : all,
  );
}

if (process.argv[1] === import.meta.filename) {
  const check = process.argv.includes('--check');
  if (process.argv.includes('--shots')) {
    const { takeShots } = await import('./manual-shots.ts');
    await takeShots(process.argv.slice(2).filter(a => !a.startsWith('--')));
  }
  let stale = 0;
  for (const l of MANUAL_LANGS) {
    const cur = fs.readFileSync(manualPath(l), 'utf8'),
      next = filled(l);
    if (cur === next) continue;
    if (check) {
      console.error(`docs/manual/manual.${l}.md is out of date: run npm run manual`);
      stale++;
    } else {
      fs.writeFileSync(manualPath(l), next);
      console.log(`wrote docs/manual/manual.${l}.md`);
    }
  }
  process.exit(stale ? 1 : 0);
}
