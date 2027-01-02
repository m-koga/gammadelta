# Modules of GammaDelta

> Made by `npm run docs` (`scripts/modules.ts`) from the files of `src/ts`: do not edit it. The rules (a file
> imports only from files with lower numbers; the files below 400 do not touch the page; at most 600 lines a
> file and 80 a function; at most 14 files imported and 16 names exported by a file, but the shared toolkits;
> every export used outside its file) are checked by `tests/modules.test.ts`.

## Layers

An arrow goes from a layer to a layer it imports from, with the number of imports.

```mermaid
flowchart TD
  basics["basics 010–049"]
  model["model 050–069"]
  computing["computing 070–399"]
  pagebasics["page basics 400–419"]
  page["page 420–989"]
  startup["start-up 990–999"]
  model -->|10| basics
  computing -->|106| basics
  computing -->|52| model
  pagebasics -->|10| basics
  pagebasics -->|5| computing
  pagebasics -->|5| model
  page -->|45| basics
  page -->|58| model
  page -->|179| pagebasics
  page -->|54| computing
  startup -->|1| basics
  startup -->|1| model
  startup -->|1| computing
  startup -->|10| page
  startup -->|1| pagebasics
```

## basics (010–049)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `010-changelog.ts` | Change log |  | 1 | 095 482 |
| `015-languages.ts` | Languages: the languages of the page |  | 1 | 020 410 460 |
| `020-i18n.ts` | Internationalization: the dictionary and T() | 015 | 7 | 49 files |
| `030-matrix.ts` | Matrices: arithmetic, linear equations, the matrix exponential and eigenvalues |  | 20 | 43 files |
| `031-complex.ts` | Complex matrices | 030 | 14 | 032 034 035 045 071 083 089 |
| `032-svd.ts` | The singular value decomposition | 030 031 | 6 | 035 038 043 048 082 083 084 090 099 105 431 |
| `033-riccati.ts` | Lyapunov and Riccati equations | 030 | 10 | 035 036 037 038 082 100 102 103 105 |
| `034-ss.ts` | Systems in state space and their connections | 030 031 | 16 | 43 files |
| `035-norms.ts` | Norms of systems | 030 031 032 033 034 | 5 | 16 files |
| `036-hinf.ts` | H∞ control | 030 033 034 035 | 4 | 038 048 049 082 100 101 105 106 |
| `037-loopshaping.ts` | H∞ loop shaping (Glover and McFarlane) | 030 033 034 | 3 | 082 093 |
| `038-balred.ts` | Balanced truncation | 030 032 033 034 035 036 | 6 | 048 082 100 101 105 |
| `039-kharitonov.ts` | Parametric uncertainty: Kharitonov's theorem | 030 | 7 | 089 090 091 |
| `040-parser.ts` | Parser: numbers, expressions with parameters, and matrices | 030 | 7 | 041 051 055 425 |
| `041-rational.ts` | Transfer functions written as expressions in s | 030 040 | 4 | 051 |
| `042-tex.ts` | The format and the TeX of numbers and polynomials |  | 4 | 407 412 |
| `043-ulft.ts` | Uncertain matrices and systems as LFTs | 030 032 034 | 14 | 045 046 049 054 099 |
| `044-sdp.ts` | Semidefinite programs (LMIs) | 030 | 6 | 045 048 055 100 101 104 |
| `045-mu.ts` | The structured singular value μ | 030 031 034 043 044 | 4 | 049 099 |
| `046-param-margin.ts` | The stability margin of real parameters | 030 034 043 | 1 | 099 100 |
| `047-dfit.ts` | Fitting a magnitude with a rational function | 030 034 | 2 | 049 |
| `048-hinflmi.ts` | H∞ control by LMIs | 030 032 034 035 036 038 044 | 1 | 049 101 106 |
| `049-dk.ts` | μ synthesis by D–K iteration | 030 034 035 036 043 045 047 048 | 1 | 107 108 428 |

## model (050–069)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `050-models.ts` | Example plants, controllers and weights | 034 | 14 | 16 files |
| `051-entered-plant.ts` | A plant entered by the user, and the plant of the settings | 030 034 040 041 050 | 10 | 060 061 088 090 092 094 101 103 420 422 426 442 |
| `052-quiz-kinds.ts` | The kinds of self-check exercise and their names |  | 4 | 059 060 061 074 075 076 077 429 492 |
| `054-umodels.ts` | The example plants with uncertain real parameters (LFTs) | 034 043 | 2 | 099 420 |
| `055-lmi-plane.ts` | LMIs of two variables | 030 040 044 | 7 | 060 061 425 |
| `056-signal-kinds.ts` | The kinds of the reference, of the disturbance and of the noise |  | 6 | 060 061 072 088 |
| `057-panels.ts` | The panels of the views: one table |  | 14 | 058 060 061 073 077 408 440 487 490 492 494 |
| `058-layout.ts` | The layout of the panels: rows of panels, their widths and heights, the width of the settings | 057 | 17 | 487 490 |
| `059-kinds.ts` | The kinds of the settings | 052 | 15 | 17 files |
| `060-state.ts` | The settings S | 050 051 052 055 056 057 059 | 11 | 53 files |
| `061-read-state.ts` | The fields of the settings, and reading a saved or linked state | 050 051 052 055 056 057 059 060 | 8 | 080 419 422 440 450 |

## computing (070–399)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `070-response.ts` | Time response | 030 034 | 3 | 072 086 101 |
| `071-discrete.ts` | Discrete-time systems | 030 031 034 | 7 | 090 106 107 |
| `072-signals.ts` | The reference, the disturbance and the measurement noise, and the time response | 030 034 056 070 | 6 | 077 088 090 092 102 430 |
| `073-quiz-base.ts` | Self-check exercises: what a kind is made of, and the checking of an entry | 057 060 | 14 | 074 075 076 077 429 |
| `074-quiz-loops.ts` | Self-check exercises: sensitivity, margins, norms, uncertainty and robust stability | 020 052 073 | 1 | 077 |
| `075-quiz-design.ts` | Self-check exercises: Kharitonov, the limits, several loops, weights, reduction and sampling | 020 052 073 | 1 | 077 |
| `076-quiz-robust2.ts` | Self-check exercises of the second textbook | 052 073 | 1 | 077 |
| `077-quiz.ts` | Self-check exercises: the table of the kinds | 052 057 060 072 073 074 075 076 | 4 | 429 |
| `080-scenario.ts` | Scenarios and links | 020 060 061 | 2 | 450 990 |
| `081-box-search.ts` | The worst point of a box |  | 2 | 099 |
| `082-controller.ts` | The controller of the settings | 030 032 033 034 035 036 037 038 050 059 060 | 8 | 090 093 099 103 107 |
| `083-norm-info.ts` | Norms and singular values of a system | 030 031 032 034 035 059 | 2 | 090 |
| `084-mixed.ts` | The evaluation of a mixed-sensitivity design | 032 034 | 3 | 090 438 |
| `085-margins.ts` | Stability margins of a SISO loop | 030 034 | 4 | 090 103 |
| `086-specs.ts` | Design specifications | 034 035 070 | 7 | 090 092 099 105 106 107 |
| `087-uncertainty.ts` | Models of uncertainty: a set of plants and the weight that covers it | 034 | 9 | 088 090 093 099 422 |
| `088-robust.ts` | Robust stability and the plants of the set | 030 034 035 051 056 060 072 087 | 7 | 090 092 |
| `089-performance.ts` | Robust performance and the limits of performance | 030 031 034 035 039 | 5 | 090 091 |
| `090-analysis.ts` | The results of the settings | 030 032 034 035 039 050 051 059 060 071 072 082 083 084 085 086 087 088 089 | 3 | 32 files |
| `091-tf.ts` | Transfer functions of a state-space system | 030 034 039 089 | 3 | 449 |
| `092-task.ts` | Design tasks | 034 050 051 059 060 072 086 088 090 | 6 | 434 492 |
| `093-genplant.ts` | The generalized plant of the settings, in state space | 030 034 037 050 059 060 082 087 090 | 4 | 432 448 449 |
| `094-block-diagram.ts` | The block diagrams: their parts and the drawing toolkit | 020 051 059 060 | 17 | 096 097 098 407 433 448 |
| `095-export.ts` | The results as files | 010 030 034 090 | 4 | 448 |
| `096-diagram-controller.ts` | The block diagram of the controller | 020 059 094 | 3 | 098 |
| `097-diagram-plant.ts` | The block diagram of the generalized plant | 020 059 094 | 1 | 098 |
| `098-diagram.ts` | The block diagram of the control system | 020 094 096 097 | 1 | 433 448 |
| `099-structured.ts` | Structured uncertainty: the loop M–Δ of the uncertain real parameters | 030 032 034 035 043 045 046 050 054 060 081 082 086 087 | 16 | 100 103 105 107 108 109 426 427 428 445 |
| `100-lmi-analysis.ts` | Analysis with LMIs | 030 033 034 035 036 038 044 046 060 090 099 | 10 | 109 423 |
| `101-lmi-design.ts` | Design with LMIs | 030 034 035 036 038 044 048 050 051 060 070 | 6 | 104 109 441 |
| `102-h2-kalman.ts` | H2 control and the Kalman filter | 030 033 034 035 072 | 8 | 103 107 442 |
| `103-lqg-ltr.ts` | LQG and loop transfer recovery | 030 033 034 051 060 082 085 099 102 | 6 | 109 443 |
| `104-lpv.ts` | Gain scheduling and LPV | 030 044 050 060 101 | 6 | 109 444 |
| `105-reduction.ts` | Model and controller reduction | 030 032 033 034 035 036 038 050 060 086 099 | 11 | 107 109 445 |
| `106-sampled.ts` | Sampled-data systems | 030 034 035 036 048 050 071 086 | 14 | 109 446 |
| `107-robcomp.ts` | The comparison of the robust designs | 034 049 050 060 071 082 086 099 102 105 | 8 | 109 447 |
| `108-dk-run.ts` | D–K iteration of the settings | 034 049 060 099 | 2 | 109 428 |
| `109-work.ts` | The heavy computations of the panels, and the worker that runs them | 020 034 060 090 099 100 101 103 104 105 106 107 108 | 5 | 411 |

## page basics (400–419, the page)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `400-dom.ts` | The page: elements, translation of the page, messages | 020 090 | 8 | 45 files |
| `401-hooks.ts` | Hooks: the named moments where a later file adds what it does |  | 3 | 411 440 460 489 490 492 494 |
| `402-tables.ts` | The tables of the panels | 020 400 | 4 | 15 files |
| `405-menu.ts` | A menu of the toolbar: a list opened under its button | 400 | 2 | 424 450 460 492 990 |
| `406-windows.ts` | The separate windows open now: which panel each holds |  | 4 | 480 487 490 494 |
| `407-tex.ts` | Formulas typeset in TeX (MathJax), as in LambdaPhi | 042 094 400 | 4 | 420 426 432 449 |
| `408-panel-views.ts` | The views of the panels: one table they register in | 057 060 090 | 5 | 27 files |
| `410-plot.ts` | Plots on a canvas | 015 020 | 3 | 20 files |
| `411-worker.ts` | The heavy computations in Web Workers | 020 109 401 | 7 | 413 423 427 428 441 443 444 445 446 447 |
| `412-view-kit.ts` | The toolkit of the views: colours, numbers, ranges of dB, empty plots | 042 400 410 | 10 | 22 files |
| `413-later.ts` | The heavy computations of a panel, after the page is drawn | 020 060 090 400 411 | 8 | 423 427 428 441 443 444 445 446 447 |
| `415-plant-sketch.ts` | The sketch of the plant in the card Plant | 020 | 1 | 420 |
| `418-ctrl-tabs.ts` | The tabs of the card Controller | 400 | 2 | 420 422 |
| `419-setting-inputs.ts` | The inputs of the settings | 020 060 061 400 | 9 | 19 files |

## page (420–989, the page)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `420-settings.ts` | The settings panel | 020 050 051 054 059 060 400 407 408 415 418 419 | 6 | 422 429 434 439 443 450 460 990 |
| `422-settings-events.ts` | The events of the settings panel | 020 051 059 060 061 087 400 408 418 419 420 | 1 | 990 |
| `423-lmi-analysis-view.ts` | The panel Analysis with LMIs | 020 060 090 100 400 402 408 410 411 412 413 419 | 0 |  |
| `424-settings-cards.ts` | The menu "System setup": the sections of the settings, one shown at a time | 059 060 400 405 | 3 | 433 440 490 494 |
| `425-lmi-view.ts` | The panel Linear matrix inequalities | 020 040 055 060 090 400 402 408 410 412 419 | 0 |  |
| `426-ulft-views.ts` | The panels Structure of the uncertainty and Parameter plane | 020 051 060 090 099 400 402 407 408 410 412 419 | 2 | 427 428 447 |
| `427-mu-view.ts` | The panel Structured singular value μ | 020 060 090 099 400 402 408 410 411 412 413 419 426 | 0 |  |
| `428-dk-view.ts` | The panel D–K iteration | 020 049 060 090 099 108 400 408 410 411 412 413 419 426 | 1 | 445 |
| `429-quiz-view.ts` | The panel Self-check exercise: the problem, the entries, the check, the steps | 020 052 060 073 077 400 408 420 | 0 |  |
| `430-views.ts` | The panels: plots and the table of results | 020 060 072 090 400 402 408 410 412 419 | 0 |  |
| `431-norm-views.ts` | The panel Norms and singular values | 020 032 060 090 400 402 408 410 412 419 | 0 |  |
| `432-ss-views.ts` | The panels of the models in state space | 020 034 060 090 093 400 407 408 412 | 0 |  |
| `433-block-view.ts` | The panel Block diagram | 020 060 094 098 400 408 419 424 | 0 |  |
| `434-task-views.ts` | The panel Design task | 020 059 060 090 092 400 408 412 419 420 | 0 |  |
| `435-robust-views.ts` | The panels Robust stability, Robust performance and Interval polynomial | 020 060 090 400 402 408 410 412 | 0 |  |
| `436-red-disc-views.ts` | The panels Model reduction and Digital control | 020 060 090 400 402 408 410 412 419 | 0 |  |
| `437-hinf-views.ts` | The panel H∞ design | 020 090 400 402 408 410 412 | 0 |  |
| `438-mix-views.ts` | The panel Mixed-sensitivity design | 020 084 090 400 402 408 410 412 | 0 |  |
| `439-hls-views.ts` | The panels H∞ loop shaping and Comparison of designs | 020 060 090 400 402 408 410 412 419 420 | 0 |  |
| `440-update.ts` | update(): the results of S on the page | 057 060 061 090 400 401 408 424 | 4 | 450 460 990 |
| `441-lmi-design-view.ts` | The panel Design with LMIs | 020 060 090 101 400 402 408 410 411 412 413 419 | 0 |  |
| `442-h2-kalman-view.ts` | The panel H2 control and the Kalman filter | 020 030 050 051 060 090 102 400 402 408 410 412 419 | 0 |  |
| `443-lqg-view.ts` | The panel LQG and loop transfer recovery | 020 060 090 103 400 408 410 411 412 413 419 420 | 0 |  |
| `444-lpv-view.ts` | The panel Gain scheduling and LPV | 020 030 050 060 090 104 400 402 408 410 411 412 413 419 | 0 |  |
| `445-kred-view.ts` | The panel Controller reduction | 020 060 090 099 105 400 402 408 410 411 412 413 419 428 | 0 |  |
| `446-sdata-view.ts` | The panel Sampled-data control | 020 034 060 090 106 400 408 410 411 412 413 419 | 0 |  |
| `447-robcomp-view.ts` | The panel Comparison of the robust designs | 020 034 060 090 107 400 408 410 411 412 413 426 | 0 |  |
| `448-export.ts` | Saving files, and the export of the results | 020 060 090 093 094 095 098 400 | 3 | 450 |
| `449-tf-views.ts` | The panels of the models as transfer functions | 020 030 034 059 060 090 091 093 400 407 408 412 | 0 |  |
| `450-files.ts` | The menu File: links and files (the settings in the address of the page or in a JSON file) | 020 060 061 080 400 405 420 440 448 | 1 | 990 |
| `460-language.ts` | The language of the page | 015 020 400 401 405 420 440 | 2 | 990 |
| `480-manual.ts` | The user manual | 020 400 406 | 4 | 494 990 |
| `482-change-log.ts` | The change log (the version button of the header) | 010 020 400 | 1 | 990 |
| `487-panel-drop.ts` | Where a dragged panel goes | 057 058 400 406 | 10 | 490 |
| `488-panel-handles.ts` | The handles of the panels: dragged with the pointer, stepped with the arrow keys |  | 4 | 490 |
| `489-phone-bar.ts` | The bar at the bottom of a smartphone: the settings or the views | 400 401 | 3 | 490 492 |
| `490-panel-layout.ts` | Moving the panels and changing their sizes (the layout on the page) | 057 058 060 400 401 406 424 487 488 489 | 4 | 492 494 990 |
| `492-panel-menus.ts` | The menus of the panels: Plots to show, Analysis and design, Exercises, View settings | 020 052 057 059 060 092 400 401 405 489 490 | 1 | 990 |
| `494-panel-windows.ts` | Panels and sections of the settings in separate windows (as in SigmaOmega) | 020 057 059 400 401 406 424 480 490 | 1 | 990 |

## start-up (990–999, the page)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `990-init.ts` | Start-up | 020 060 080 405 420 422 440 450 460 480 482 490 492 494 | 1 |  |

## Elements of the page used by more than one file

Every other element with an id is read and written by one file only (the ids built in the script are not listed).

| Element | Files |
|---|---|
| `#gerrBox` | `420-settings.ts`, `422-settings-events.ts` |
| `#khHi` | `420-settings.ts`, `422-settings-events.ts` |
| `#khLo` | `420-settings.ts`, `422-settings-events.ts` |
| `#panels` | `487-panel-drop.ts`, `494-panel-windows.ts` |
| `#pidWeightNote` | `418-ctrl-tabs.ts`, `420-settings.ts` |
| `#settings` | `487-panel-drop.ts`, `490-panel-layout.ts`, `990-init.ts` |
| `#taskKind` | `434-task-views.ts`, `492-panel-menus.ts` |
| `#taskNo` | `434-task-views.ts`, `492-panel-menus.ts` |
| `#taskStart` | `434-task-views.ts`, `492-panel-menus.ts` |
| `#uncBox` | `420-settings.ts`, `422-settings-events.ts` |
| `#underSettings` | `487-panel-drop.ts`, `490-panel-layout.ts` |
| `#varyBox` | `420-settings.ts`, `422-settings-events.ts` |

## Hooks

A file tells the other files of a moment, without importing them, by running a hook of `401-hooks.ts` (`emit`); the files that act then add to it (`on`).

| Hook | Run by | Added to by |
|---|---|---|
| `viewsChanged` | `489-phone-bar.ts`, `490-panel-layout.ts`, `492-panel-menus.ts`, `494-panel-windows.ts` | `440-update.ts` |
| `languageChanged` | `460-language.ts` | `411-worker.ts`, `492-panel-menus.ts` |
