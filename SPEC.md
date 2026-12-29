<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# GammaDelta — Robust Control Simulator: Specification

English | [日本語](SPEC.ja.md)

GammaDelta (Robust Control Simulator) is educational software for robust control that runs entirely in the browser. You set the plant and its uncertainty (intervals of parameters, weighted unstructured uncertainty) and design a controller; the frequency responses and singular values, the tests of robust stability and robust performance, and the time responses of the perturbed plants are computed and redrawn at once. It is the sister app of SigmaOmega (classical control) and LambdaPhi (modern control), made the same way.

> This document is the specification before the app is made (version 0, 24 December 2026). Its functions come from the detailed outline of the textbook (`OUTLINE.md` of `m-koga/gammadelta-textbook`). It is revised with each version to describe what is built.

## 1. Overview

| Item | Description |
| --- | --- |
| Name | GammaDelta. Subtitle "Robust Control Simulator" (translated with the page; the name is not). From γ, the bound on the H∞ norm, and Δ, the uncertainty. Key of the browser storage and channel of the textbook's links: `gammadelta` |
| Author | Masanobu Koga (Kyushu Institute of Technology) |
| License | Apache License 2.0 (`LICENSE`). Every source file starts with `SPDX-License-Identifier: Apache-2.0` and the copyright line |
| Purpose | Let students try the analysis and design of robust control systems in lectures and exercises. Used by two textbooks: the first, "Hands-On Robust Control" (`m-koga/gammadelta-textbook`), and a second, an introduction for graduate students |
| Users | Students of robust control (after classical and modern control); teachers showing examples in lectures |
| Use | Open one HTML file (`index.html`) in a browser. No computation on a server, no sign-in |
| Publication | A claude.ai artifact (made by the account that keeps working on it, shared in the organization), and GitHub Pages (<https://m-koga.github.io/gammadelta/>, deployed with each release by `.github/workflows/release.yml`, with a web app manifest so that it can be installed as an app). Source on GitHub (`m-koga/gammadelta`); each release has `index.html`, the core and the site |
| Systems | Continuous-time linear time-invariant systems (transfer functions and transfer-function matrices, state space, generalized plants). Single- and multi-input multi-output (2 × 2 first). Up to 20 states (the order of the generalized plant with its weights) |

Terms and symbols (as in the textbook): plant $G$, controller $K$, generalized plant $P$ (inputs $w, u$, outputs $z, y$), loop transfer function $L=GK$, sensitivity $S=(I+L)^{-1}$, complementary sensitivity $T=L(I+L)^{-1}$, uncertainty $\Delta$, weights $W_S, W_T, W_u, W_A, W_I, W_O$, bound $\gamma$ on the H∞ norm.

## 2. Screen

The screen is made as LambdaPhi's: from the top, the header (icon, name and subtitle, language, version and changelog), the menu bar, the band of the scenario, the settings panel on the left and the panels on the right. The arrangement of the panels, the handles ⠿, ×, ⇤ and ⧉, zooming, panning and tooltips in the plots, the narrow screens and the bottom bar on phones, and the mathematics set by MathJax are as in LambdaPhi. The colour of the menu bar differs from the two sister apps (proposal: deep purple).

Version 0.18: the menu bar, the settings panel (one section at a time; ≪, ⇔ and its right edge), the panels in rows (⠿, the edges, ×, ⇤ and ⧉; the presets of View settings), the separate windows, the bar on phones, the files, the exports and the user manual, as in LambdaPhi. The band of the scenario and the zoom of the plots are not made yet; MathJax since version 0.56 (the state equations and transfer functions of the panels and the formulas of the card Controller, as HTML without the network). The menus as made:

| Menu | Items (version 0.18) |
| --- | --- |
| File | Open file, Save to file, Copy link, Reset to defaults, Export results (time response — t, r, y, u — and frequency responses as CSV; block diagram as PNG and SVG; plant, controller and generalized plant for MATLAB/Octave and Python) |
| Plots to show | Block diagram, Time response of the output (version 0.32; Time response in version 0.29, Step response before), Time response of the input (version 0.29), Bode diagram of the sensitivity and complementary sensitivity (version 0.31; before, Sensitivity and complementary sensitivity), Bode diagram of the open loop, Nyquist plot, State-space model of the plant, Transfer function of the plant, State-space model of the controller, Transfer function of the controller, Transfer functions of S and T, Transfer functions of the weights, State-space model of the generalized plant, Set of plants and weight. Version 0.38: in groups with headings — Control system (Block diagram and the two time responses), Plant (its state-space model and transfer function, the set of plants and weight, the generalized plant), Controller, Sensitivity and complementary sensitivity (the Bode diagram of S and T, their transfer functions, the weights), Open loop (Bode diagram, Nyquist plot). Version 0.39: in the groups Plant, Controller and Sensitivity and complementary sensitivity the items leave out the words of the heading (the full name in the tooltip and the heading of the panel) |
| System setup | Plant, Uncertainty of the plant (version 0.35; before, Uncertainty), Variations of the plant (simulation) (version 0.35; in version 0.34, Variations of the plant; before, Simulation, with the end time, which is now in the panels of the time responses), Controller, Reference, Disturbance, Measurement noise, Actuator saturation, Design specifications, Interval polynomial (in this order since version 0.40), Uncertain parameters (version 0.60, after Variations of the plant (simulation)) |
| Analysis and design | Norms and singular values, Robust stability, Robust performance and the limits, H∞ design, Mixed-sensitivity design, H∞ loop shaping, Verdicts of the design specifications (version 0.33; before, Design specifications), Performance evaluation (version 0.37; before, Results), Comparison of designs, Model reduction, Digital control (version 0.36; before, the one panel Reduction and implementation), Interval polynomial and Kharitonov's theorem (in this order since version 0.41), Structure of the uncertainty, Parameter plane, Structured singular value μ (version 0.60), D–K iteration (version 0.61), Linear matrix inequalities (LMI) (version 0.63), Analysis with LMIs (version 0.64) |
| Exercises | The self-check exercises and the design tasks, by topic |
| View settings | 1 column, 2 columns, Side by side, Reset the layout, Reopen the separate windows |
| Help | The user manual (`docs/manual/manual.<lang>.md`) |

The plan:

| Menu | Items |
| --- | --- |
| File | Open file, Save to file, Copy link, Name and task of the scenario, Compare & reset, Reset to defaults, Export results (time response, frequency response and singular values as CSV; block diagram as PNG and SVG; matrices of the controller and the generalized plant for MATLAB/Octave and Python) |
| Plots to show | Time response, Animation (two-inertia system and others), Block diagram, Bode plot, Nyquist plot, Singular values, Transfer function, State equation |
| System setup | Sections of the settings panel: Plant, Uncertainty, Controller, Weights (design specifications), Reference (input), Disturbance, Measurement noise, Actuator saturation |
| Analysis and design | The panels of analysis and design (section 4) |
| Exercises | Self-check exercises and design tasks, under topics numbered in the order of the textbook's chapters |
| View settings | Arrangement of the panels, Reset the layout |
| Help | The user manual |

## 3. Setting up the system

### 3.1 Plant

| Kind | Description |
| --- | --- |
| Example systems | Two-inertia system (motor and load joined by a shaft; the speed measured on the motor's or the load's side; parameters: inertias of the motor and the load, stiffness and damping of the shaft, viscous friction), first-order lag, mass-spring-damper, first-order lag with dead time (Padé approximation), 2 × 2 systems (the linearized four-tank system, a system whose gain differs greatly with direction), cart inverted pendulum (linearized) |
| Transfer function | Each entry an expression in s (numbers, + − * / ^, parentheses; a product without * binds closer than /), brought to its lowest terms; a matrix of them (entries separated by commas, rows by ;) for several inputs and outputs; each entry realized in the controllable canonical form (version 0.25) |
| State space | Matrices A, B, C, D written as in MATLAB; D = 0 is the zero matrix (version 0.25) |
| Limits of an entered plant | As many inputs as outputs, at most 4; at most 20 states; each entry proper. A text with an error is marked with its message and not used (the settings keep the last plant without errors). An entered plant has no parameters: the set of plants has only its dead time, and no parameter can be varied |
| Generalized plant | Matrices A, B₁, B₂, C₁, C₂, D₁₁, D₁₂, D₂₁, D₂₂ (second book, and further study in chapter 10) |

### 3.2 Uncertainty

| Kind | Description | Ch. |
| --- | --- | --- |
| Intervals of parameters | A lower and an upper bound for each parameter of an example system. A set of models from points of the intervals (grid, random, vertices). Version 0.2 varies one parameter by a list of factors (with the nominal controller; the responses and |S| drawn together, and the stability of each closed loop) | 1, 4, 5 |
| Interval polynomial | An interval for each coefficient of the characteristic polynomial (Kharitonov's test). Version 0.6: the card Interval polynomial (lower and upper bounds from a₀ upwards, the largest ω of the value sets) | 5 |
| Unstructured uncertainty | Additive $G+W_A\Delta$, multiplicative (output $(I+W_O\Delta)G$, input $G(I+W_I\Delta)$), $\|\Delta\|_\infty\le1$ | 4–7 |
| Fitting a weight | A weight covering the relative (or additive) errors of the set of models, by its order, poles, zeros and gain; automatic fit (the smallest gain that covers) and adjustment by hand. Version 0.5: the first-order weight $W_I(s)=(\tau s+r_0)/((\tau/r_\infty)s+1)$, with $r_0$ from the largest error at low frequencies, $r_\infty$ from its largest value, and the smallest covering $\tau$ by bisection; the card Uncertainty (ranges of factors of up to two parameters, the points, the largest dead time) and the panel Set of plants and weight | 4 |
| Uncertain real parameters | Version 0.60: the card Uncertain parameters (the range of each parameter of the two-inertia systems, the mass-spring-damper and the first-order lag as a percentage of its value, $p=p_0(1+(\mathrm{pct}/100)\delta)$, $|\delta|\le1$); each model written as its physics so that each parameter is one real scalar block of $\Delta$ (054-umodels.ts). Version 0.62: the dynamics left out at the input, $G(I+W_I\Delta_I)$ with $W_I$ of the card Uncertainty of the plant, as a full complex block after the real parameters | 2nd book 1–4 |

### 3.3 Controller

| Kind | Description | Ch. |
| --- | --- | --- |
| Classical controllers | P, PI, PID, lead and lag, notch (in series) | 2, 8, 9 |
| Transfer function or state space | Any controller | all |
| H∞ state feedback | One Riccati equation | 10 |
| H∞ output feedback | Two Riccati equations for a generalized plant, bisection on γ, and a suboptimal γ to choose | 10 |
| Mixed sensitivity | The generalized plant built from the weights $W_S, W_T, W_u$, and its H∞ design. Version 0.12: the panel Mixed-sensitivity design ($|W_S S|$, $|W_u KS|$, $|W_T T|$ against γ; $|S|$, $|T|$, $|KS|$ against γ/|W|; the peaks of the terms and the largest one, the bandwidths of S and T, ‖S‖∞, ‖T‖∞, the largest $|u|$, the slope of $|K|$ at high frequencies, the orders of G and the weights, and with the set of plants ‖W_I T‖∞ and the stable loops of the set) | 11, 13 |
| H∞ loop shaping | Shaping weights (pre and post) and the robust stabilization of Glover–McFarlane, stability margin $\epsilon$. Version 0.13: the controller kind H∞ loop shaping (the compensator of loop shaping as $W_1$, $K = W_1K_\infty$, γ/γ_min), the panel H∞ loop shaping ($|GW_1|$ and $|GK|$, γ_min, $\epsilon_{\max}$, $\epsilon$, the order and poles of the controller, the margins), and a prefilter of the reference $F(s) = 1/(s/\omega_F + 1)^n$ for every controller (two degrees of freedom) | 12, 13 |
| Two degrees of freedom | A prefilter on the reference | 12 |
| Decentralized and inverse-based control | For comparison with several inputs and outputs | 7, 13 |
| Order reduction | The controller's order lowered by balanced truncation | 14 |
| Digital control | Discretization with a zero-order hold, sampling period, update equations exported (C, Python) | 14 |

### 3.4 Reference, disturbance, noise, saturation

As in LambdaPhi (step, ramp, sine; where the disturbance enters; measurement noise; limit of the input). Version 0.26: the signals of the time response (version 0.27: in three sections of the settings, Reference, Disturbance and Measurement noise, each chosen in the menu System setup; r in the block diagram opens Reference; a disturbance of amplitude 0 or a noise of 0 is not drawn) — the reference r₁ (step, ramp, sine; amplitude, angular frequency), the disturbance (none, step, sine; at the input or the output of the plant, one channel; amplitude, start time t₀, angular frequency), the standard deviation of the measurement noise added to every measured output (a normal pseudo-random sequence with a fixed seed, held over each step). The responses are exact at the samples (the signal generator and the loop propagated together; the noise by a zero-order hold), y = T F r + S G d_i + S d_o − T n and u = K S F r − K S G d_i − K S d_o − K S n. The panel (Time response since version 0.29, with the inputs in Time response of the input) shows the responses, the block diagram shows d and n, and the plants with a varied parameter or gain errors get the same signals; the design specifications and the comparison of designs stay on the step response. The limit of the input is the one of the comparison of designs (version 0.13). Version 0.30: the section Actuator saturation (as LambdaPhi) — every input limited to |u_i| ≤ u_max before the plant; the time responses (nominal, varied parameter, gain errors) then simulated step by step with the plant, the controller and the prefilter held over each step (no anti-windup); its block in the block diagram and ±u_max in the panel Time response of the input; the design specifications and the comparison of designs stay linear.

### 3.5 Design specifications

Specifications in the frequency domain given by weights ($W_S, W_T, W_u$ and the weights of the uncertainty), and of the time response (overshoot, settling time, limit of the input; overshoot relative to the final value).

## 4. Displays and analysis

| Panel | Contents | Ch. |
| --- | --- | --- |
| Block diagram | Version 0.17: the panel Block diagram, the system of the settings drawn from the parts they use (prefilter, controller and its kind, reduced order, digital controller with sampler and zero-order hold, plant with a varied parameter, gain errors, the uncertainty W_I Δ or W_A Δ of the set of plants), each part going to its setting. Version 0.19: the structure of the controller (the parallel terms of PID, the elements of loop shaping in series, K∞ and the shaping weight W₁, the weights W_S, W_u, W_T of mixed sensitivity with z₁, z₂, z₃) and the values of its parameters. Version 0.20.1: only the elements used of the compensator of loop shaping. Version 0.21: the mode Generalized plant (P with w, u, z, y and the controller below it: mixed sensitivity with the uncertainty of the set, or the coprime-factor problem of H∞ loop shaping) | 1– |
| State-space models | Version 0.22: the panels State-space model of the plant ([A B; C D] of G, labelled by x, u, y) and State-space model of the generalized plant ([A B₁ B₂; C₁ D₁₁ D₁₂; C₂ D₂₁ D₂₂] of the generalized plant of the block diagram, its rows and columns labelled by the states of G and of the weights, the inputs w, u and the outputs z, y; the sizes of the blocks). The same P in the export of the matrices. Version 0.22.1: both in the menu Plots to show. Version 0.23: the panels Transfer function of the plant, State-space model of the controller ([A_K B_K; C_K D_K], labelled by x_K, e, u) and Transfer function of the controller (each entry as a ratio of polynomials in its lowest terms with a monic denominator, and its poles and zeros). Version 0.28: the panel Transfer functions of S and T (each entry of the sensitivity and the complementary sensitivity, S_ij and T_ij from r_j to e_i and y_i). Version 0.24: the panel Transfer functions of the weights (W_S, W_T, W_u; W_I when the set of plants is on; the shaping weight W₁ of the H∞ loop shaping; what each is used for) | 1–, 10–13 |
| Time response | Responses of the nominal model and of the set of models together (as a band); responses with an error at the input | 1, 4, 7, 12, 13 |
| Bode plot | Plant, controller, loop transfer function, the set of models and weights | 2, 4, 9 |
| Nyquist plot | Loop transfer function with the uncertainty disks and the set of models | 2, 5 |
| $S$ and $T$ | $|S|$, $|T|$ (singular values with several inputs and outputs) with the inverse weights $1/|W_S|$, $1/|W_T|$ | 2, 6, 11 |
| Margins | Gain, phase and vector margins ($1/\|S\|_\infty$), delay margin. Version 0.3: the three but the delay margin (in the results), the phase in the Bode diagram and the Nyquist plot (with the circle of the vector margin) | 2 |
| Singular values and norms | Singular values against frequency, the H∞ norm and its frequency, the H2 norm, singular value decomposition and principal directions. Version 0.4: the panel Norms and singular values (G, L, S, T or KS; the SVD at ω₀, the condition number, and for two inputs the gain in a direction θ) | 3, 7 |
| Uncertainty | Relative errors of the set of models with the weight, fitting | 4 |
| Robust stability | The M–Δ structure, the values of $\|W_T T\|_\infty$ and others with the verdict, uncertainty disks on the Nyquist plot. Version 0.6: the panel Robust stability for the weight $W_I$ of the set ($|T|$, $1/|W_I|$, $|W_I T|$; $\|W_I T\|_\infty$, the verdict, the margin $1/\|W_I T\|_\infty$, and the plants of the set checked one by one, a dead time by its Padé approximation of order 2), and the discs $|W_I L|$ around $L(j\omega)$ on the Nyquist plot (red where a disc contains $-1$) | 5, 7 |
| Parametric uncertainty | Kharitonov's four polynomials and their test, the value set at each frequency with the origin. Version 0.6: the panel Interval polynomial and Kharitonov's theorem (the four polynomials, their stability and roots, the verdict, the value sets at 31 frequencies, and whether one on a fine grid contains the origin) | 5 |
| Structured uncertainty and μ | Version 0.60: the loop M–Δ of the uncertain parameters with the controller (099-structured.ts). The panel Structure of the uncertainty (the blocks of Δ and their ranges, the size of M, the largest error of $F_u(P,\Delta)$ against the model at the vertices of the box); the panel Parameter plane (the stability on a 61 × 61 grid of two chosen parameters over twice their ranges, the others nominal, with the box of the ranges, the box scaled by $k_m$ and by $1/\|M\|_\infty$); the panel Structured singular value μ (the upper and lower bounds of μ at 40 frequencies and around the frequency of the worst parameters, $\bar\sigma(M)$, the peak and the verdict μ < 1, the margin $k_m$ with the worst combination and its frequency, the verdict of the small-gain theorem, the step responses at the vertices of the box with the worst one; computed after the page is drawn, only while the panel is shown) | 2nd book 1–4 |
| Robust performance with μ and D–K iteration | Version 0.61: in the panel Structured singular value μ, robust performance by the main loop theorem (a full block of performance from $[W_Se; W_uu]$ to $r$ added to $\Delta$; its μ, peak and verdict, and the nominal performance); the panel D–K iteration (049-dk.ts on that generalized plant: the order of the fits of D 0–4, the most iterations 1–8, one iteration at a time or to the end after the page is drawn; μ of each iteration at 30 frequencies, the scalings $d_i(\omega)$ and their fits, the record (γ reached, the peak of μ with real and with complex parameters, the order of K, the method), the step responses of the best controller at the vertices of the box) | 2nd book 4, 5 |
| Linear matrix inequalities | Version 0.63: the panel Linear matrix inequalities (LMI) (055-lmi-plane.ts): an LMI $F(x) \succeq 0$ in $x = (x_1, x_2)$ — the Schur complement $[[x_1, 1], [1, x_2]]$, the Lyapunov inequalities $X \succeq 0$, $-(A^\top X + XA) \succeq 0$ of a 2 × 2 $A$ with $X = [[x_1, x_2], [x_2, 1]]$, or $F_0 + x_1F_1 + x_2F_2$ of entered symmetric matrices; its feasible set on a 121 × 49 grid of the range; min $c^\top x$ by the interior-point method of 044-sdp.ts from $x = 0$ with the path of the iterates, the line $c^\top x = $ the optimum, the gap and the largest residual of each iterate (log₁₀), the status, the solution, the primal and dual costs, the duality gap, the iterations, the smallest eigenvalue of each block, and for the Lyapunov inequality the eigenvalues of $A$ | 2nd book 6 |
| Analysis with LMIs | Version 0.64: the panel Analysis with LMIs (100-lmi-analysis.ts): for $T$, $S$ or $KS$ of the loop, the least $\gamma$ of the bounded real lemma ($X \succeq 0$, $[[A^\top X + XA, XB, C^\top], [B^\top X, -\gamma I, D^\top], [C, D, -\gamma I]] \preceq 0$) and $\sqrt{\min \operatorname{tr} W}$ of the H2 LMI ($AP + PA^\top + BB^\top \preceq 0$, $[[W, CP], [PC^\top, P]] \succeq 0$; infinite when $D \ne 0$), both on the balanced realization, beside the Hamiltonian bisection and the Gramian. For the box of the uncertain parameters scaled by $f$, the closed-loop matrices $A_i$ at its vertices (multi-affine dependence: their convex hull holds the box), in coordinates of a diagonal balancing, the slowest decay and the nominal Lyapunov matrix; quadratic stability: least $t$ with $A_i^\top X + XA_i \preceq tI$, $I \preceq X \preceq 10^4 I$; parameter-dependent: least $t$ with $[[FA_i + A_i^\top F^\top, X_i - F + A_i^\top G], [\cdot, -G - G^\top]] \preceq tI$, $I \preceq X_i \preceq 10^4 I$, $\|F\|, \|G\| \le 10^4$; each verdict checked by the eigenvalues of the matrices found; the largest scalings $k_Q$, $k_P$ by bisection to 1 % (a failed run tried again at 0.995 of the scaling) up to the exact margin $k_m$ (at most 50), $k_P$ on a press of a button, one LMI at a time. Controller modes faster than $10^3$ times the plant's fastest pole are residualized for the LMIs | 2nd book 7 |
| Robust performance | The three verdicts (nominal performance, robust stability, robust performance; $\| |W_S S|+|W_T T| \|_\infty$ for one input and output), against frequency. Version 0.6/0.7: the panel Robust performance and the limits ($|W_S S|$, $|W T|$ and their sum with $W = W_I$ of the set or $W_T$; the three verdicts; $\ln|S|$ on a linear axis, Bode's sensitivity integral computed and by its formula; the unstable zeros and poles of $G$ with the lower bounds $|W_S(z)|$, $|W(p)|$); example plants with an unstable zero and an unstable pole | 6, 7 |
| Limits of performance | Bode's sensitivity integral, bounds on the bandwidth from unstable zeros and poles and from dead time | 6 |
| Several inputs and outputs | Condition number, RGA, verdicts for uncertainty at the input or the output. Version 0.8: the RGA at ω₀ and $S_I$, $T_I$ in the panel Norms and singular values; the decoupler $G(0)^{-1}$ with PID; gain errors $G(I+E)$ or $(I+E)G$ in the simulation (dashed responses, stability); a multivariable PID takes the sign of each diagonal element of $G(0)$ Version 0.14: the four-tank system (2 × 2, linearized), the H∞ loop shaping of several loops with a diagonal or an aligned shaping weight (W₁ = G(0)⁻¹ diag(W)), and the comparison of designs over the plants with the input or output gain errors at every combination of their signs, with the interaction (the largest |y₂| after a step of r₁) | 7, 13 |
| H∞ design | Version 0.11: the panel H∞ design (the bisection on γ with the reason of each failure; X∞, Y∞, ρ(X∞Y∞) and γ² at the chosen γ; the order and poles of the controller; γ/γ_opt down to 0.5 to see a level without a controller) | 10 |
| Loop shaping | Bounds for the loop transfer function, adding compensators. Version 0.10: the controller kind Loop shaping (gain, PI, lead or lag, notch, low-pass filter) and the bounds $|W_S|+1$ and $1/(|W_T|+1)$ on the Bode diagram | 9 |
| H∞ design | The generalized plant, the steps of the iteration on γ (each condition of existence), the solutions of the Riccati equations, the controller's poles and order | 10–13 |
| Comparing designs | Several controllers on the same set of models (frequency responses, verdicts, time responses), search for the worst case. Version 0.13: the panel Comparison of designs (up to 4 kept designs, each with its controller and prefilter, on the plant and the set of the settings: the step responses of y and u, the nominal and worst measures, the stable loops of the set, ‖S‖∞, ε; a limit of |u| simulated with the plant and the controller held over each sample) | 12, 13 |
| Order reduction | Hankel singular values, the order kept and the error bound $2\sum\sigma_i$, comparison with the full controller. Version 0.15: the panel Reduction and implementation (balanced truncation of K or K∞, the bound and the actual error against 1/‖S G_s‖∞; a sampling period with Tustin or a zero-order hold, the sampled step response, spectral radius and margins, the set, and the update equations). Version 0.36: two panels, Model reduction (the truncation) and Digital control (the sampled loop of the controller, reduced when an order is set) | 14 |
| Digital control | The discretized controller, sampling period and robustness, update equations | 14 |
| Calculation steps (by hand) | The steps of the textbook's examples: H∞ norm (first and second order), Kharitonov's polynomials, conditions of robust stability, and others | 3, 5, 10 |

## 5. Exercises

- **Design tasks**: make a controller that meets the specifications (robust stability, nominal performance, time response) for a given set of models, graded (chapters 8 and 13, general review). The number changes the values of the task. Version 0.9: the card and panel Design specifications (limits on the overshoot, settling time and largest |u|, for the nominal plant and every plant of the set; the verdicts of nominal performance, robust stability and robust performance); version 0.16: the tasks with numbers (the panel Design task: robust speed control of a two-inertia system, robust control of a first-order lag with a dead time; specifications on the worst plant of the set from a reference PI design with slack; the check that the conditions of the task are unchanged; a reference design); version 0.44: two more kinds, robust stabilization of an unstable first-order system (its gain in a range, an actuator lag) and robust position control of a mass-spring-damper (its mass and damping in ranges; a PID reference design). Version 0.50: the units of the parameters of a physical model. Version 0.49: the reference None (zero-input response). Version 0.48: an initial state for every plant (the states of its state-space model when it is not a physical model). Version 0.47: the states of a physical model and its initial state x(0) in the card Plant; the time responses add the free response of the loop from x(0) (S.x0). Version 0.46: the card Plant shows a sketch of each example plant (415-plant-sketch.ts). Version 0.45: an exercise opens only the panels it needs and closes the others (a self-check exercise: its panel alone, then with Try it in the simulator the panels where its answer is read; a design task: the task, the time responses of the output and the input, the verdicts and robust stability).
- **Self-check exercises**: the calculations of the chapters. The number changes the values; the entries are checked (within about 1 %), the answer and the steps are shown, and Try it in the simulator puts the problem in the settings with the panel where its answer can be read. Version 0.43: fifteen kinds — sensitivity of a first-order loop, gain crossover and phase margin (ch. 2); H∞ and H2 norms of a first-order system, resonance peak of a second-order system, singular values of a matrix (ch. 3); relative error of a dead time, nominal gain of an uncertain gain (ch. 4); small-gain theorem, Kharitonov's theorem (ch. 5); Bode's sensitivity integral, limit of an unstable zero (ch. 6); relative gain array (ch. 7); weight of the sensitivity (ch. 9–11); Hankel singular value of a first-order controller, discretization by Tustin's method (ch. 14).

## 6. Files and links

As in LambdaPhi: the whole setting saved to and opened from a JSON file, and put in a link `#lang=…&s=…`. The textbook's Web edition opens the app in the state of an example (channel `gammadelta`, `ping`, `pong`, `open`).

## 7. Languages

The ten languages of SigmaOmega and LambdaPhi: 日本語, English, 中文（简体）, 한국어, ไทย, Français, Deutsch, Español, Português, Русский (version 0.57.0; Japanese and English before). The page follows the language of the browser and keeps the choice; the fonts of Chinese, Korean and Thai are their Noto fonts (`src/css/015-languages.css`, and the plots by `font` of each entry). The list of languages in `src/ts/015-languages.ts`, the translations in `src/i18n.json`.

## 8. User manual

`docs/manual/manual.<lang>.md`, one for each language (made as LambdaPhi's; version 0.57.0: the ten languages, each with the names of its page and its own screenshots). Version 0.42: in LambdaPhi's form — numbered chapters (introduction, quick start, the screen, setting up the system, reading the panels, analysing robustness, designing robust control, writing the inputs, exercises (version 0.43: self-check exercises and design tasks), saving and exporting, the textbook) with a table of contents, the version and the links to the other languages as generated blocks (`npm run manual`), and screenshots in `docs/manual/img/` (`npm run manual -- --shots`; left out of the page). `tests/manual.test.ts` checks that the blocks are up to date, that every language has the same sections and screenshots, that every link reaches a heading, and that the manual names every plant, panel, group, section, controller, self-check exercise, design task, export and menu of the page.

## 9. Numerical methods (proposal)

| Computation | Method |
| --- | --- |
| Matrices, eigenvalues, matrix exponential | LambdaPhi's matrix layer (`030-matrix.ts`, the same file) |
| Lyapunov and Riccati equations | Lyapunov by the Kronecker product; Riccati by the sign function of the Hamiltonian matrix balanced by a diagonal change of coordinates, refined by Newton's method (an indefinite $R$ too) |
| Polynomials, transfer functions, basic frequency responses | SigmaOmega's computing layer |
| Singular value decomposition | One-sided Jacobi (complex matrices too) |
| H∞ norm | Bruinsma–Steinbuch (the fast version of Boyd–Balakrishnan): the lower bound is raised with the imaginary-axis eigenvalues of a Hamiltonian matrix; the first lower bound from $\omega=0,\infty$ and the frequencies of the poles |
| H2 norm | From the controllability Gramian $W_c$: $\sqrt{\mathrm{tr}(CW_cC^{\mathsf T})}$ |
| H∞ controller | The formulas of Doyle–Glover–Khargonekar–Francis (two Riccati equations and the coupling condition $\rho(XY)<\gamma^2$); bisection on γ for the optimum, and by default a suboptimal γ, 1.1 times the optimum. The panel shows how each condition is met. Version 0 requires $D_{11}=0$ ($W_S$ strictly proper) and $D_{12}$ of full column rank ($W_u$ is needed when $G$ is strictly proper); $D_{22}\ne0$ is handled |
| H∞ loop shaping | $\epsilon_{\max}$ and the central controller from the two Riccati equations of the normalized coprime factorization |
| Balanced truncation | Cholesky factors of the Gramians and a singular value decomposition (square-root method) |
| Kharitonov | Hurwitz test of the four polynomials; the value set at each frequency as a rectangle |
| Set of models | Grid, vertices or random points of the parameters (seeded pseudo-random numbers) |
| Time response | As in LambdaPhi (exact discretization with the matrix exponential) |

The accuracy is checked against examples with exact solutions and against reference values of python-control and slycot (used only in the tests), and kept as tables in `ACCURACY.md` and `ACCURACY.ja.md`; the times of computation in `PERFORMANCE.md` and `PERFORMANCE.ja.md`.

## 10. Non-functional requirements

As in LambdaPhi: one HTML file; all computation and storage in the browser; no external dependency but the web fonts and MathJax (with replacements when they cannot be loaded); the same settings give the same results; operated by mouse, touch and keyboard. Keys of the browser storage start with `gammadelta-`.

## 11. Development and quality assurance

Made as LambdaPhi: numbered TypeScript files in `src/ts`, bundled into `index.html` by esbuild (`npm run build`); files numbered below 400 are the computing layer and never touch the page; `npm run core` gathers the computing layer into `GammaDeltaCore` for the textbook. Example systems, panels, sections of the settings, design methods, exercises and languages are added as one entry of a table. Unit tests (`tests/`), browser tests (`ui/`, Playwright), and tests of accuracy and time. The development procedure is in `.claude/skills/gammadelta-dev/SKILL.md` (copied from LambdaPhi's `lambdaphi-dev`).
