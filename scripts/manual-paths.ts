// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Where the user manual is, and its languages (shared by scripts/manual.ts and scripts/manual-shots.ts)
import fs from 'node:fs';
import path from 'node:path';
import { LANGUAGES } from '../src/ts/015-languages.ts';

export type Lang = keyof typeof LANGUAGES;

export const ROOT = path.join(import.meta.dirname, '..');
export const MANUAL_DIR = path.join(ROOT, 'docs', 'manual');
export type MLang = Lang;
export const manualPath = (l: MLang) => path.join(MANUAL_DIR, `manual.${l}.md`);
/** The languages of the page (src/ts/015-languages.ts, in its order) whose manual is written; a language without
 *  one shows the English manual (npm run language lists it) */
export const MANUAL_LANGS = (Object.keys(LANGUAGES) as Lang[]).filter(l => fs.existsSync(manualPath(l)));
