# GammaDelta — Robust Control Simulator

[日本語](README.ja.md)

A simulator for a course of robust control that runs in the browser as one HTML page (`index.html`, no installation). It is the third of a family with [SigmaOmega](https://github.com/m-koga/sigmaomega) (classical control) and [LambdaPhi](https://github.com/m-koga/lambdaphi) (modern control), and the app of the textbook *Hands-On Robust Control*. The name comes from γ, the bound of the H∞ norm, and Δ, the uncertainty.

## Features (version 0.5)

- **Plants**: the two-inertia system (torsional resonance) with the motor or the load speed measured, a first-order lag, a mass-spring-damper system, a lag with an unstable zero, an unstable first-order system, a 2 × 2 distillation column and a 2 × 2 four-tank system, with their parameters. A plant of one's own can be entered as a state-space model (A, B, C, D as in MATLAB) or as transfer functions in s (a matrix of them for several inputs and outputs).
- **Norms and singular values** (panel): the singular values over frequency of $G$, $L$, $S$, $T$ or $KS$, the H∞ and H2 norms, the singular value decomposition at a chosen frequency with the principal directions and the condition number, and the gain in an input direction.
- **Controllers**: a PID controller, or the H∞ mixed-sensitivity controller of the weights $W_S$, $W_u$, $W_T$ (γ_opt by bisection, the controller for a γ a little above it).
- **Time responses** (panels): the outputs y (Time response) and the inputs u (Time response of the input, with the limit of |u| of the design specifications) to the reference, the disturbance and the noise.
- **Panels**: the gains of $S$ and $T$ under the bounds $1/|W_S|$ and $1/|W_T|$; the Bode diagram of the open loop (the gains of $G$, $K$ and $L = GK$, the phase of $L$); the Nyquist plot of $L$ with the circle of the vector margin; the step response; the performance evaluation (stability, γ_opt and γ, the H∞ norms of $S$, $T$ and of the weighted functions, the gain, phase and vector margins, the order of the controller).
- **Uncertainty of the plant** (card; the panel Set of plants and weight): a set of plants from ranges of up to two parameters and a dead time, its relative or additive errors, and a first-order weight $W_I$ that covers them, fitted at a click.
- **Robust stability** (panel): $|T|$ under $1/|W_I|$ and $|W_I T|$ with $\|W_I T\|_\infty$, the verdict of the small-gain theorem and the stability margin, and the plants of the set checked one by one; discs of uncertainty $|W_I L|$ on the Nyquist plot.
- **Robust performance and the limits** (panel): $|W_S S|$, $|W T|$ and their sum with the three verdicts (nominal performance, robust stability, robust performance), $\ln|S|$ on a linear axis with Bode's sensitivity integral, and the bounds from the unstable zeros and poles of $G$.
- **Interval polynomial** (card and panel): Kharitonov's four polynomials and their stability, and the value sets with the origin.
- **Multivariable robustness**: the relative gain array at a chosen frequency, the input sensitivity $S_I$ and complementary sensitivity $T_I$, the decoupler $G(0)^{-1}$ with PID, and gain errors at the input or the output of the plant in the simulation.
- **Screen** (as LambdaPhi): the menu bar (File, Plots to show, System setup, Analysis and design, Exercises, View settings, Help); the settings panel showing one section at a time, folded, widened or resized; the panels in rows, moved with ⠿, resized by their edges, hidden with ×, placed under the settings with ⇤ or opened in a separate window with ⧉, with the presets of View settings; a bar at the bottom of a phone; files of settings, exports (CSV, the block diagram as PNG or SVG, the plant, the controller and the generalized plant for MATLAB/Octave or Python) and the user manual (`docs/manual/`).
- **Block diagram** (panel): the system the settings describe, drawn from the parts they use (prefilter, controller, digital implementation, plant, gain errors, the uncertainty of the set of plants), with the structure of the controller (the terms of PID, the elements of loop shaping, K∞ and W₁, the weights of mixed sensitivity) and the values of its parameters; a click on a part goes to its setting.
- **Reference, Disturbance, Measurement noise, Actuator saturation** (sections of the settings): the saturation |u| ≤ u_max of every input, simulated step by step; a step, ramp or sine reference; a step or sine disturbance at the input or the output of the plant from a chosen time; measurement noise of a chosen standard deviation; the time response and the block diagram follow them.
- **Self-check exercises** (panel): fifteen kinds of problems solved by hand, by topic in the order of the textbook (sensitivity and margins, norms and singular values, models of uncertainty, robust stability, robust performance and the limits, several inputs and outputs, design, model reduction and digital control); a problem for each number, the check of the entries, the answer, the steps, and the problem put in the simulator.
- **Design tasks** (panel): a task of one's own from a kind and a number (first-order lag with a dead time, unstable first-order system, mass-spring-damper, two-inertia system), with specifications on the worst plant of the set, the verdicts, and a reference design.
- **Model reduction** (panel): balanced truncation of the controller with its Hankel singular values, the error bound and the error that keeps the loop stable.
- **Digital control** (panel): a sampling period (Tustin or zero-order hold) with the sampled step response, margins and the update equations of the controller (the reduced one when an order is set in Model reduction).
- **H∞ loop shaping** (controller and panel): the compensator of loop shaping as the weight W₁ and the Glover–McFarlane robust stabilization of G W₁; the shaped and achieved loops, γ_min, ε_max and ε, the order and poles of the controller.
- **Two degrees of freedom**: a prefilter of the reference F(s) = 1/(s/ω_F + 1)ⁿ for every controller.
- **Comparison of designs** (panel): up to four kept designs on the same plant and set, their step responses, nominal and worst measures, optionally with a limit of |u|.
- **Mixed-sensitivity design** (panel): the weighted functions |W_S S|, |W_u KS|, |W_T T| against γ and the term that sets it, |S|, |T|, |KS| against γ/|W|, the bandwidths of S and T, the peaks of |S|, |T| and |u|, the roll-off of K, the orders of G and the weights, and robust stability over the set of plants.
- **H∞ design** (panel): the levels of the bisection on γ with the reason of each failure, the Riccati solutions X∞, Y∞ and the coupling condition at the chosen γ, the order and poles of the controller; γ/γ_opt below 1 shows why no controller exists.
- **Classical loop shaping**: a compensator of gain, PI, lead or lag, notch and low-pass filter, with the bounds of $|L|$ from the weights on the Bode diagram.
- **Design specifications** (card; the panel Verdicts of the design specifications): limits on the overshoot, the settling time and the largest |u| of the step response, for the nominal plant and every plant of the set, with the verdicts of nominal performance, robust stability and robust performance.
- **Varying a parameter** (Variations of the plant (simulation)): the plant with one parameter multiplied by each of a few factors, with the controller of the nominal plant; their step responses and |S| over the nominal ones, and whether each closed loop is stable.
- Japanese and English; the settings are kept in the browser, and a link (File › Copy link) carries them.
- **Accuracy and speed**: the computations are checked against python-control and SLICOT, analytic solutions and the properties of the designs ([ACCURACY.md](ACCURACY.md)); a change of the settings is computed and drawn in 0.07–0.2 s on an ordinary laptop ([PERFORMANCE.md](PERFORMANCE.md)).

The computing layer already has more than the page shows yet: singular values of complex matrices, Lyapunov and Riccati equations, H∞ and H2 norms, H∞ synthesis for a general generalized plant, H∞ loop shaping (Glover–McFarlane), and balanced truncation. What comes next is in [PLAN.md](PLAN.md) (Japanese) and the specification in [SPEC.md](SPEC.md).

## Use

Open `index.html` in a browser. To build it from the sources: `npm ci`, then `npm run build`.

## Development

| Command | What it does |
| --- | --- |
| `npm run build` | builds `index.html` from `src/` |
| `npm test` | build, type check and the unit tests (`tests/*.test.ts`) |
| `npm run test:ui` | the browser tests (`ui/*.spec.ts`, Playwright) |
| `npm run test:all` | both |
| `npm run docs` | [MODULES.md](MODULES.md) (the map of the modules) and `CITATION.cff` |
| `npm run coverage` | the coverage of `src/ts` by file, by the unit tests and the browser tests (as LambdaPhi; `-- --unit` for the unit tests only): `coverage/summary.json`, `coverage/uncovered.txt` (functions never run), `coverage/uncovered-lines.txt` |
| `npm run core` | the computing layers as `core/gammadelta-core.js` (global `GammaDeltaCore`), `.mjs` and their types ([REUSE.md](REUSE.md)) |
| `npm run manual` | fills the generated blocks of the user manual (version, languages, contents); `-- --shots` retakes its screenshots (`docs/manual/img/`) |
| `npm run shared` | the files shared with LambdaPhi that differ from its clone next to this one (`-- --copy` copies them there) |
| `npm run accuracy` | the tables of [ACCURACY.md](ACCURACY.md) |
| `npm run reference` | the reference values from python-control and slycot (Python) |
| `npm run performance` | the tables of [PERFORMANCE.md](PERFORMANCE.md) (Chrome; about a minute) |

Source files: `src/ts/NNN-*.ts` are ES modules joined in the order of their numbers; the files below 400 are the computing layer (no page), the others build the page. [MODULES.md](MODULES.md) maps them (layers, imports, exports; made by `npm run docs`), and `tests/modules.test.ts` checks their rules (at most 600 lines a file and 80 a function, few imports and exports, every export used). See `.claude/skills/gammadelta-dev/SKILL.md` (Japanese) for the details.

| File | Contents |
| --- | --- |
| `030-matrix.ts` | matrices, eigenvalues, matrix exponential (the same file as LambdaPhi's) |
| `031-complex.ts`, `032-svd.ts` | complex matrices; singular value decomposition (one-sided Jacobi) |
| `033-riccati.ts` | Lyapunov and Riccati equations |
| `034-ss.ts` | state-space models, connections, LFT, S and T |
| `035-norms.ts` | H∞ norm (Bruinsma–Steinbuch) and H2 norm |
| `036-hinf.ts` | H∞ synthesis (DGKF) and the generalized plant of mixed sensitivity |
| `037-loopshaping.ts` | H∞ loop shaping |
| `038-balred.ts` | Hankel singular values and balanced truncation |
| `039-kharitonov.ts` | Kharitonov's polynomials, the value set and the test of an interval polynomial |
| `040-parser.ts`, `041-rational.ts` | numbers and matrices written as in MATLAB (the same file as LambdaPhi's); transfer functions written in s, in their lowest terms |
| `050-models.ts` … `090-analysis.ts` | example plants and weights, the entered plant and the plant of the settings (`051`), the kinds of the signals (`056`) and of the settings (`059`), settings, step response, the reference, disturbance and noise and the response of a loop to them (`072`), discrete-time systems and the sampled loop (`071`), the controller of the settings (`082`), norms and singular values (`083`), links, stability margins (`085`), design specifications and the step of a loop (`086`), models of uncertainty and their weights as systems (`087`), robust stability, the plants of the set, the gain errors and the varied parameter (`088`), robust performance and the limits (`089`), results |
| `052-quiz-kinds.ts`, `073-quiz-base.ts` … `076-quiz.ts` | the self-check exercises: their kinds and names, what a kind is made of and the checking of an entry, the kinds of chapters 2–5 (`074`) and 5–14 (`075`), their table (`076`); the panel in `429` |
| `057-panels.ts`, `058-layout.ts` | the table of the panels; the layout of the panels in rows (as LambdaPhi) |
| `091-tf.ts` | the transfer functions of a state-space system, each entry in its lowest terms with its poles and zeros |
| `093-genplant.ts` | the generalized plant of the settings (mixed sensitivity with the channel of the uncertainty, or H∞ loop shaping) with its parts named |
| `094-block-diagram.ts` … `098-diagram.ts` | the block diagram (SVG): its parts and drawing toolkit (`094`), the controller (`096`), the generalized plant (`097`), the control system (`098`); the texts of the exported files (`095`) |
| `400-dom.ts` … `990-init.ts` | the page: the settings panel and its events (`420`, `422`) with the sketches of the example plants (`415`) and the tabs of the card Controller (`418`), the menus (`405`, `424`, `450`, `492`), the layout, its handles and where a dragged panel goes (`487`–`490`), the separate windows (`494`), the manual (`480`), the views of the panels (`430`–`439`, with their toolkit `412`, each registering in `408` its drawing, which `update()` of `440` draws, and its inputs; the norms in `431`) |

### How to extend

Most things are one entry of a table; the type checker and the tests find what is missing.

| To add | What to write |
| --- | --- |
| an example plant | an entry of `MODELS` (`050-models.ts`); its name and the names of its parameters in `src/i18n.json` (`tests/kinds.test.ts` runs every kind of controller on it) |
| a kind of controller | an entry of `CONTROLLERS` (`059-kinds.ts`: its name and what it uses) and of `DESIGNS` (`082-controller.ts`: how it is made) |
| a panel | an entry of `PANELS` (`057-panels.ts`: its name, its group in Plots to show or `analysis`), its section `id="panel-<id>"` in `src/index.html` with an empty `<h3></h3>` (its name is written there) and its drawing, `addView('<id>', …)` in a file of the views (`430`–`439`); `tests/panels.test.ts` checks the three |
| a section of the settings | an entry of `CARD_NAMES` (`059-kinds.ts`, in the order of the menu System setup) and its card `<section class="scard" data-card="<key>">` with an empty `<h2></h2>` in `src/index.html`; its numbers in `NUMBERS` (`422-settings-events.ts`) |
| a kind of reference or disturbance | `REF_NAMES` or `DIST_NAMES` (`056-signal-kinds.ts`) and its generator in `GENERATORS` (`072-signals.ts`) |
| a kind of self-check exercise | `QUIZ_NAMES` (`052-quiz-kinds.ts`), its entry in `074-quiz-loops.ts` or `075-quiz-design.ts`, and its topic in `EXER_TOPICS` (`059-kinds.ts`) |
| a kind of design task | `TASK_KINDS` (`059-kinds.ts`) and its entry of `TASKS` (`092-task.ts`) |
| a language | an entry of `LANGUAGES` (`015-languages.ts`) and its text of every entry of `src/i18n.json` |

A string of the page given to `T()` from a table is listed above the table as `// T: …` (the test of the translations reads it).

Tests: `tests/core.test.ts` (against python-control/SLICOT), `tests/hinf.test.ts` (H∞ synthesis, loop shaping, Kharitonov), `tests/state.test.ts` (settings, links, results), `tests/margins.test.ts` (stability margins), `tests/norms.test.ts` (norms and singular values), `tests/uncertainty.test.ts` (models of uncertainty), `tests/robust.test.ts` (robust stability, interval polynomials), `tests/performance.test.ts` (robust performance, sensitivity integral, bounds), `tests/mimo.test.ts` (RGA, decoupler, gain errors), `tests/specs.test.ts` (design specifications), `tests/shape.test.ts` (loop shaping), `tests/mixed.test.ts` (evaluation of mixed sensitivity), `tests/hls.test.ts` (H∞ loop shaping, prefilter, limited input, comparison), `tests/mimo-robust.test.ts` (four-tank system, aligned weight, gain-error corners), `tests/impl.test.ts` (reduction, discretization, sampled loop), `tests/quiz.test.ts` (self-check exercises against the simulator), `tests/task.test.ts` (design tasks), `tests/block-diagram.test.ts` (block diagram), `tests/layout.test.ts` (layout of the panels, exported files), `tests/structure.test.ts` (module order, license lines, dictionary, build, no repeated code), `tests/modules.test.ts` (sizes, imports and exports of the modules, MODULES.md and CITATION.cff), `tests/genplant.test.ts` (generalized plant), `tests/tf.test.ts` (transfer functions), `tests/panels.test.ts` (each panel in the table, the page and the views), `tests/kinds.test.ts` (each kind of controller on each example plant), `ui/page.spec.ts` (the settings and their results in every panel), `ui/layout.spec.ts` (moving and sizing the panels, presets, under the settings, the bar of a smartphone), `ui/windows.spec.ts` (separate windows), `ui/export.spec.ts` (the menu File), `ui/settings.spec.ts` (the inputs of the settings), with their common setup in `ui/fixtures.ts`.

## License

Apache License 2.0 (`LICENSE`). Copyright 2026 Masanobu Koga (Kyushu Institute of Technology).
