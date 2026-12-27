<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# Time efficiency of GammaDelta

English | [日本語](PERFORMANCE.ja.md)

GammaDelta computes everything in the browser, again at every change of the settings. This document shows how long that takes, how it was measured and its limits, as a guide to what to expect on your computer or phone. It describes version 0.52.0. Every table under [Results](#results) is printed by `npm run performance` (`scripts/performance.ts`, measured as LambdaPhi's), and `tests/timing.test.ts` checks at every change that the computation has not become slow.

## Summary

| Action | Time (this computer / processor 4× slower) | Rating by the guides below |
| --- | --- | --- |
| Opening the page | drawn and usable after about 0.45 s / 1.6 s, plus the download (one file of 641 KB, 182 KB with gzip) | fast on this computer; a little over 1.5 s at the slow speed; about 1 s more for the first download on a slow mobile network |
| Changing a setting (entering a value, choosing in a menu) | 70–190 ms / 0.2–0.7 s to compute and draw everything again | "immediate" to "good" (within 0.2 s) on this computer; a noticeable wait at the slow speed, over 0.5 s for the heaviest settings (a set of plants, reduction with digital implementation) |
| Changing the language | 40 ms / 0.15 s | immediate on this computer, good at the slow speed |

Unlike LambdaPhi (mostly one simulation of a state-space model), GammaDelta runs many analyses together at every change (the H∞ design, the stability margins, robust performance, the sensitivity integral, …), so most of the time is computation (drawing takes 20–50 ms). See [Limits](#limits) for what to watch for.

## What is computed, and its bounds

- **Nothing is sent to a server.** Everything is computed in the browser, and no network is needed after loading (the web fonts are loaded when there is a network, the system fonts used when not).
- **At every change**, `update()` computes every result of the screen with `analyze()` (`090-analysis.ts`) and draws the panels shown. The computation is the same whatever panels are shown.
- **H∞ mixed-sensitivity design**: bisection on γ (relative accuracy 10⁻⁴), each step solving two Riccati equations.
- **Frequency responses**: 400 frequencies for the Bode diagrams and singular values, 2000 for the Nyquist plot, a grid of 2000 and a golden-section search for the peak of robust performance, adaptive Simpson's rule for Bode's sensitivity integral (mostly 1000–2000 frequencies).
- **Time responses**: about 500 recorded times. A linear system is solved exactly at the sample times by one matrix exponential (no time step), so the cost hardly depends on the final time.
- **A set of plants**: the responses, frequency responses and robust stability for each value of the parameter (the number of values × the costs above).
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
| Times | medians of 7 runs, measured in the page with `performance.now()` around `update()` and the update of the style and layout of the page (the next frame is drawn after that); the computation alone (`analyze()`) measured in Node |

The results are rated by Google's [RAIL model](https://web.dev/articles/rail) and [Interaction to Next Paint (INP)](https://web.dev/articles/inp):

- a response within 100 ms feels immediate; for that an input is handled within 50 ms;
- an interaction that shows its result within 200 ms is "good", over 500 ms "poor".

## Results

### Download size of the page (index.html, everything in one file)

| Form | Size |
| --- | --- |
| As it is | 641 KB |
| gzip | 182 KB |
| Brotli | 140 KB |

### Start-up (without the network): to the first drawing

| This computer | Processor 4× slower |
| --- | --- |
| 428 ms | 1637 ms |

### Computing and drawing everything again after a change (update)

| Settings | Computation alone (Node) | update, this computer | update, processor 4× slower |
| --- | --- | --- | --- |
| Start-up settings (two-inertia system, H∞ mixed sensitivity), the first panels | 123 ms | 118 ms | 433 ms |
| Start-up settings, every panel | 85 ms | 129 ms | 431 ms |
| Two-inertia system, PID controller | 30 ms | 65 ms | 201 ms |
| Two-inertia system, H∞ loop shaping | 52 ms | 96 ms | 306 ms |
| Set of plants (5 values of J_L) and robust stability | 103 ms | 164 ms | 554 ms |
| Comparison with two designs (PID, H∞ loop shaping) | 92 ms | 152 ms | 501 ms |
| Controller reduced to 3 states and implemented digitally (T = 5 ms) | 142 ms | 200 ms | 673 ms |
| Four-tank system (2 inputs, 2 outputs), H∞ mixed sensitivity | 122 ms | 164 ms | 551 ms |

### Changing the language (every panel shown)

| This computer | Processor 4× slower |
| --- | --- |
| 39 ms | 177 ms |

Measured on Intel(R) Xeon(R) Processor @ 2.30GHz (2 cores), Chrome 159.0.8154.112.

## What this evaluation fixed

When this evaluation began (version 0.50.0), the computation alone of the same settings took 0.3–1.1 s (measured with the same script: start-up settings 1.0 s, PID 0.38 s, set of plants 1.06 s, four-tank system 0.29 s). Over 80 % of it was the frequency response G(jω), and half of that the 20 001 frequencies of Bode's sensitivity integral. Version 0.51.0 made three changes, which make the computation 3–9 times faster without changing its results (the tables of [numerical accuracy](ACCURACY.md) and the numbers of the textbook are the same):

- the linear equations of the frequency response are solved in complex arithmetic on flat arrays, not as a real matrix of twice the size (`csolve` of `031-complex.ts`);
- when one system is evaluated at many frequencies, its work arrays are reused (`freqFn`, `gainFn`), as in robust performance and the sensitivity integral;
- the largest singular value of a system of one input and one output is its absolute value, with no singular value decomposition (`csigmaMax`).

Version 0.52.0 changed Bode's sensitivity integral, which took about a fifth of the computation, from trapezoids on 20 001 frequencies to adaptive Simpson's rule: the computation of a loop of one input and one output is 15–40 % faster (the four-tank system, with several inputs and outputs and no sensitivity integral, is not changed), and the integral now agrees with its formula to 10⁻⁸ or better instead of about 10⁻² (the start-up settings with mixed sensitivity) ([numerical accuracy](ACCURACY.md)). The answers of the textbook (to three decimals) do not change.

Also, the name `performance` of the function of robust performance hid the page's own `performance` (the timing API): it is now `robustPerformance`, and the build fails when an exported name would hide a name the page already has (`scripts/build.ts`).

## Limits

- **The time is computation.** Showing fewer panels does not shorten the computation (the first panels and every panel differ by 0–20 ms of drawing).
- **The heaviest settings** are a set of plants (in proportion to the number of values), the comparison of designs (to the number of designs), and a reduced controller implemented digitally. On a slow phone a change takes 0.5–0.7 s.
- **The H∞ design** solves Riccati equations at every step of the bisection on γ; weights of higher order (more states in the generalized plant) take longer.
- **Large systems.** The cost of the matrix computations grows as the cube of the number of states. The examples have a few to a dozen states; systems of more than 20 states take much longer.
- **Other computers.** The times are roughly in proportion to the speed of the processor: a recent laptop is faster than this server, an old phone slower than the 4× column.

## Reproducing the measurements

```bash
npm run build
npm run performance               # the tables of this document (about a minute)
npm run performance -- --lang=ja  # the tables of PERFORMANCE.ja.md (Japanese)
node --test tests/timing.test.ts
```

The times vary by 10–20 % from one measurement to the next.
