<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# Time efficiency of GammaDelta

English | [日本語](PERFORMANCE.ja.md)

GammaDelta computes everything in the browser, again at every change of the settings. This document shows how long that takes, how it was measured and its limits, as a guide to what to expect on your computer or phone. It describes version 0.79.0. Every table under [Results](#results) is printed by `npm run performance` (`scripts/performance.ts`, measured as LambdaPhi's), and `tests/timing.test.ts` checks at every change that the computation has not become slow.

## Summary

| Action | Time (this computer / processor 4× slower) | Rating by the guides below |
| --- | --- | --- |
| Opening the page | drawn and usable after about 0.4 s / 1.4 s, plus the download (one file of 2.3 MB, 0.66 MB with gzip, with the user manual, the dictionaries of eight languages and the script of the workers) | fast on this computer; a little over 1.5 s at the slow speed; a few seconds more for the first download on a slow mobile network |
| Changing a setting (entering a value, choosing in a menu) | 60–200 ms / 0.25–0.7 s to compute and draw everything again | "immediate" to "good" (within 0.2 s) on this computer; a noticeable wait at the slow speed, over 0.5 s with every panel shown |
| The results of the panels of μ, LMIs and reduction | 0.35–1.2 s (μ, LQG, Design with LMIs, LPV), 4.5–6 s (Analysis with LMIs, reduction) / about 4 times that | computed in Web Workers: the page is drawn first and stays responsive (its longest task meanwhile about 0.1 s); the panel shows "Computing…" and the button Stop, then its result |
| Changing the language | 0.1 s / 0.5 s | immediate on this computer, a noticeable wait at the slow speed |

Unlike LambdaPhi (mostly one simulation of a state-space model), GammaDelta runs many analyses together at every change (the H∞ design, the stability margins, robust performance, the sensitivity integral, …), so most of the time is computation; with many panels shown, drawing takes about 0.1 s. See [Limits](#limits) for what to watch for.

## What is computed, and its bounds

- **Nothing is sent to a server.** Everything is computed in the browser, and no network is needed after loading (the web fonts are loaded when there is a network, the system fonts used when not).
- **At every change**, `update()` computes every result of the screen with `analyze()` (`090-analysis.ts`) and draws the panels shown. The computation is the same whatever panels are shown.
- **H∞ mixed-sensitivity design**: bisection on γ (relative accuracy 10⁻⁴), each step solving two Riccati equations.
- **Frequency responses**: 400 frequencies for the Bode diagrams and singular values, 2000 for the Nyquist plot, a grid of 2000 and a golden-section search for the peak of robust performance, adaptive Simpson's rule for Bode's sensitivity integral (mostly 1000–2000 frequencies).
- **Time responses**: about 500 recorded times. A linear system is solved exactly at the sample times by one matrix exponential (no time step), so the cost hardly depends on the final time.
- **A set of plants**: the responses, frequency responses and robust stability for each value of the parameter (the number of values × the costs above).
- **Panels computed after the page is drawn**: the structured singular value μ (the upper bound at each frequency by bisection on LMIs, the lower bound by power iteration), the LMIs (primal–dual interior-point method), the margins k_m of LQG, LPV and μ of every reduced order take 0.3 s to a few seconds each, so they are computed in Web Workers (version 0.76.0; at most the number of processors less one at once), and the panel is drawn again when they are done. Their results are kept while their inputs stay the same; the button Stop of the panel stops them. Since version 0.79 the panel of μ and the comparison also search the worst step response inside the box of the parameters (at most 300 step responses, about 0.1 s for the two-inertia system).
- **The language**: a change rewrites every text of the page and draws the panels again. The dictionary is in the page, so nothing is loaded.

## How it is measured

| | |
| --- | --- |
| Computer | a cloud server: Intel Xeon 2.1–2.3 GHz, 2 cores (about an ordinary laptop) |
| Browser | Chrome 159 (headless, from Playwright) |
| Slow processor | the same computer with Chrome's CPU throttling at 4×, the setting with which Lighthouse makes a fast desktop stand for a mid-range phone ([Lighthouse: throttling](https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md)); this computer is not a fast desktop, so it is a severe stand-in for a phone |
| Network | left out: the web fonts are not loaded; the download is estimated from the size of the file |
| Settings | the start-up settings (two-inertia system with H∞ mixed sensitivity), with the first panels and with every panel; a PID controller; H∞ loop shaping; a set of plants with 5 values of J_L and robust stability; a comparison with two designs; a reduced controller implemented digitally; the four-tank system (2 inputs, 2 outputs) |
| Panels | every panel shown unless the table says otherwise (the heaviest case) |
| Panels computed after the drawing | a change of the settings on a fresh page showing that panel alone, timed until the panel has shown no button Stop for 0.5 s, with the longest task of the page meanwhile (median of 3 runs) |
| Workers | the times of update and of the language are measured once the workers are idle (their computations would slow the page down on a computer with two processors) |
| Times | medians of 7 runs, measured in the page with `performance.now()` around `update()` and the update of the style and layout of the page (the next frame is drawn after that); the computation alone (`analyze()`) measured in Node |

The results are rated by Google's [RAIL model](https://web.dev/articles/rail) and [Interaction to Next Paint (INP)](https://web.dev/articles/inp):

- a response within 100 ms feels immediate; for that an input is handled within 50 ms;
- an interaction that shows its result within 200 ms is "good", over 500 ms "poor".

## Results

### Download size of the page (index.html, everything in one file)

| Form | Size |
| --- | --- |
| As it is | 2364 KB |
| gzip | 670 KB |
| Brotli | 454 KB |

### Start-up (without the network): to the first drawing

| This computer | Processor 4× slower |
| --- | --- |
| 459 ms | 1666 ms |

### Computing and drawing everything again after a change (update)

| Settings | Computation alone (Node) | update, this computer | update, processor 4× slower |
| --- | --- | --- | --- |
| Start-up settings (two-inertia system, H∞ mixed sensitivity), the first panels | 70 ms | 68 ms | 222 ms |
| Start-up settings, every panel | 51 ms | 127 ms | 507 ms |
| Two-inertia system, PID controller | 17 ms | 99 ms | 330 ms |
| Two-inertia system, H∞ loop shaping | 47 ms | 99 ms | 385 ms |
| Set of plants (5 values of J_L) and robust stability | 74 ms | 184 ms | 586 ms |
| Comparison with two designs (PID, H∞ loop shaping) | 65 ms | 155 ms | 539 ms |
| Controller reduced to 3 states and implemented digitally (T = 5 ms) | 68 ms | 178 ms | 606 ms |
| Four-tank system (2 inputs, 2 outputs), H∞ mixed sensitivity | 62 ms | 130 ms | 416 ms |

### Panels computed after the page is drawn: from the change to the result shown (this computer)

| Panel (shown alone) | Time to the result (in a worker) | Longest task of the page meanwhile |
| --- | --- | --- |
| Structured singular value μ (μ over frequency, the margin k_m) | 1221 ms | 89 ms |
| LQG and LTR (the margins k_m of three controllers) | 549 ms | 132 ms |
| Design with LMIs | 742 ms | 87 ms |
| Gain scheduling and LPV | 390 ms | 91 ms |
| Analysis with LMIs (norms, quadratic stability of the box) | 4646 ms | 99 ms |
| Controller reduction (μ of every order) | 6393 ms | 129 ms |

### Changing the language (every panel shown)

| This computer | Processor 4× slower |
| --- | --- |
| 153 ms | 472 ms |

Measured on Intel(R) Xeon(R) Processor (2 cores), Chrome 158.0.8127.107.

## What this evaluation fixed

Version 0.76.0 moved the heavy computations of the panels into Web Workers (`109-work.ts`, `411-worker.ts`): the page's longest task while μ, the LMIs or the reduction are computed is now about 0.1 s instead of the whole computation (up to 3.3 s on this computer, over 10 s on a slow phone), and a computation can be stopped. The results are the same; a computation takes about a third longer in a worker, and the download grows by about 190 KB (the script of the workers, 50 KB with gzip).

Version 0.75.2 measured the panels added after version 0.52.0 (μ, LMIs, H2 and LQG, LPV, reduction, sampled data) and made these changes, without changing the results (the tables of [numerical accuracy](ACCURACY.md) and the numbers of the textbook are the same):

- the Schur complement of the LMI solver (`044-sdp.ts`) is computed from the nonzero entries of the constraint matrices (the sums in the same order as before), and blocks of size 1 with no inverse or eigenvalues;
- the margins k_m of LQG and of the comparison of designs compute the margin alone, not μ over frequency (`marginGrid` of `099-structured.ts`);
- the frequency response of a system (`freq` of `034-ss.ts`) uses one function made once for the system, which reuses its work arrays;
- the matrix helpers (`zeros`, `add`, `transpose`, …; `030-matrix.ts`, the same file as LambdaPhi's) are plain loops;
- the LMIs of the panel Gain scheduling and LPV are computed after the page is drawn, as the other heavy panels.

Compared with version 0.75.1 by the same script (this computer):

| | Version 0.75.1 | Version 0.75.2 |
| --- | --- | --- |
| Computing and drawing every panel again after a change (start-up settings) | 567 ms (2363 ms with the processor 4× slower) | 144 ms (528 ms) |
| Changing the language | 526 ms (2056 ms) | 95 ms (479 ms) |
| Structured singular value μ | 1887 ms | 853 ms |
| LQG and LTR | 5297 ms | 503 ms |
| Design with LMIs | 1476 ms | 666 ms |
| Gain scheduling and LPV | 541 ms (holding up the page) | 336 ms (after the drawing) |
| Analysis with LMIs | 7756 ms | 3309 ms |
| Controller reduction | 7028 ms | 3131 ms |

Most of the time left is the quadratic stability of the box in Analysis with LMIs (an LMI at each vertex) and μ of every reduced order (bisection on LMIs).

Earlier evaluations:

When this evaluation began (version 0.50.0), the computation alone of the same settings took 0.3–1.1 s (measured with the same script: start-up settings 1.0 s, PID 0.38 s, set of plants 1.06 s, four-tank system 0.29 s). Over 80 % of it was the frequency response G(jω), and half of that the 20 001 frequencies of Bode's sensitivity integral. Version 0.51.0 made three changes, which make the computation 3–9 times faster without changing its results (the tables of [numerical accuracy](ACCURACY.md) and the numbers of the textbook are the same):

- the linear equations of the frequency response are solved in complex arithmetic on flat arrays, not as a real matrix of twice the size (`csolve` of `031-complex.ts`);
- when one system is evaluated at many frequencies, its work arrays are reused (`freqFn`, `gainFn`), as in robust performance and the sensitivity integral;
- the largest singular value of a system of one input and one output is its absolute value, with no singular value decomposition (`csigmaMax`).

Version 0.52.0 changed Bode's sensitivity integral, which took about a fifth of the computation, from trapezoids on 20 001 frequencies to adaptive Simpson's rule: the computation of a loop of one input and one output is 15–40 % faster (the four-tank system, with several inputs and outputs and no sensitivity integral, is not changed), and the integral now agrees with its formula to 10⁻⁸ or better instead of about 10⁻² (the start-up settings with mixed sensitivity) ([numerical accuracy](ACCURACY.md)). The answers of the textbook (to three decimals) do not change.

Also, the name `performance` of the function of robust performance hid the page's own `performance` (the timing API): it is now `robustPerformance`, and the build fails when an exported name would hide a name the page already has (`scripts/build.ts`).

## Limits

- **The time is computation and the drawing of many panels.** The computation of `analyze()` does not depend on the panels shown, but with every panel shown the drawing takes about 0.1 s (0.3 s at the slow speed).
- **The heavy panels** (μ, LMIs, reduction, D–K iteration, sampled data, the comparison) are computed in Web Workers; the page can be used meanwhile, a computation for settings that have since changed is stopped, and the button Stop stops one. In a worker they take about a third longer than on the page (on this computer, version 0.76: Analysis with LMIs 4.5 s against 3.3 s, reduction 4.1 s against 3.1 s; since version 0.77 the grid of μ refined around its peaks adds about 10 % to μ and 30 % to the reduction), and on a computer with two processors the page answers more slowly while they run (update of every panel about 0.25 s instead of 0.12 s). Analysis with LMIs and reduction take over 10 s on a slow phone.
- **The heaviest settings** are a set of plants (in proportion to the number of values), the comparison of designs (to the number of designs), and a reduced controller implemented digitally. On a slow phone a change takes 0.5–0.7 s.
- **The H∞ design** solves Riccati equations at every step of the bisection on γ; weights of higher order (more states in the generalized plant) take longer.
- **Large systems.** The cost of the matrix computations grows as the cube of the number of states. The examples have a few to a dozen states; systems of more than 20 states take much longer.
- **Other computers.** The times are roughly in proportion to the speed of the processor: a recent laptop is faster than this server, an old phone slower than the 4× column.

## Reproducing the measurements

```bash
npm run build
npm run performance               # the tables of this document (about ten minutes)
npm run performance -- --lang=ja  # the tables of PERFORMANCE.ja.md (Japanese)
node --test tests/timing.test.ts
```

The times vary by 10–20 % from one measurement to the next.
