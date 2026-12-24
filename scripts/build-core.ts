// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The computing layer (src/ts files below 400) as one script for other pages, as the textbook's Web edition uses
// it: core/gammadelta-core.js defines the global GammaDeltaCore, core/gammadelta-core.mjs is an ES module.
//   Usage: npm run core
import fs from 'node:fs';
import path from 'node:path';
import { bundle, entry, PAGE_LAYER, scriptFiles, version } from './build.ts';

const OUT = path.join(import.meta.dirname, '..', 'core');
fs.mkdirSync(OUT, { recursive: true });
const files = scriptFiles(PAGE_LAYER),
  head = `/* GammaDeltaCore ${version()}: the computing layer of GammaDelta (Apache-2.0, Copyright 2026 Masanobu Koga) */\n`;
fs.writeFileSync(
  path.join(OUT, 'gammadelta-core.js'),
  head + bundle(`const GammaDeltaCore = (globalThis.GammaDeltaCore = {});\n` + entry(files, 'GammaDeltaCore')),
);
fs.writeFileSync(
  path.join(OUT, 'gammadelta-core.mjs'),
  head + bundle(files.map(f => `export * from './${f}';`).join('\n'), { format: 'esm' }),
);
console.log(`core/gammadelta-core.js and .mjs: ${files.length} files, v${version()}`);
