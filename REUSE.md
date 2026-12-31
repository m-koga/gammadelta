<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# Reuse

GammaDelta can be reused in two ways: its computing layers as a library for other pages and programs (the core), and
the files it shares with its sister app LambdaPhi (`m-koga/lambdaphi`).

## The core

`npm run core` writes four files to `core/`:

| File | What it is |
| --- | --- |
| `gammadelta-core.js` | A script that sets the global `GammaDeltaCore` (`<script src="gammadelta-core.js">` in a page) |
| `gammadelta-core.mjs` | The same as an ES module: `import * as GD from './gammadelta-core.mjs'`, in a page or in Node |
| `gammadelta-core.d.mts` | Its types, with the comments of the source |
| `gammadelta-core.d.ts` | The type of the global `GammaDeltaCore`, for a script of a page |

`node scripts/build-core.ts --out <dir>/<name>.js` writes them elsewhere (the textbook's tools do so). The core holds
every exported name of the computing layers (`APP.core.files()` in `scripts/app.ts`, the files below 400), read live
(`S` is the current settings), and `version`. It needs no page; its texts are in English. Only the names of the
**public API** (`CORE_API` in `scripts/core-api.ts`) are promised from one version to the next; the others may change.
The globals of the page that other pages use (`PAGE_API`: `lastResult`, `loadScenarioFromURL`) are listed there too.
`tests/core-api.test.ts` checks that every name is there, that the module runs in Node and computes as the page does,
and that the types check a program and a page script that use them.

```js
import * as GD from './gammadelta-core.mjs';
const r = GD.analyze(GD.defaultState());
console.log(r.norms.T, r.margins?.pm); // ‖T‖∞ and the phase margin of the first example
```

The textbook built on GammaDelta (*Hands-On Robust Control*, `m-koga/gammadelta-textbook`) uses the core for its
figures and the interactive parts of its Web edition, and the public API in its data. To rename or remove a name of
the public API, change the textbook in the same step.

## The files shared with LambdaPhi

The files listed in `SHARED` (`scripts/shared.ts`) are the same file in GammaDelta and LambdaPhi: the matrices and the
parser of numbers (`030`, `040`, with the test of the parser), the menus, the separate windows and the bar of a phone (`405`, `406`, `489`), and the
build of the core with its test (which LambdaPhi also shares with SigmaOmega). What is particular to an app is in its
own files (`scripts/app.ts`: its names, its sister, how its core is made), never in a shared file, which names neither
app (`tests/shared.test.ts`).

- `npm run shared` lists the shared files that differ from LambdaPhi's (cloned next to this repository);
  `npm run shared -- --copy` copies GammaDelta's there. A change of a shared file is made in both apps (then run both
  apps' tests); with LambdaPhi cloned next to it, `tests/shared.test.ts` fails while they differ.
- To share another file, make it the same in both apps (what differs goes to each app's own files) and add it to
  `SHARED` in both copies of the list it concerns.
