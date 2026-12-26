// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// What the development scripts shared with LambdaPhi need to know of this app (the one file of them that is the
// app's own; see REUSE.md): its names, its sister app, and how its core is made. The files listed in SHARED
// (scripts/shared.ts) are the same file in GammaDelta and LambdaPhi and take everything particular from here.
import { bundle, PAGE_LAYER, scriptFiles, version } from './build.ts';

export const APP = {
  /** the name of the app, as the page shows it */
  name: 'GammaDelta',
  /** the title of the page */
  title: 'GammaDelta — Robust Control Simulator',
  /** its repository on GitHub */
  repo: 'm-koga/gammadelta',
  /** the folder of the sister app whose files it shares, cloned next to this one */
  sister: 'lambdaphi',
  /** the version of the app (the newest of the change log) */
  version,
  /** the core: the computing layers for other pages and programs (scripts/build-core.ts) */
  core: {
    /** the global the script of the core sets */
    global: 'GammaDeltaCore',
    /** the name of its files (.js, .mjs, .d.mts, .d.ts) */
    file: 'gammadelta-core',
    /** the files of src/ts in it, in order: the computing layers (below the page) */
    files: () => scriptFiles(PAGE_LAYER),
    /** the files of global types its declarations need (none: every type is imported) */
    globalTypes: [] as string[],
    /** the bundle of an entry of those files: a script or an ES module, minified, without the dictionary */
    bundle: (entry: string, format: 'iife' | 'esm') => bundle(entry, { minify: true, dictionary: false, format }),
  },
};
