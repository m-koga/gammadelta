# Contributing to GammaDelta

English | [日本語](CONTRIBUTING.ja.md)

Thank you for your interest. Bug reports, corrections of the manual or the translations, and improvements are welcome as GitHub issues and pull requests.

## Setting up

- Node.js 22.18 or later (the build uses Node's built-in type stripping), then `npm ci`.
- Browser tests use Chromium: `npx playwright install chromium`, or set `CHROME_PATH` to an installed Chrome.
- Only to make the reference values of the tests again: Python 3 with `control` and `slycot` (`pip install control slycot`).

## Building and testing

```
npm run build      # build index.html from src/
npm test           # build, type-check, unit tests
npm run test:ui    # browser tests (Playwright)
npm run format     # format the TypeScript files (CI checks npm run format:check)
npm run docs       # regenerate MODULES.md and CITATION.cff
npm run manual     # regenerate the generated blocks of the user manual (-- --shots: its screenshots too)
npm run accuracy   # compare the results with python-control, SLICOT and analytic solutions (the tables of ACCURACY.md)
npm run performance  # measure the times in Chrome (the tables of PERFORMANCE.md)
npm run shared     # the files shared with LambdaPhi that differ from ../lambdaphi
```

All of `npm test`, `npm run test:ui`, `npm run check` and `npm run format:check` must pass; GitHub Actions runs them on every pull request. README.md lists every test file and every source file.

## Rules

- **Edit the sources, not the generated files.** `index.html`, `MODULES.md`, `CITATION.cff` and the generated blocks of `docs/manual/*.md` are written by the build; regenerate them (`npm run build`, `npm run docs`, `npm run manual`), also after resolving a merge conflict. The PNG icons are made from `src/icon.svg` by `npm run icon`.
- **Version and change log.** Every change of the app gets a new version at the top of `CHANGELOG` in `src/ts/010-changelog.ts` (Semantic Versioning: 2nd number for new features, 3rd for fixes and wording), with the same items in English (`en`) and Japanese (`ja`).
- **Languages.** UI strings, code comments and test names are in English; UI strings are translated into Japanese through `src/i18n.json` (`tests/structure.test.ts` checks that every text has its translation and that no entry is left unused). The user manual is written in every language of the page (`docs/manual/manual.<lang>.md`, with the names of the screen of that language; `tests/manual.test.ts`); a change of the manual is made in every language, and its screenshots are retaken with `npm run manual -- --shots`. README, SPEC, ACCURACY, PERFORMANCE and CONTRIBUTING exist in English and Japanese: update both.
- **Extending.** A new example plant, kind of controller, panel, section of the settings, kind of reference or disturbance, self-check exercise, design task, export or language is one entry of its table: see "Extending" in README. Then add the translations of its names, describe it in the manual of every language, and update SPEC and README in both languages. The type checker and the tests point at what is missing (`tests/kinds.test.ts`, `tests/panels.test.ts`, `tests/structure.test.ts`, `tests/manual.test.ts`).
- **Specification and plan.** When a change alters what `SPEC.md` / `SPEC.ja.md` describe, update both. The plan and its progress are in `PLAN.md` (Japanese).
- **The textbook.** The textbook *Hands-On Robust Control* (`m-koga/gammadelta-textbook`) depends on the global `S`, `loadScenarioFromURL`, `<meta name="version">`, the languages in `src/ts/015-languages.ts`, the scenario in a link `#lang=…&s=…` (`src/ts/080-scenario.ts`) and the computing layers of `npm run core`, of which it uses the public API of `scripts/core-api.ts`. Do not change these without saying so.
- **Reuse.** No two files export the same name, and a name other pages need goes into the public API (`scripts/core-api.ts`). Code written twice becomes one function (`tests/structure.test.ts`). The files in `SHARED` (`scripts/shared.ts`) are the same file in LambdaPhi: change them so that they stay so (what is particular to GammaDelta goes to `scripts/app.ts`), and copy them with `npm run shared -- --copy` ([REUSE.md](REUSE.md)).
- **The computing layer computes; the page shows.** The files of `src/ts` below 400 never touch the page; a number a panel shows is worked out there (with a unit test) and drawn by the view of the panel.
- **Files and function length.** A file of `src/ts` holds one topic, named in its title, and its number says its layer (see "Structure of the script" in README); a new file takes a free number in its layer, and a file imports only from lower numbers. A file is at most 600 lines and a function at most 80, with at most 14 imports and 16 exports, every export used outside its file (`tests/modules.test.ts`); split a longer one into named parts.
- **Numerical accuracy.** A change of the computation must keep `tests/core.test.ts`, `tests/accuracy.test.ts` and `tests/hinf.test.ts` passing. Run `npm run accuracy` and update the tables in `ACCURACY.md` and `ACCURACY.ja.md` when the results change.
- **Time efficiency.** A change of the computation or the drawing must keep `tests/timing.test.ts` passing. When the times change noticeably, run `npm run performance` and update the tables in `PERFORMANCE.md` and `PERFORMANCE.ja.md`.
- **License headers.** Every new source file starts with `SPDX-License-Identifier: Apache-2.0` and `Copyright 2026 Masanobu Koga` as two comment lines (`tests/structure.test.ts`).

## Maintenance

- **Dependencies.** Dependabot (`.github/dependabot.yml`) opens a pull request once a week when the development tools (npm) or the GitHub Actions have new versions; minor and patch updates come grouped. Merge it when the tests pass.
- **Coverage.** `npm run coverage` measures which code the unit and browser tests run (`coverage/uncovered.txt` lists the functions never run, `coverage/uncovered-lines.txt` the lines). Keep new code covered by a test.
- **Releases** are made by the maintainer by pushing a version tag (see "Versions and change log" in README.md).

## License of contributions

GammaDelta is licensed under the Apache License 2.0 ([LICENSE](LICENSE)). Unless you state otherwise, a contribution you submit is licensed under the same terms (section 5 of the license).

## For the maintainer

`CLAUDE.md` and `.claude/` hold the procedure for the maintainer's AI coding assistant; contributors can ignore them.
