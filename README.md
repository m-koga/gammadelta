<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
<img src="src/icon.svg" width="96" alt="GammaDelta icon">

# GammaDelta — Robust Control Simulator

English | [日本語](README.ja.md)

GammaDelta is a simulator of robust control that runs in the browser, for a course of robust control and its textbook
*Hands-On Robust Control*. Its name comes from γ, the bound of the H∞ norm, and Δ, the uncertainty. It is the third app
of a family with [SigmaOmega](https://github.com/m-koga/sigmaomega) (classical control) and
[LambdaPhi](https://github.com/m-koga/lambdaphi) (modern control), made the same way and with the same screen. The
published page is a single file, `index.html`, with every computation in it (MathJax is loaded from a CDN to typeset the formulas); it is built from
the sources in `src/`.

## Features

### System setup

- **Plant**: an example plant with its physical parameters and their units (the two-inertia system with a torsional
  resonance, its motor or its load speed measured; a first-order lag with a dead time; a mass-spring-damper system; a
  lag with an unstable zero; an unstable first-order system; a 2 × 2 distillation column; a 2 × 2 four-tank system),
  drawn as a sketch, with the meaning of its states and an initial state x(0); or a plant of one's own, entered as a
  state-space model (A, B, C, D written as in MATLAB) or as transfer functions in s (a matrix of them for several inputs
  and outputs).
- **Uncertainty of the plant**: a set of plants from ranges of up to two parameters and a dead time, its relative
  (multiplicative) or additive errors, and a first-order weight W_I that covers them, fitted at a click.
- **Variations of the plant (simulation)**: one parameter multiplied by a few factors with the controller of the
  nominal plant, and gain errors at the input or the output of a multivariable plant.
- **Controller**: a PID controller, the H∞ mixed-sensitivity controller of the weights W_S, W_u, W_T (γ_opt by
  bisection, the controller for γ a little above it), the decoupler G(0)⁻¹ with PID, a compensator of classical loop
  shaping (gain, PI, lead or lag, notch, low-pass filter), or H∞ loop shaping (Glover–McFarlane); a prefilter of the
  reference F(s) = 1/(s/ω_F + 1)ⁿ gives every controller a second degree of freedom. Each transfer function of the card
  (K(s), W₁(s), W_S(s), W_T(s), W_u, F(s), and γ) is a frame with its formula before its parameters, chosen by a tab.
- **Reference, disturbance, measurement noise and actuator saturation**: a step, ramp or sine reference, or none (the
  zero-input response from x(0)); a step or sine disturbance at the input or the output of the plant from a chosen
  time; measurement noise of a chosen standard deviation; the saturation |u| ≤ u_max of every input, simulated step by
  step.
- **Design specifications**: limits on the overshoot, the settling time and the largest |u| of the step response, for
  the nominal plant and every plant of the set.
- **Interval polynomial**: the ranges of the coefficients of a characteristic polynomial (Kharitonov's theorem).
- **Uncertain parameters**: the range of each parameter of the two-inertia systems, the mass-spring-damper and the
  first-order lag (± % of its value), each a real scalar block of Δ, and the dynamics left out at the input W_I Δ_I
  as a full block.
- **System setup menu**: as in LambdaPhi, one section of the settings at a time.
- **Block diagram**: the system the settings describe, drawn from the parts they use (prefilter, controller with its
  structure and the values of its parameters, digital implementation, plant, gain errors, the uncertainty of the set),
  or the generalized plant of the H∞ design; a click on a part goes to its setting.

### Responses and models

- **Time responses** of the outputs y and the inputs u (with the limit of |u|) to the reference, the disturbance, the
  noise and the initial state, for the nominal plant and the plants of the set.
- **Models**: the state-space model and the transfer functions of the plant, the controller, the generalized plant, S
  and T and the weights, each entry of a transfer function in its lowest terms with its poles and zeros.
- **Formulas** of the panels (state equations, transfer functions) and of the card Controller typeset in TeX by
  MathJax, as in LambdaPhi (shown as HTML without the network).

### Analysis

- **Bode diagrams** of the sensitivity S and complementary sensitivity T under the bounds 1/|W_S| and 1/|W_T|, and of
  the open loop (the gains of G, K and L = GK, the phase of L); the **Nyquist plot** of L with the circle of the vector
  margin and the discs of uncertainty |W_I L|.
- **Norms and singular values**: the singular values over frequency of G, L, S, T or KS, the H∞ and H2 norms, the
  singular value decomposition at a chosen frequency with the principal directions and the condition number, and the
  gain in an input direction.
- **Performance evaluation**: stability, γ_opt and γ, the H∞ norms of S, T and of the weighted functions, the gain,
  phase and vector margins, the order of the controller.

### Robustness

- **Set of plants and weight**: the relative or additive errors of the plants of the set and the weight W_I over them.
- **Robust stability**: |T| under 1/|W_I| and |W_I T| with ‖W_I T‖∞, the verdict of the small-gain theorem and the
  stability margin, and the plants of the set checked one by one.
- **Robust performance and the limits**: |W_S S|, |W T| and their sum with the three verdicts (nominal performance,
  robust stability, robust performance), ln|S| with Bode's sensitivity integral, and the bounds from the unstable
  zeros and poles of G.
- **Interval polynomials**: Kharitonov's four polynomials and their stability, and the value sets with the origin.
- **Structured uncertainty and μ**: the structure of Δ of the uncertain parameters and the check of its LFT; the
  stability on the plane of two parameters with the boxes guaranteed by the margin k_m and by the small-gain theorem;
  the upper and lower bounds of μ over frequency (the grid refined around its peaks), robust stability with μ, the margin and the worst combination of
  the parameters, the step responses at the vertices of the box and the worst overshoot and settling time searched inside it; robust performance with μ (main loop theorem).
- **D–K iteration**: μ synthesis for robust performance with the uncertain parameters, one iteration at a time or to
  the end: μ of each iteration, the scalings and their fits, the record, and the best controller at the vertices.
- **Design with LMIs**: a state feedback by LMIs (K = YX⁻¹) for the H2 or H∞ norm with an LMI region of the poles
  (decay rate and damping), on the plant or on every vertex of the box of the uncertain parameters.
- **H2 control and the Kalman filter**: the plant with white process and measurement noise of given intensities; the
  Kalman filter (its gain and steady error covariance), the LQR and the H2 (LQG) controller, a simulation of the
  estimation or of the LQG loop, the H2 norm split into its two parts, and the separation of the poles.
- **LQG and loop transfer recovery**: the loop of the LQR against the loops of LQG controllers whose filters have more
  process noise (W + q²), as Nyquist plots and gains, with the interval of gains, the phase margin, the least |1 + L| and
  the margin k_m of the uncertain parameters of each (and of the controller of the settings).
- **Gain scheduling and LPV**: one parameter of an example system varies; the fixed robust H∞ state feedback against
  the LPV gain of a parameter-dependent Lyapunov matrix for the rate of variation, with their norms with the
  parameter frozen and their responses while it varies.
- **Controller reduction**: the controller of the settings or the best of D–K iteration reduced to each order by
  balanced truncation, the optimal Hankel norm approximation, the normalized coprime factors or the weights of the
  closed loop, with the bounds, the errors, the step responses and the peak of μ against the order.
- **Comparison of the robust designs**: the designs of the two textbooks for the loop of the uncertain parameters
  (H∞ mixed sensitivity, H∞ loop shaping, LQG, μ synthesis and the reduced μ controller), measured the same way: order,
  μ of robust performance, the margin k_m, the nominal and worst responses, and the largest period of a Tustin
  implementation.
- **Sampled-data control**: a digital controller of period h on the plant of the settings; the controller of the
  settings discretized by Tustin, the discrete H∞ design at the samples and the sampled-data H∞ design by lifting,
  with their responses between the samples, their norms at the samples and between them, and a sweep of the period.
- **Analysis with LMIs**: the H∞ norm by the bounded real lemma and the H2 norm by its LMI against the Hamiltonian
  bisection and the Gramian; quadratic stability and a parameter-dependent Lyapunov matrix at the vertices of the box of
  the uncertain parameters, each as the largest scaling of the box, against the exact margin.
- **Heavy computations in workers**: μ, the LMIs, the margins of LQG, LPV, D–K iteration, the reduction, the
  sampled-data designs and the comparison of the designs are computed in Web Workers (one less at once than the
  processors), so that the page answers while they run; a button Stop in the panel stops them, and Compute again or
  Continue takes them up again. Where workers cannot be made, the page computes them itself.
- **Linear matrix inequalities**: the feasible set of an LMI in two variables (a Schur complement, the Lyapunov
  inequality of a 2 × 2 matrix, or an entered one) and the semidefinite program min cᵀx over it by the interior-point
  method: the path of the iterates, the gap and the residual, the primal and dual costs.
- **Several inputs and outputs**: the relative gain array at a chosen frequency, the input sensitivity S_I and
  complementary sensitivity T_I, and the gain errors at the input or the output.

### Design

- **H∞ design**: the levels of the bisection on γ with the reason of each failure, the Riccati solutions X∞, Y∞ and the
  coupling condition at the chosen γ, the order and poles of the controller; γ/γ_opt below 1 shows why no controller
  exists.
- **Mixed-sensitivity design**: the weighted functions |W_S S|, |W_u KS|, |W_T T| against γ and the term that sets it,
  |S|, |T|, |KS| against γ/|W|, the bandwidths of S and T, the peaks of |S|, |T| and |u|, the roll-off of K, the orders
  of G and the weights, and robust stability over the set.
- **Classical loop shaping**: the compensator with the bounds of |L| from the weights on the Bode diagram.
- **H∞ loop shaping**: the compensator as the shaping weight W₁ and the robust stabilization of G W₁ (K = W₁ K∞); the
  shaped and achieved loops, γ_min, ε_max and ε, the order and poles of the controller; with several loops, W₁ aligned
  by G(0)⁻¹.
- **Verdicts of the design specifications**: the measures of the step response for the nominal plant and the worst of
  the set, with the verdicts of nominal performance, robust stability and robust performance.
- **Comparison of designs**: up to four kept designs on the same plant and set, their step responses and nominal and
  worst measures, optionally with a limit of |u|.
- **Model reduction**: balanced truncation of the controller with its Hankel singular values, the error bound and the
  error that keeps the loop stable.
- **Digital control**: a sampling period (Tustin or zero-order hold), the sampled step response and margins, and the
  update equations of the controller (the reduced one when an order is set).

### Exercises

The menu **Exercises** lists every kind of exercise under six topics, in the order of the textbooks (sensitivity, norms
and uncertainty; robust stability and performance; design and implementation; μ and LMIs; H2 control, LQG and sampled
data; design tasks); choosing one opens its
panel with the panels it needs and closes the others. Every exercise is made from an exercise number (the same number
gives the same problem).

- **Self-check exercises** (21 kinds): the sensitivity of a first-order loop, the gain crossover and the phase margin,
  the H∞ and H2 norms of a first-order system, the resonance peak of a second-order system, the singular values of a
  matrix, the relative error of a dead time, the nominal gain of an uncertain gain, the small-gain theorem,
  Kharitonov's theorem, Bode's sensitivity integral, the limit of an unstable zero, the relative gain array, the
  weight of the sensitivity, the Hankel singular value of a first-order controller, and discretization by Tustin's
  method; and for the second textbook the stability margin of an uncertain gain, an LMI of two variables, the Kalman
  filter and the LQR of a first-order plant, discretization by the zero-order hold and the gain limit of a sampled
  loop. The entries are checked, the answer and the steps shown, and "Try it in the simulator" puts the problem in
  the settings.
- **Design tasks**: a first-order lag with a dead time, an unstable first-order system, a mass-spring-damper system and
  the two-inertia system, each number with its own plant, set of plants and specifications on the worst plant of the
  set; the panel grades every change, and "Reference design" puts a design that meets the task.

### Files and export

- **Links and files** (menu File, as in LambdaPhi): "Copy link" puts the settings in the address (`#lang=…&s=…`); "Save
  to file" and "Open file" use a JSON file; "Reset to defaults".
- **Export of the results** (menu File): the time response and the frequency responses as CSV, the block diagram as
  PNG or SVG, and the plant, the controller and the generalized plant as a script of MATLAB/Octave or Python.

### Screen and layout

- **Menu bar** (as in LambdaPhi): File, Plots to show, System setup, Analysis and design, Exercises, View settings,
  Help.
- **Panels**: "Plots to show" chooses the panels of plots and models (in groups: control system, plant, controller,
  sensitivity and complementary sensitivity, open loop), "Analysis and design" those of the analysis and the design
  (under seven numbered topics side by side: robustness analysis, H∞ control, structured uncertainty and μ, linear
  matrix inequalities, H2 control with LQG and LPV, model reduction and digital control, evaluation and comparison); a
  × on each panel closes it.
- **Layout** (as in LambdaPhi): the panels are moved by ⠿ (side by side in a row), the bottom edge of a panel sets the
  height of its drawing, the border between two panels their widths and the right edge of the settings their width; ≪
  folds the settings and ⇔ widens them; ⇤ places a panel under the settings; ⧉ opens a panel, a section of the
  settings or the user manual in a separate window of the browser, kept up to date (↩ brings it back); the presets 1
  column, 2 columns and Side by side; the layout is kept in the browser.
- **Smartphones**: a bar at the bottom shows the settings or the views.
- **Icon**: γ and Δ over a gain curve that stays under its bound, on deep purple (`src/icon.svg`), in the header, as
  the favicon and as the home-screen icon.

### Help and languages

- **User manual** in the app ("Help" at the right end of the menu bar) and as Markdown in [docs/manual](docs/manual/):
  one file for each language (`manual.<lang>.md`, starting from [manual.en.md](docs/manual/manual.en.md)), with
  screenshots of the page in each language.
- **Languages**: the ten languages of SigmaOmega and LambdaPhi — 日本語, English, 中文（简体）, 한국어, ไทย, Français, Deutsch, Español, Português, Русский (switched at the top right; the
  page starts in the language of the browser, and the choice is saved in it).
- **The textbook**: the links of the textbook *Hands-On Robust Control* (`m-koga/gammadelta-textbook`) open the page
  with the state of an example or a problem, and its Web edition computes with the computing layers of GammaDelta
  (`gammadelta-core.js`).

## Usage

There are three ways to use GammaDelta:

- **Online**: <https://m-koga.github.io/gammadelta/> (GitHub Pages; updated with each release, once Pages is set to
  deploy from GitHub Actions). On a phone or a computer the page can be installed as an app (Add to Home Screen, or
  Install in the browser's menu).
- **Download**: each [release](https://github.com/m-koga/gammadelta/releases) has `index.html`, the whole simulator in
  one file: save it and open it in a browser. `gammadelta-site-vX.Y.Z.zip` holds the web site (page, manifest and
  icons) for your own server, and `gammadelta-core.js` / `.mjs` (with their types `.d.ts` / `.d.mts`) the computing
  layers for other pages and programs ([REUSE.md](REUSE.md)).
- **From the source**: `npm ci && npm run build`, then open `index.html`.

The page loads its fonts and the formula renderer (MathJax) from the internet; without a connection it still works,
with the fonts of the system and the formulas shown as HTML.

### Comparison with other tools

GammaDelta is a simulator for learning robust control: it runs in the browser without installation, links every panel
to the settings, shows the reasons of a design (the bisection on γ, the term that sets it, the verdicts), and grades
its exercises. It is meant for the small systems of a course (up to about twenty states). For large systems, μ
analysis and D–K iteration, LMI, LPV or model predictive control, identification from data or code generation for
hardware, use general tools such as MATLAB (Robust Control Toolbox), Python (python-control with slycot), Julia
(RobustAndOptimalControl.jl) or GNU Octave (control package). The plant, the controller and the generalized plant can
be exported as a MATLAB/Octave or Python script.

### Citing GammaDelta

[CITATION.cff](CITATION.cff) gives the reference (GitHub shows it as *Cite this repository*). It is generated with the
version and date of the newest entry of the change log.

The specification (screen, settings, displays, exercises, files, numerical methods, non-functional requirements,
development and tests) is in [SPEC.md](SPEC.md) ([日本語](SPEC.ja.md)). Update it, in both languages, whenever a change
alters the behavior it describes. The plan (functions by chapter, the order of the versions and the progress) is in
[PLAN.md](PLAN.md) (Japanese).

The numerical accuracy (the numerical methods (algorithms) of each computation, what is evaluated against
python-control and SLICOT, analytic solutions and the properties of the designs, how, and the results) is in [ACCURACY.md](ACCURACY.md) ([日本語](ACCURACY.ja.md)).

The time efficiency (how long the page takes to open, to respond to a change and to change the language, measured in
Chrome at normal speed and with the processor slowed down 4 times) is in [PERFORMANCE.md](PERFORMANCE.md)
([日本語](PERFORMANCE.ja.md)).

### References

The methods of the simulator follow the standard literature of robust control and numerical linear algebra (the
methods of each computation are explained in [ACCURACY.md](ACCURACY.md#numerical-methods-algorithms), listed in
[SPEC.md, section 9](SPEC.md#9-numerical-methods-proposal) and at the top of
each file of `src/ts`). The main sources, which the textbook *Hands-On Robust Control* also cites:

- Textbooks: S. Skogestad and I. Postlethwaite, *Multivariable Feedback Control: Analysis and Design*, 2nd ed., Wiley,
  2005; K. Zhou, J. C. Doyle and K. Glover, *Robust and Optimal Control*, Prentice Hall, 1996; J. C. Doyle,
  B. A. Francis and A. R. Tannenbaum, *Feedback Control Theory*, Macmillan, 1992.
- H∞ control: J. C. Doyle, K. Glover, P. P. Khargonekar and B. A. Francis, "State-space solutions to standard H₂ and
  H∞ control problems," *IEEE Transactions on Automatic Control*, vol. 34, no. 8, pp. 831–847, 1989.
- H∞ loop shaping: D. McFarlane and K. Glover, "A loop-shaping design procedure using H∞ synthesis," *IEEE
  Transactions on Automatic Control*, vol. 37, no. 6, pp. 759–769, 1992; G. Vinnicombe, *Uncertainty and Feedback: H∞
  Loop-Shaping and the ν-Gap Metric*, Imperial College Press, 2001.
- Parametric uncertainty: V. L. Kharitonov, "Asymptotic stability of an equilibrium position of a family of systems of
  linear differential equations," *Differentsial'nye Uravneniya*, vol. 14, no. 11, pp. 2086–2088, 1978; B. R. Barmish,
  *New Tools for Robustness of Linear Systems*, Macmillan, 1994.
- Computation: N. A. Bruinsma and M. Steinbuch, "A fast algorithm to compute the H∞-norm of a transfer function
  matrix," *Systems & Control Letters*, vol. 14, no. 4, pp. 287–293, 1990.

## Automated tests

Requires Node.js 22.18 or later. Run `npm ci` once (it installs TypeScript for the type check, esbuild for the build,
and Playwright for the browser tests).

```
npm test          # build index.html, type-check src/ts, the scripts and the tests, then run all the unit tests
npm run test:ui   # the browser tests
npm run test:all  # both
```

The unit tests import the files of the computing layers of `src/ts` (below 400) directly, so they need no build and no
browser. Useful ways to run them:

```
node --test tests/hinf.test.ts                   # one file
node --test --test-name-pattern="Riccati"        # tests whose name matches
```

They check the following (`tests/` folder).

| File | What it checks |
|---|---|
| `core.test.ts` | The computing layer against the reference values of python-control and SLICOT (`tests/reference/values.json`): H∞ and H2 norms, Hankel singular values, singular values of the frequency response, the Riccati equation |
| `accuracy.test.ts` | Numerical accuracy (ACCURACY.md): the stability margins, the step response, discretization and balanced truncation against python-control, with bounds far above the errors measured |
| `hinf.test.ts` | H∞ synthesis, mixed sensitivity, H∞ loop shaping and Kharitonov's theorem, checked by what they must guarantee |
| `sdp.test.ts` | Semidefinite programs (LMIs) against solutions known otherwise: a linear program, the largest eigenvalue, the Lyapunov equation, the H∞ norm by the bounded real lemma and the H2 norm |
| `box-search.test.ts` | The worst point of a box: a peak inside the box found, a largest value at a vertex kept, the budget of evaluations, the overshoot of the two-inertia system measured at the load inside the box |
| `mu.test.ts` | The bounds of μ where μ is known: one full block (σ̄), one repeated complex scalar (ρ), three complex scalars, rank one (real and complex), real and complex repeated scalars, a sweep over frequencies and its grid refined around the peaks (a resonance with ζ = 0.001) |
| `lmi-design.test.ts` | Design with LMIs: the H2 state feedback against the LQR of the same weights, the LMI region of the poles, the robust state feedback at the vertices, the design of a state, the H∞ output feedback by LMIs against the Riccati equations |
| `h2-kalman.test.ts` | H2 control and the Kalman filter: the filter and the LQR of a first-order plant against their closed forms, the H2 norm of the LQG loop against its two parts, the separation of the poles, the simulation against the steady covariance |
| `lqg-ltr.test.ts` | LQG and loop transfer recovery: the margins of a known loop, Doyle's example against its closed form and its vanishing margins, the guaranteed margins of the LQR, the recovery as q grows |
| `lpv.test.ts` | Gain scheduling and LPV: the polytope of the load inertia, the bounds of the LPV gain against the rate (from the frozen limit to the quadratic design), the frozen norms within the bounds, a bounded simulation |
| `reduction.test.ts` | Model and controller reduction: the stable part, the optimal Hankel norm approximation (its Hankel error σᵣ₊₁ and the bound Σ σᵢ), the normalized coprime factors, the stability margin of 1/s with K = 1, and a controller with an integrator reduced by the four methods |
| `sampled.test.ts` | Sampled-data systems: the bilinear maps against the frequency response, the lifting of one sample against the zero-order hold, the lifted norm tending to the H∞ norm, the discrete H∞ design of the lifted plant reaching its γ, the response between the samples meeting the discrete loop at the samples |
| `robcomp.test.ts` | The comparison of the robust designs: the largest period of a Tustin implementation against its closed form, the designs of mixed sensitivity and LQG and their measures, and the digital design task (its reference design meets it, the order is checked) |
| `lmi-analysis.test.ts` | Analysis with LMIs: the bounded real lemma and the H2 LMI against the Hamiltonian bisection and the Gramian, the residualization of a fast mode, quadratic stability of a pair with no common Lyapunov matrix, and the scalings k_Q < 1 < k_P ≤ k_m of the mass-spring-damper with a PI controller |
| `lmi-plane.test.ts` | LMIs of two variables: the feasible sets, the solutions of the Schur complement, the Lyapunov inequality and a disk against their closed forms, the dual cost and the path, the errors of the entered matrices, the settings read back |
| `dk.test.ts` | The fit of the scalings (an exact D(s) found again), H∞ control by LMIs against the Riccati design and with D₁₁ ≠ 0, and D–K iteration lowering the peak of μ of a robust performance problem |
| `ulft.test.ts` | Uncertain matrices and systems as LFTs (the two-inertia system with its parameters pulled out, entry by entry and as its physics), μ of its loop, and the stability margin of real parameters of a loop whose margin is known |
| `structured.test.ts` | The example plants with uncertain parameters (each LFT the model at the vertices of the box), the loop M–Δ of the settings: μ, the margin of the parameters and the plane agree, the step responses at the vertices |
| `margins.test.ts` | The stability margins against loops whose margins are known in closed form |
| `norms.test.ts` | Norms, the singular value decomposition at a frequency and the gain in a direction |
| `signals.test.ts` | The reference, the disturbance, the noise and the initial state: the responses against exact solutions, and the responses of a closed loop |
| `uncertainty.test.ts` | Models of uncertainty: the set of plants, its errors and the weight that covers it |
| `robust.test.ts` | Robust stability by the small-gain theorem, the set checked plant by plant, and interval polynomials |
| `performance.test.ts` | Robust performance, Bode's sensitivity integral (against its formula to 10⁻⁷) and the bounds from unstable zeros and poles |
| `mimo.test.ts` | Multivariable robustness: the relative gain array, the decoupler, gain errors at the input or the output |
| `mimo-robust.test.ts` | The four-tank system, the aligned shaping weight of H∞ loop shaping, and the comparison of designs over the corners of the input gain errors |
| `specs.test.ts` | Design specifications: the measures of a step response and the verdicts, over the set of plants too |
| `shape.test.ts` | Classical loop shaping: the compensator and the bounds of the loop from the weights |
| `mixed.test.ts` | The evaluation of a mixed-sensitivity design: the weighted gains, the bandwidths, the roll-off and the orders |
| `hls.test.ts` | H∞ loop shaping as a controller, the prefilter, the step response with a limited input, and the comparison of designs |
| `impl.test.ts` | The reduction of a controller by balanced truncation and its digital implementation (discretization, the sampled loop and its margins) |
| `genplant.test.ts` | The generalized plant of the settings (mixed sensitivity with the channel of the uncertainty, H∞ loop shaping), whose closed loops are the weighted functions |
| `tf.test.ts` | The transfer functions of a state-space system, each entry in its lowest terms |
| `entered.test.ts` | The plant entered as a state-space model or as transfer functions: reading the texts, their errors, and every kind of controller on it |
| `state.test.ts` | The settings, the links and the results of the example plants |
| `kinds.test.ts` | The tables to extend: each kind of controller on each example plant (its design, its loop and its block diagram), the sketches, states and units of the example plants |
| `quiz.test.ts` | Self-check exercises: every kind in one topic and in the dictionary, the same number gives the same problem, the answers agree with the simulator for the settings of Try it in the simulator, the check of an entry |
| `task.test.ts` | Design tasks: the same number gives the same task, every reference design meets its task, and the grade checks the conditions |
| `block-diagram.test.ts` | The block diagram: the parts follow the settings, and each part goes to its settings |
| `layout.test.ts` | The layout of the panels, the table of the panels, the settings of the panels and the sections, and the texts of the exported files |
| `panels.test.ts` | Each panel has its entry of `PANELS`, its section in `src/index.html` and its drawing |
| `manual.test.ts` | The user manual: its generated blocks are up to date, every screenshot exists, its links reach a heading, and it names every part of the page |
| `core-api.test.ts` | The core (`scripts/build-core.ts`): its public API is in the script and the ES module, the module runs in Node and computes as the page does |
| `shared.test.ts` | The files shared with LambdaPhi (`scripts/shared.ts`): each is here, names neither app, and is the same as LambdaPhi's when it is cloned next to this one |
| `structure.test.ts` | The order of the modules, the license lines, the dictionary (every text translated, no entry unused), the built page, no code repeated |
| `modules.test.ts` | The modules: one topic each, at most 600 lines a file and 80 a function, at most 14 imports and 16 exports, every export used outside its file, no name exported twice; `MODULES.md` and `CITATION.cff` up to date |
| `pages.test.ts` | The GitHub Pages files (`scripts/pages.ts`): the page differs from `index.html` only by the manifest link and the theme colour, the manifest names the app and icons that exist with the right sizes; the release notes from the change log |
| `tex.test.ts` | The TeX of the formulas (`042-tex.ts`): numbers as the panels write them, polynomials and fractions |
| `edge-cases.test.ts` | The branches the ordinary settings seldom take: matrix helpers, errors of an entered plant, moves of a panel at the edges of the layout, the decoupler of a plant that is not square, a controller with no state, the aligned H∞ loop shaping in the block diagrams, the μ designs of the comparison, the language of the worker, computations that fail |
| `work.test.ts` | The heavy computations in workers: what they take and give can be sent between threads, the worker answers calls, the steps of a generator and errors, and its script (built alone) runs with no page |
| `timing.test.ts` | Time efficiency (PERFORMANCE.md): the computation of every case measured there stays far below the time of an interaction |

### Browser tests

The page itself is tested in a browser with [Playwright](https://playwright.dev/) (`ui/` folder). This needs a one-time
installation:

```
npm ci
npx playwright install chromium    # can be skipped if Chrome is installed (/usr/bin/google-chrome)
npm run test:ui
```

`index.html` is built from `src/` before the tests start, and the tests load nothing from the network (the formulas stay as HTML, or a stand-in of MathJax typesets them). The tests run in
parallel; a test fails on any error of the page (`ui/fixtures.ts`). Useful ways to run them:

```
npx playwright test ui/page.spec.ts              # one file
npx playwright test -g "controller"              # tests whose name matches
npx playwright test --headed                     # watch the browser
```

| File | What it checks |
|---|---|
| `page.spec.ts` | The settings and their results in every panel: the plants, the controllers and the card Controller with its tabs, the uncertainty and the set, robust stability and performance, the H∞ designs, the specifications, the exercises and tasks, the models and transfer functions, the block diagram |
| `settings.spec.ts` | The inputs of the settings panel and of the panels: each number written within its limits and marked outside them, the ranges of the set and its weight, the lists written as text, the inputs of the panels, the block diagram by the keyboard, an entered plant and its errors, the reference, disturbance and noise, the response of the input, the saturation, the states and the initial state |
| `export.spec.ts` | The menu File: every export downloaded with its name and contents, a file that is not a state refused, the link copied |
| `layout.spec.ts` | The layout of the panels: a panel dragged by ⠿, Esc stopping a drag, the heights and widths, the width of the settings, the presets, the panels under the settings, the bar of a smartphone |
| `tex.spec.ts` | The formulas of the panels and of the card Controller: shown as HTML without MathJax, each with its TeX; typeset in place of the HTML when MathJax is there (a stand-in), from the cache when typeset before |
| `windows.spec.ts` | Panels, sections of the settings and the manual in separate windows: opened, kept up to date and brought back |

### Coverage

```
npm run coverage            # unit tests and browser tests
npm run coverage -- --unit  # unit tests only (no browser needed)
```

This runs the tests while recording which parts of `src/ts/*.ts` are executed, and prints a table per file with the
share of code lines run by the unit tests, the browser tests and both together (`scripts/coverage.ts`, as in
LambdaPhi). The functions that never ran are listed in `coverage/uncovered.txt`, the lines that never ran in
`coverage/uncovered-lines.txt`. At version 0.76.1 the tests together run 99.2 % of the code lines (the unit tests
65.9 %, the browser tests 87.2 %) and 2689 of 2737 functions. (The coverage of a page is written before each reload or
navigation of a test, `ui/fixtures.ts`: it would be lost otherwise.)

After adding or changing features, run `npm test` (and `npm run test:ui` for changes to the page) and make sure all
tests pass before publishing. On every push to GitHub, GitHub Actions (`.github/workflows/test.yml`) runs the same
tests (a pushed version tag also starts the release, `.github/workflows/release.yml`; see
[Versions and change log](#versions-and-change-log)); see the "Actions" tab of the repository for results.

## Development (source files and build)

To contribute, see [CONTRIBUTING.md](CONTRIBUTING.md) for the setup and the rules for changes.

The page is edited in `src/` and built into the single file `index.html`, which is what is published and distributed.
Do not edit `index.html` directly.

| Path | What it is |
|---|---|
| `src/index.html` | The page template, with placeholders for the version, the copyright, the icon, the style sheet and the script, and the sections of the settings and the panels |
| `src/css/NNN-*.css` | The style sheet, one file for each part of the page (base, layout, menus, menu bar, panels, handles, the settings panel, the sizes of the panels, the manual, and last the rules for narrow screens), joined in the order of their numbers |
| `src/i18n.json` | The dictionary (keys are the English strings) |
| `src/ts/010–399` | The computing layers (no page): change log, languages, translation, matrices, complex matrices, singular values, Lyapunov and Riccati equations, state-space models and LFT, norms, H∞ synthesis, H∞ loop shaping, balanced truncation, Kharitonov's theorem, the parser, uncertain matrices and systems as LFTs, semidefinite programs (LMIs), the structured singular value μ, the stability margin of real parameters, the fit of the scalings, H∞ control by LMIs, D–K iteration, the heavy computations of the panels and the worker that runs them, the models and the entered plant, the kinds of the settings, settings, responses, signals, self-check exercises, scenarios, the controller of the settings, margins, specifications, uncertainty, robust stability and performance, the results (`analyze()`), transfer functions, design tasks, the generalized plant, the block diagram and the texts of the exports |
| `src/ts/400–990` | The page: elements, hooks, tables, menus, windows, the views of the panels, plots, the Web Workers of the heavy computations and the computations after drawing, the sketches of the plants, the tabs of the card Controller, the settings panel, the views of each panel, `update()`, export, files, language, the manual, the change log, the handles, the phone bar, the layout, separate windows, start-up |
| `src/icon.svg` | The icon (γ and Δ over a gain curve under its bound); the build puts it into the header and uses it as the favicon |
| `src/icon-180.png` | The home-screen icon (apple-touch-icon, 180×180, without rounded corners), made from `src/icon.svg` by `npm run icon` (`scripts/icon-png.ts`) |
| `src/icon-192.png`, `src/icon-512.png`, `src/icon-maskable-512.png` | Icons of the web app manifest (with rounded corners; the maskable one full-bleed with the drawing at 80 % for Android), also made by `npm run icon` |
| `src/manifest.webmanifest`, `scripts/pages.ts` | The web app manifest of the GitHub Pages site, and the site written by `npm run pages` to `site/` (the page with a link to the manifest, the manifest and its icons) |
| `docs/manual/` | The user manual (`manual.<lang>.md`, one per language) and its screenshots `img/` |
| `scripts/build.ts` | Builds `index.html` (`npm run build`; `npm run check` checks that it is up to date) |
| `scripts/manual*.ts` | Fills the generated blocks of the manual (version, languages, contents) and takes its screenshots (`npm run manual`, `-- --shots`), and turns it into HTML |
| `scripts/build-core.ts`, `scripts/core-api.ts` | Builds the core, the computing layers for other pages and programs (`npm run core`; not committed): `core/gammadelta-core.js` (sets `GammaDeltaCore`), `.mjs` (an ES module, also for Node), and their types. `scripts/core-api.ts` lists its public API, the names kept from one version to the next. The textbook uses it for its numbers and its Web edition ([REUSE.md](REUSE.md)) |
| `scripts/app.ts`, `scripts/shared.ts`, `REUSE.md` | The files shared with LambdaPhi (`SHARED`, the same file in both apps) take what is particular to GammaDelta from `scripts/app.ts`; `npm run shared` lists those that differ from `../lambdaphi`, `-- --copy` copies them there |
| `MODULES.md`, `scripts/modules.ts` | The layers of `src/ts` and each file: what it holds, imports and exports, and who uses it (`npm run docs`; do not edit) |
| `CITATION.cff`, `scripts/gen-docs.ts` | How to cite GammaDelta, written by `npm run docs` from the change log; `node scripts/gen-docs.ts --notes` writes the notes of a release |
| `scripts/coverage.ts` | Test coverage of `src/ts` by the unit and browser tests (`npm run coverage`, `-- --unit`; written to `coverage/`) |
| `scripts/browser.ts` | The browser of the development scripts (screenshots, icons, timing): `CHROME_PATH`, or `/usr/bin/google-chrome` when it exists, or Playwright's own Chromium |
| `SPEC.md`, `SPEC.ja.md` | The specification |
| `ACCURACY.md`, `ACCURACY.ja.md`, `scripts/accuracy.ts`, `tests/reference/` | The numerical accuracy (`npm run accuracy` prints the tables); the reference values of python-control and slycot (`npm run reference`, Python only for that) |
| `PERFORMANCE.md`, `PERFORMANCE.ja.md`, `scripts/performance.ts` | The time efficiency measured in Chrome, at normal speed and 4× slower (`npm run performance`) |
| `PLAN.md` | The plan of the app (in Japanese): functions by chapter, numerical methods, the order of the versions and the progress |
| `CLAUDE.md`, `.claude/` | For the maintainer only: the procedure for the AI coding assistant he works with (Claude Code; the skill is in Japanese). Not needed to use or contribute |
| `tests/`, `ui/` | Unit tests and browser tests (see [Automated tests](#automated-tests)) |
| `CONTRIBUTING.md`, `CONTRIBUTING.ja.md` | How to set up, build, test and contribute, and the rules for changes |
| `.github/` | GitHub Actions (`workflows/test.yml` on every push, `workflows/release.yml` for a version tag) and Dependabot (`dependabot.yml`) |
| `LICENSE`, `NOTICE` | The Apache License 2.0, and the copyright and attribution notice to be passed on with copies |

```
npm run build       # build index.html from src/
npm run check       # check that index.html is up to date
npm run typecheck   # type-check src/ts, the scripts and the tests with TypeScript
npm run format      # format the TypeScript files with Prettier (npm run format:check only checks)
npm test            # build, type-check, then run the unit tests
npm run docs        # MODULES.md and CITATION.cff
npm run core        # core/gammadelta-core.{js,mjs,d.mts,d.ts}, the computing layers for other pages and programs
npm run accuracy    # compare with python-control, SLICOT and analytic solutions; the tables of ACCURACY.md
npm run reference   # the reference values from python-control and slycot (needs Python with control and slycot)
npm run performance # measure the times in Chrome and print the tables of PERFORMANCE.md (about a minute)
npm run manual      # fill the generated blocks of docs/manual/manual.<lang>.md (-- --shots: screenshots first)
npm run shared      # the files shared with LambdaPhi that differ from ../lambdaphi (-- --copy copies them)
npm run coverage    # test coverage of src/ts
npm run icon        # make the PNG icons from src/icon.svg again (then npm run build)
npm run pages       # write the GitHub Pages site to site/
```

The build (`scripts/build.ts`) bundles the modules of `src/ts` with [esbuild](https://esbuild.github.io/) into one
script of the page, in the order of their file names: the types are removed and the code stays readable (not
minified). The exported names are put on `globalThis` for the tests and the textbook; a name that would hide one the
page already has (such as `performance`) fails the build. GitHub Actions checks that the committed `index.html`
matches the build of `src/` and that the type check passes.

### Structure of the script

```
user input ──▶ 422 (change S) ──▶ update() (440) ──▶ analyze(S) (090): plant, controller, loop, analysis, design
                                                      │
                                                      ▼
                                          each panel shown: its view draws the results (408, 423–449)
layout (058, 487–494: rows, widths, heights, folding, windows) ──▶ the panels placed and drawn again
```

The files are in layers, each using only the ones below it (`tests/structure.test.ts` checks this; [MODULES.md](MODULES.md)
shows the imports between the layers and what each file holds). The page draws what the computing layer computes: what
a panel shows is a function below 400 (as `muPanel`, `lmiDesignSteps`, `ltrCurves`, `sdController`, `weightsOf`), and the
page takes from the toolkits below 050 only types, the errors of the parser and the writing of numbers (checked by the
same test):

| Files | Layer | What it holds |
| --- | --- | --- |
| 010–049 | Basics | change log, languages, translation (`T()`), matrices (`030`, shared with LambdaPhi), complex matrices, singular values, Lyapunov and Riccati equations, state-space models, norms, H∞ synthesis, H∞ loop shaping, balanced truncation, Kharitonov, the parser (`040`, shared) and transfer functions in s, the format and TeX of numbers and polynomials (`042`) |
| 050–069 | Model | the example plants and weights (`MODELS`), the entered plant, the kinds of the exercises, signals, panels (`PANELS`), layout and settings (`CONTROLLERS`, `CARD_NAMES`), the settings `S` and their reading (`readState`) |
| 070–399 | Computing | responses, discrete time, signals, self-check exercises, scenarios, the controller of the settings, norms, mixed sensitivity, margins, specifications, uncertainty, robust stability and performance, the results `analyze()`, transfer functions, design tasks, the generalized plant, the block diagram, the texts of the exports. No access to the page |
| 400–419 | Page basics | elements and translation of the page, hooks, tables, menus and windows (shared with LambdaPhi), the formulas typeset by MathJax (`407`), the views of the panels (`408`), plots, the sketches of the plants, the tabs of the card Controller |
| 420–989 | Page | the settings panel and its events, the views of each panel (`423`–`449`), `update()`, export and files, language, the manual, the change log, the handles, the phone bar, the layout and the menus of the panels, separate windows |
| 990 | Start-up | builds the page |

- **The computing layers do not touch the page.** They take the settings and return results, so the unit tests and
  the textbook (`GammaDeltaCore`) use them directly. `update()` (`440-update.ts`) computes the results once with
  `analyze()` and draws the panels shown.
- **A panel is a view.** Each panel registers its drawing with `addView` (`408-panel-views.ts`); `update()` draws every
  panel shown without knowing their names.
- **Limits of a file.** At most 600 lines a file and 80 a function, at most 14 files imported and 16 names exported
  (the files named in `tests/modules.test.ts` excepted), every export used outside its file, no name exported twice.

### Extending

Most of GammaDelta is made from tables: a new kind of thing is one entry of its table, and the rest of the page follows.
After any of these: add the translations of its names (`src/i18n.json`), describe it in the manuals
(`docs/manual/manual.<lang>.md`), update `SPEC.md` / `SPEC.ja.md`, and run `npm test` and `npm run test:ui`. The type
checker and the tests name what is missing.

| To add | What to write |
| --- | --- |
| an example plant | an entry of `MODELS` (`050-models.ts`: its name, parameters with their units, its states, its system); its sketch in `SKETCHES` (`415-plant-sketch.ts`); its name and the names of its parameters in `src/i18n.json` (`tests/kinds.test.ts` runs every kind of controller on it) |
| a kind of controller | an entry of `CONTROLLERS` (`059-kinds.ts`: its name and what it uses) and of `DESIGNS` (`082-controller.ts`: how it is made); a new frame of the card Controller is a `.ctrl-box` with `data-tab` and `data-label` in `src/index.html` (`418-ctrl-tabs.ts` makes its tab) |
| a panel | an entry of `PANELS` (`057-panels.ts`: its name, its group in Plots to show or its topic `analysis` in Analysis and design, one of `ANALYSIS_TOPICS`), its section `id="panel-<id>"` in `src/index.html` with an empty `<h3></h3>` and its drawing, `addView('<id>', …)` in a file of the views (`423`–`449`); `tests/panels.test.ts` checks the three |
| a section of the settings | an entry of `CARD_NAMES` (`059-kinds.ts`, in the order of the menu System setup) and its card `<section class="scard" data-card="<key>">` with an empty `<h2></h2>` in `src/index.html`; its numbers in `NUMBERS` (`422-settings-events.ts`) |
| a kind of reference or disturbance | `REF_NAMES` or `DIST_NAMES` (`056-signal-kinds.ts`) and its generator in `GENERATORS` (`072-signals.ts`) |
| a kind of self-check exercise | `QUIZ_NAMES` (`052-quiz-kinds.ts`), its entry in `074-quiz-loops.ts`, `075-quiz-design.ts` or `076-quiz-robust2.ts` (the second textbook), and its topic in `EXER_TOPICS` (`059-kinds.ts`) |
| a kind of design task | `TASK_KINDS` (`059-kinds.ts`) and its entry of `TASKS` (`092-task.ts`) |
| a setting | its field in `State` and its default (`060-state.ts`), and its entry of `SETTING_FIELDS` (`061-read-state.ts`: its kind and limits, the values of a choice with their names, or a list of items; a saved state and a link are read by it); its input on the page `fieldNumber`, `fieldSelect`, `fieldCheck`, `fieldList` or `fieldItem` and the options of a select `fieldOptions` (`419-setting-inputs.ts`) with its path, which take the limits, the values and their names from the same entry (`tests/settings-read.test.ts` checks that every setting has one) |
| an export | an entry of `EXPORTS` (`448-export.ts`); a text made from the results in `095-export.ts` |
| a language | an entry of `LANGUAGES` (`015-languages.ts`) and its text of every entry of `src/i18n.json` |

### Code style

- The TypeScript files are formatted with [Prettier](https://prettier.io/) (`.prettierrc.json`: 120 columns, single
  quotes). Run `npm run format` before committing; GitHub Actions checks it with `npm run format:check`.
- Every source file starts with `SPDX-License-Identifier: Apache-2.0` and `Copyright 2026 Masanobu Koga`, and a file of
  `src/ts` then with its title (`/* ===== title ===== */`). One topic a file.
- UI strings are written in English with `T('…')` (`data-i18n` in the HTML); a string kept in a table to be translated
  later has the comment `// T: …` on the line before the table (`tests/structure.test.ts` collects it there).

### TypeScript

- The script is TypeScript, type-checked with `npm run typecheck` (also part of `npm test`), with every strict check
  on.
- Only TypeScript that can simply be erased is allowed: types, interfaces, `as`, optional parameters; no `enum`,
  `namespace` or parameter properties.
- Each file is an ES module that imports what it uses from files with lower numbers, so the dependencies of a file can
  be read at its top and there are no cycles.
- The build scripts, the unit tests and the browser tests are TypeScript too, run directly by Node.js (its type
  stripping) and Playwright, and checked with `tsconfig.node.json`.

## Translation

- UI strings are written in English and translated into the other nine languages through the dictionary in `src/i18n.json` (keys are
  the English strings). `npm test` reports a missing translation and an entry no longer used.
- The user manual is written in each language (`docs/manual/manual.<lang>.md`), with the names of the screen of that
  language and screenshots of the page in it.
- A language is added as an entry of `LANGUAGES` with its text in every entry of the dictionary, its manual and its
  screenshots (`npm run manual -- --shots`); `npm test` reports what it lacks.

## Versions and change log

- The version number is the first entry of the `CHANGELOG` array in `src/ts/010-changelog.ts` and is shown at the top
  right of the page, which opens the change log (`npm run build` also writes it into `<meta name="version">`).
- Add a new version at the top of the `CHANGELOG` array, with English items in `en` and Japanese items in `ja` (the same
  number of items, in the same order).
- `npm run docs` writes [CITATION.cff](CITATION.cff) (version and date of the newest entry) and `MODULES.md`. Do not
  edit them directly.
- The README exists in English (this file) and Japanese ([README.ja.md](README.ja.md)). Update both when the content
  changes.
- **Releases.** The maintainer makes a release by hand by pushing a tag of the newest version:
  `git tag v0.55.0 && git push origin v0.55.0`. The workflow `.github/workflows/release.yml` then checks that the tag
  is the newest version of the change log, runs the unit tests, and publishes a GitHub release with `index.html`, the
  core `gammadelta-core.js`, `.mjs`, `.d.mts` and `.d.ts` (`npm run core`) and the site as a zip file, its notes taken
  from the change log in English and Japanese (`node scripts/gen-docs.ts --notes`). When GitHub Pages is set to deploy
  from GitHub Actions (Settings › Pages › Source: GitHub Actions), it then starts itself again on `main` for that tag
  and deploys the site of the tag (`npm run pages`) to <https://m-koga.github.io/gammadelta/> (the `github-pages`
  environment lets only `main` deploy, not tags). Running the workflow by hand (Actions › Release › Run workflow)
  deploys the current `main`, or the version tag given as *tag*, to Pages without a release.
- **DOI.** Linking the repository to [Zenodo](https://zenodo.org/) (sign in with GitHub, then switch the repository on)
  gives each release a DOI; Zenodo reads `CITATION.cff`.

## Third-party software

`index.html` contains no code written by others. When the page is opened, the browser loads the following from the
internet. As with any web page, these services (and the server of the page) learn the visitor's IP address and browser;
the simulator itself sends no settings or results anywhere, and a link made with *Copy link* keeps the settings after
`#`, which browsers do not send to the server.

| Software | License | How it is used |
| --- | --- | --- |
| [MathJax](https://www.mathjax.org/) 3 | Apache-2.0 | Typesets the formulas; loaded from the jsDelivr CDN |
| [Noto Sans JP](https://fonts.google.com/noto) | SIL Open Font License 1.1 | Font of the interface; loaded from Google Fonts |
| [JetBrains Mono](https://www.jetbrains.com/lp/mono/) | SIL Open Font License 1.1 | Font of the numbers and formulas; loaded from Google Fonts |

Used only for development (not part of the page):

| Software | License | Used for |
| --- | --- | --- |
| [Node.js](https://nodejs.org/) 22.18 or later | MIT | Build and unit tests (its built-in type stripping runs the scripts and tests) |
| [TypeScript](https://www.typescriptlang.org/) | Apache-2.0 | Type checking |
| [esbuild](https://esbuild.github.io/) | MIT | Bundles the modules of `src/ts` into the script of the page |
| [Playwright](https://playwright.dev/) | Apache-2.0 | Browser tests, screenshots of the manual, PNG icons, time measurements |
| [Prettier](https://prettier.io/) | MIT | Formatting |
| [@types/node](https://www.npmjs.com/package/@types/node) | MIT | Types of Node.js |
| [Pillow](https://python-pillow.org/) (Python) | MIT-CMU | Shrinks the PNG icons |
| [python-control](https://python-control.org/) and [slycot](https://github.com/python-control/Slycot) (Python) | BSD-3-Clause, GPL-2.0 | The reference values of the tests (`npm run reference`); not needed to build or test |

The versions are those in `package.json` / `package-lock.json`.

## Author and copyright

Masanobu Koga (Kyushu Institute of Technology)

Copyright © 2026 Masanobu Koga. The notice is made by the build from `author` in `package.json` and the years of the
change log, and is shown at the top of the page source.

## License

Licensed under the [Apache License, Version 2.0](LICENSE) (`Apache-2.0`); see also [NOTICE](NOTICE). Every source file starts with the lines
`SPDX-License-Identifier: Apache-2.0` and `Copyright 2026 Masanobu Koga` (in the comment syntax of the file); a new file
needs them too (`tests/structure.test.ts` checks it). You may use, copy, modify and distribute the software, also in
modified form, if you keep the copyright notice and the license, state the changes you made, and pass on the NOTICE file. The software is
provided "as is", without warranties of any kind: check results that matter against other means.

## Developed with AI assistance

GammaDelta was developed with the assistance of [Claude](https://www.anthropic.com/claude), an AI model by Anthropic.
The author decided the features, the control-engineering content and the design, and reviewed the results; most of the
code, tests and documentation were written by Claude under his direction (the commits are marked
`Co-Authored-By: Claude`). The computations are checked by automated tests against analytic solutions, the reference
values of python-control and SLICOT, and the properties of the designs (ACCURACY.md).
