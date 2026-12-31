// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The files GammaDelta shares with its sister app (APP.sister of scripts/app.ts): the same file in both. What is
// particular to an app comes from its scripts/app.ts and its other own files, never from a shared file, which names
// neither app (tests/shared.test.ts). A change of a shared file is made in both apps. See REUSE.md.
//   Usage: npm run shared               lists the shared files that differ from the sister app's (cloned next to
//                                       this one: ../<APP.sister>)
//          npm run shared -- --copy     copies this app's shared files there (then run that app's tests)
import fs from 'node:fs';
import path from 'node:path';
import { APP } from './app.ts';

const ROOT = path.join(import.meta.dirname, '..');

/** The shared files, by their path in the repository */
export const SHARED = [
  // the computing toolkits: matrices, and the parser of numbers and matrices (with its test)
  'src/ts/030-matrix.ts',
  'src/ts/040-parser.ts',
  'tests/parser.test.ts',
  // the page: the menus, the separate windows, the bar of a phone
  'src/ts/405-menu.ts',
  'src/ts/406-windows.ts',
  'src/ts/489-phone-bar.ts',
  // the core: its build and its test (shared by LambdaPhi with SigmaOmega too)
  'scripts/build-core.ts',
  'tests/core-api.test.ts',
  // the user manual: where it is, its HTML for the page, the browser of its screenshots, its generated parts, and its
  // dialog on the page
  'scripts/manual-paths.ts',
  'scripts/manual-html.ts',
  'scripts/browser.ts',
  'scripts/manual.ts',
  'src/ts/480-manual.ts',
  // the handles that move and size the panels
  'src/ts/488-panel-handles.ts',
  // the site for GitHub Pages, its icons and its test; the coverage of the tests
  'scripts/pages.ts',
  'scripts/icon-png.ts',
  'tests/pages.test.ts',
  'scripts/coverage.ts',
];

/** The folder of the sister app, or null when it is not cloned next to this one */
export function sisterDir(): string | null {
  const dir = path.join(ROOT, '..', APP.sister);
  return fs.existsSync(path.join(dir, 'scripts', 'app.ts')) ? dir : null;
}

/** The shared files that are not the same in the sister app (missing there, or different) */
export const differing = (dir: string) =>
  SHARED.filter(f => {
    const there = path.join(dir, f);
    return !fs.existsSync(there) || fs.readFileSync(there, 'utf8') !== fs.readFileSync(path.join(ROOT, f), 'utf8');
  });

if (process.argv[1] === import.meta.filename) {
  const dir = sisterDir();
  if (!dir) {
    console.error(`${APP.sister} is not cloned next to this repository (with scripts/app.ts)`);
    process.exit(1);
  }
  const files = differing(dir);
  if (process.argv.includes('--copy')) {
    for (const f of files) {
      fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
    }
    console.log(files.length ? `copied to ${dir}: ${files.join(', ')}` : 'the shared files are the same');
  } else console.log(files.length ? `different in ${dir}:\n  ${files.join('\n  ')}` : 'the shared files are the same');
}
