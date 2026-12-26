// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Build the core: the computing layers of the app (APP.core.files() of scripts/app.ts, which do not touch the page)
// for other pages and programs, such as the Web edition of its textbook. Every exported name of those files is in it
// (read live, as on the page: S is the current settings), and version, the version of the app it was built from;
// the names other pages may rely on are the public API of scripts/core-api.ts. The texts are in English only.
// Four files, side by side (<core> is APP.core.file, <Global> APP.core.global):
//   <core>.js     a script that sets globalThis.<Global> (a page: <script src>)
//   <core>.mjs    the same as an ES module (import * as Core from './<core>.mjs'; also in Node)
//   <core>.d.mts  its types, with the comments of the source
//   <core>.d.ts   the type of the global <Global>, for a script of a page
//   Usage: npm run core                 (writes core/; not committed, attached to every release)
//          node scripts/build-core.ts --out <dir>/<name>.js   (the other three next to it, named after it)
// A shared script (scripts/shared.ts): the same in LambdaPhi and SigmaOmega.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { APP } from './app.ts';
import { coreApiNames } from './core-api.ts';

const ROOT = path.join(import.meta.dirname, '..');

/** The files of the core */
export const coreFiles = (): string[] => APP.core.files();

// the entry of the script: an object of getters over every module, set as the global
function scriptEntry(files: string[], v: string): string {
  return `${files.map((f, i) => `import * as m${i} from './${f}';`).join('\n')}
const core = { version: ${JSON.stringify(v)} };
for (const [file, m] of [${files.map((f, i) => `['${f}', m${i}]`).join(', ')}])
  for (const name of Object.keys(m)) {
    if (name in core) throw new Error(name + ' is exported twice (' + file + ')');
    Object.defineProperty(core, name, { get: () => m[name], enumerable: true });
  }
globalThis.${APP.core.global} = core;
`;
}
// the entry of the module: every module's names, and the version
const moduleEntry = (files: string[], v: string) =>
  `${files.map(f => `export * from './${f}';`).join('\n')}\nexport const version = ${JSON.stringify(v)};\n`;

const head = (v: string, what: string) =>
  `// ${APP.name} ${v}: the computing layers (${APP.core.file}), ${what}. SPDX-License-Identifier: Apache-2.0\n` +
  `// Copyright 2026 Masanobu Koga. Built by scripts/build-core.ts from https://github.com/${APP.repo}\n`;

// a declaration file without its imports: a type of another file of the core (import("./030-matrix.ts").Complex, or
// an import line) is that name in the one module of the core, and an alias of it (type X = import(…).X) is dropped;
// a type of a file of the page, which the core does not have, is unknown
const unimported = (d: string, core: Set<string>) =>
  d
    .replace(/^import [^;]*;\n/gm, '')
    .replace(/^export \{\};\n/gm, '')
    .replace(/^(?:export )?(?:declare )?type (\w+) = import\(["']\.\/([\w.-]+\.ts)["']\)\.\1;\n/gm, (m, _n, f) =>
      core.has(f) ? '' : m,
    )
    .replace(/\bimport\(["']\.\/([\w.-]+\.ts)["']\)\.\w+/g, (m, f) =>
      core.has(f) ? m.replace(/^import\([^)]*\)\./, '') : 'unknown',
    );

/** The declarations of the core as one module: the global types of the app (APP.core.globalTypes), then each file's
 *  declarations as TypeScript writes them, one after the other without their imports (the core has each name once) */
export function coreTypes(files = coreFiles()): string {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'core-types-')),
    src = path.join(ROOT, 'src', 'ts'),
    core = new Set(files);
  try {
    const config = path.join(tmp, 'tsconfig.json');
    fs.writeFileSync(
      config,
      JSON.stringify({
        extends: path.join(ROOT, 'tsconfig.json'),
        compilerOptions: {
          noEmit: false,
          declaration: true,
          emitDeclarationOnly: true,
          rootDir: src,
          outDir: path.join(tmp, 'out'),
        },
        include: [],
        // with every declaration file of the page (global types may refer to them), but only the core written
        files: [...fs.readdirSync(src).filter(f => f.endsWith('.d.ts')), ...files].map(f => path.join(src, f)),
      }),
    );
    try {
      execFileSync(path.join(ROOT, 'node_modules', '.bin', 'tsc'), ['-p', config], { stdio: 'pipe' });
    } catch (e) {
      // a declaration TypeScript cannot write (a type of another file that is not exported): its message
      throw new Error(`the types of the core: ${String((e as { stdout?: Buffer }).stdout ?? e)}`);
    }
    return [
      ...APP.core.globalTypes.map(f => `// ---- ${f}\n${unimported(fs.readFileSync(path.join(src, f), 'utf8'), core)}`),
      ...files.map(
        f =>
          `// ---- ${f}\n${unimported(fs.readFileSync(path.join(tmp, 'out', f.replace(/\.ts$/, '.d.ts')), 'utf8'), core)}`,
      ),
    ].join('\n');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

/** The four files of the core (by their ending; with types: false, no declarations) and the version of the app */
export function buildCore({ types = true } = {}): {
  js: string;
  mjs: string;
  dmts: string;
  dts: string;
  version: string;
} {
  const v = APP.version(),
    files = coreFiles(),
    { global, file } = APP.core,
    api =
      `// The public API (scripts/core-api.ts), kept from one version to the next: ${coreApiNames().join(', ')}.\n` +
      `// The other names may change.\n`;
  return {
    js: head(v, `a script setting ${global}`) + APP.core.bundle(scriptEntry(files, v), 'iife'),
    mjs: head(v, 'an ES module') + APP.core.bundle(moduleEntry(files, v), 'esm'),
    dmts: types
      ? `${head(v, 'its types')}${api}${coreTypes(files)}\n/** The version of ${APP.name} the core was built from */\nexport declare const version: string;\n`
      : '',
    dts:
      `${head(v, `the type of the global ${global}`)}` +
      `declare global {\n  /** The computing layers of ${APP.name} (${file}.js) */\n  var ${global}: typeof import('./${file}.mjs');\n}\nexport {};\n`,
    version: v,
  };
}

if (process.argv[1] === import.meta.filename) {
  const i = process.argv.indexOf('--out'),
    name = APP.core.file,
    file = i > 0 ? path.resolve(process.argv[i + 1]) : path.join(ROOT, 'core', `${name}.js`),
    base = file.replace(/\.js$/, ''),
    core = buildCore();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(base + '.js', core.js);
  fs.writeFileSync(base + '.mjs', core.mjs);
  fs.writeFileSync(base + '.d.mts', core.dmts);
  fs.writeFileSync(base + '.d.ts', core.dts.replaceAll(`./${name}.mjs`, `./${path.basename(base)}.mjs`));
  console.log(
    `${path.relative(process.cwd(), base)}.{js,mjs,d.mts,d.ts}: ${APP.name} ${core.version}, ${coreFiles().length} files, ${Math.round(core.js.length / 1024)} KiB`,
  );
}
