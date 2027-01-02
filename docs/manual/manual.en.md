<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# GammaDelta User Manual

Robust Control Simulator

<!-- BEGIN:version -->
**Version 0.79.0** (2027-01-02)
<!-- END:version -->

Masanobu Koga, Kyushu Institute of Technology

<!-- BEGIN:langs -->
[日本語](manual.ja.md) | English | [中文（简体）](manual.zh.md) | [한국어](manual.ko.md) | [ไทย](manual.th.md) | [Français](manual.fr.md) | [Deutsch](manual.de.md) | [Español](manual.es.md) | [Português](manual.pt.md) | [Русский](manual.ru.md)
<!-- END:langs -->

> This manual is the one the button **Help** of the simulator opens. The names of the screen are those of the English page. The screenshots are only in the version shown on GitHub.

## Contents

<!-- BEGIN:toc -->
- [1. Introduction](#1-introduction)
  - [1.1 What GammaDelta is](#11-what-gammadelta-is)
  - [1.2 What it runs on](#12-what-it-runs-on)
  - [1.3 How names are written](#13-how-names-are-written)
- [2. Quick start](#2-quick-start)
- [3. The screen](#3-the-screen)
  - [3.1 The header and the menu bar](#31-the-header-and-the-menu-bar)
  - [3.2 The settings](#32-the-settings)
  - [3.3 The panels](#33-the-panels)
  - [3.4 Moving the panels and changing their sizes](#34-moving-the-panels-and-changing-their-sizes)
- [4. Setting up the system](#4-setting-up-the-system)
  - [4.1 The example plants](#41-the-example-plants)
  - [4.2 Entering a plant of one's own](#42-entering-a-plant-of-ones-own)
  - [4.3 The controller](#43-the-controller)
  - [4.4 Reference, disturbance, noise, saturation and end time](#44-reference-disturbance-noise-saturation-and-end-time)
  - [4.5 Uncertainty of the plant](#45-uncertainty-of-the-plant)
  - [4.6 Variations of the plant (simulation)](#46-variations-of-the-plant-simulation)
  - [4.7 Design specifications](#47-design-specifications)
  - [4.8 Interval polynomial](#48-interval-polynomial)
  - [4.9 Uncertain parameters](#49-uncertain-parameters)
- [5. Reading the panels](#5-reading-the-panels)
  - [5.1 Block diagram](#51-block-diagram)
  - [5.2 Time responses](#52-time-responses)
  - [5.3 Sensitivity and complementary sensitivity](#53-sensitivity-and-complementary-sensitivity)
  - [5.4 Open loop: Bode diagram and Nyquist plot](#54-open-loop-bode-diagram-and-nyquist-plot)
  - [5.5 Models: state space and transfer functions](#55-models-state-space-and-transfer-functions)
  - [5.6 Performance evaluation](#56-performance-evaluation)
  - [5.7 Norms and singular values](#57-norms-and-singular-values)
- [6. Analysing robustness](#6-analysing-robustness)
  - [6.1 Robust stability](#61-robust-stability)
  - [6.2 Robust performance and the limits](#62-robust-performance-and-the-limits)
  - [6.3 Several inputs and outputs](#63-several-inputs-and-outputs)
  - [6.4 Interval polynomial and Kharitonov's theorem](#64-interval-polynomial-and-kharitonovs-theorem)
  - [6.5 Structured uncertainty and μ](#65-structured-uncertainty-and-μ)
- [7. Designing robust control](#7-designing-robust-control)
  - [7.1 Classical loop shaping](#71-classical-loop-shaping)
  - [7.2 H∞ design](#72-h-design)
  - [7.3 Mixed sensitivity](#73-mixed-sensitivity)
  - [7.4 H∞ loop shaping](#74-h-loop-shaping)
  - [7.5 Two degrees of freedom](#75-two-degrees-of-freedom)
  - [7.6 Verdicts of the design specifications](#76-verdicts-of-the-design-specifications)
  - [7.7 Comparison of designs](#77-comparison-of-designs)
  - [7.8 Model reduction](#78-model-reduction)
  - [7.9 Digital control](#79-digital-control)
  - [7.10 D–K iteration](#710-dk-iteration)
  - [7.11 Linear matrix inequalities (LMI)](#711-linear-matrix-inequalities-lmi)
  - [7.12 Analysis with LMIs](#712-analysis-with-lmis)
  - [7.13 Design with LMIs](#713-design-with-lmis)
  - [7.14 H2 control and the Kalman filter](#714-h2-control-and-the-kalman-filter)
  - [7.15 LQG and loop transfer recovery](#715-lqg-and-loop-transfer-recovery)
  - [7.16 Gain scheduling and LPV](#716-gain-scheduling-and-lpv)
  - [7.17 Controller reduction](#717-controller-reduction)
  - [7.18 Sampled-data control](#718-sampled-data-control)
  - [7.19 Comparison of the robust designs](#719-comparison-of-the-robust-designs)
- [8. Writing the inputs: a summary](#8-writing-the-inputs-a-summary)
- [9. Exercises](#9-exercises)
  - [9.1 Self-check exercises](#91-self-check-exercises)
  - [9.2 Design tasks](#92-design-tasks)
- [10. Saving, sharing and exporting](#10-saving-sharing-and-exporting)
- [11. The textbook](#11-the-textbook)
<!-- END:toc -->

## 1. Introduction

### 1.1 What GammaDelta is

GammaDelta (γΔ: the bound γ of the H∞ norm and the uncertainty Δ) is a simulator of robust control that runs in a browser. A feedback loop of a plant G and a controller K is analysed against a whole set of plants rather than one model:

L = GK,　S = (I + L)⁻¹,　T = L(I + L)⁻¹

You choose a plant (an example, or matrices or transfer functions of your own), describe how uncertain it is (ranges of its parameters and a dead time, covered by a weight W_I), and design a controller: PID, classical loop shaping, H∞ mixed sensitivity, H∞ loop shaping, or a decoupler for several loops. The panels show the sensitivity functions against their weights, robust stability by the small-gain theorem, robust performance and its limits, norms and singular values, Kharitonov's theorem for interval polynomials, the comparison of designs, model reduction and digital control. Design tasks give each student a task of their own, and grade the design against it.

It was made for lectures of robust control and for the textbook *Hands-On Robust Control*. It is the third app of a family, after SigmaOmega (classical control) and LambdaPhi (modern control), and works the same way.

### 1.2 What it runs on

One HTML file, in a recent Chrome, Edge, Firefox or Safari; nothing to install. All computation is done in the browser, and the settings are sent nowhere. The formulas (the state equations and transfer functions of the panels, the formulas of the card Controller) are typeset by MathJax, loaded from the internet; without a connection they are shown as plain text. A link of the Web edition of the textbook opens GammaDelta with the settings of its example or problem.

### 1.3 How names are written

The names the screen shows are written in **bold**. An item of a section of the settings is written “section › item” (for example **Uncertainty of the plant › Make a set of plants**), and an item of a menu “menu › item” (for example **File › Copy link**).

## 2. Quick start

1. Open GammaDelta. The plant is the **Two-inertia system (motor speed)**: a motor and a load joined by an elastic shaft, with a resonance. The controller is **H∞ mixed sensitivity** with the default weights; the panels show the **Block diagram**, the **Time response of the output**, the **Bode diagram of the sensitivity and complementary sensitivity**, the **Bode diagram of the open loop** and the **Performance evaluation**.
2. In **System setup**, choose **Uncertainty of the plant**, tick **Make a set of plants** and press **Fit the weight to the set**. The load inertia now ranges from half to twice its value, and the weight W_I covers the relative errors of the set.
3. In **Analysis and design**, choose **Robust stability**: it shows ‖W_I T‖∞, the verdict of the small-gain theorem and whether each plant of the set gives a stable loop.
4. In **System setup › Controller**, change the bandwidth ω_B of W_S and watch |S|, |T| and the responses change; or choose another kind of controller and compare the designs (7.7).
5. **File › Copy link** gives a link that opens these settings.

<!-- shot: overview -->
![The first screen](img/overview.en.png)

## 3. The screen

### 3.1 The header and the menu bar

The header has the name, the language (日本語, English, 中文（简体）, 한국어, ไทย, Français, Deutsch, Español, Português, Русский; the settings stay as they are, and this manual is written in each of them) and the version, which opens the change log. The menu bar has these menus:

| Menu | What it does |
|---|---|
| **File** | **Open file** (settings saved before), **Save to file** (the settings in a JSON file), **Copy link** (a link with the settings in its address), **Reset to defaults**, and **Export results** (10) |
| **Plots to show** | The panels of plots and models, in five groups: **Control system**, **Plant**, **Controller**, **Sensitivity and complementary sensitivity** and **Open loop** (3.3). The list stays open, and any number can be chosen. In the groups Plant, Controller and Sensitivity and complementary sensitivity the items leave out the words of the heading (**State-space model**, **Transfer function**, **Bode diagram**, …); the heading of the panel, and the tooltip of the item, give its full name |
| **System setup** | The section of the settings shown (3.2): **Plant**, **Uncertainty of the plant**, **Variations of the plant (simulation)**, **Uncertain parameters**, **Controller**, **Reference**, **Disturbance**, **Measurement noise**, **Actuator saturation**, **Design specifications**, **Interval polynomial** |
| **Analysis and design** | The panels of analysis and design, under numbered topics side by side: 1. Robustness analysis: **Norms and singular values**, **Robust stability**, **Robust performance and the limits**, **Interval polynomial and Kharitonov's theorem**; 2. H∞ control: **H∞ design**, **Mixed-sensitivity design**, **H∞ loop shaping**; 3. Structured uncertainty and μ: **Structure of the uncertainty**, **Parameter plane**, **Structured singular value μ**, **D–K iteration**; 4. Linear matrix inequalities: **Linear matrix inequalities (LMI)**, **Analysis with LMIs**, **Design with LMIs**; 5. H2 control, LQG and LPV: **H2 control and the Kalman filter**, **LQG and loop transfer recovery**, **Gain scheduling and LPV**; 6. Model reduction and digital control: **Model reduction**, **Digital control**, **Controller reduction**, **Sampled-data control**; 7. Evaluation and comparison: **Verdicts of the design specifications**, **Performance evaluation**, **Comparison of designs**, **Comparison of the robust designs** |
| **Exercises** | The self-check exercises and the design tasks, grouped by topic in the order of the chapters of the textbook (9) |
| **View settings** | The panels in **1 column**, **2 columns** or **Side by side**; **Reset the layout** (3.4); **Reopen the separate windows** (when some were open) |
| **Help** | This manual (**⧉** opens it in a separate window) |

On a phone, the page shows either the settings or the panels, chosen by the two buttons of a bar at the bottom of the screen.

### 3.2 The settings

The settings panel on the left shows one section at a time, chosen in **System setup**; a click on a part of the block diagram shows the section of its setting. **≪** above it folds it into a narrow button (**≫** shows it again), **⇔** widens it to half the window, and its right edge can be dragged. **⧉** at the top right of a section opens it in a separate window.

Every change computes again at once and redraws every panel. A number is used a moment after the last key; a value outside its range is marked when the field is left, and not used. A matrix or an expression that cannot be read is marked with its message, and the last one without an error is kept.

### 3.3 The panels

The panels on the right are chosen in **Plots to show** and **Analysis and design**:

| Group | Panels |
|---|---|
| **Control system** | **Block diagram** (5.1), **Time response of the output**, **Time response of the input** (5.2) |
| **Plant** | **State-space model of the plant**, **Transfer function of the plant** (5.5), **Set of plants and weight** (4.5), **State-space model of the generalized plant** (5.5) |
| **Controller** | **State-space model of the controller**, **Transfer function of the controller** (5.5) |
| **Sensitivity and complementary sensitivity** | **Bode diagram of the sensitivity and complementary sensitivity** (5.3), **Transfer functions of S and T**, **Transfer functions of the weights** (5.5) |
| **Open loop** | **Bode diagram of the open loop**, **Nyquist plot** (5.4) |
| Analysis and design | the panels of chapters 5 to 7 |

A panel the settings do not use (for example **H∞ loop shaping** with a PID controller) says so. The panels **Self-check exercise** and **Design task** come from the menu **Exercises**.

### 3.4 Moving the panels and changing their sizes

Each panel has buttons at its top: **⠿** (top left) moves it (drag it to another row, beside another panel, or between two rows; or use the arrow keys), **⧉** opens it in a separate window, **⇤** places it under the settings panel (**⇥** brings it back), and **×** hides it (show it again from its menu). The bottom edge of a panel sets its height, and the border between two panels side by side shares their widths; a double-click goes back to the first size. The layout is kept in the browser; **View settings › Reset the layout** brings back the first one.

## 4. Setting up the system

### 4.1 The example plants

**Plant › Model** chooses one of these. Under the choice, a sketch shows the plant with the symbols of its parameters, its input $u$ (red) and its output $y$ (blue); its parameters follow, with their units for a physical model. For a physical model (the two-inertia systems, the mass-spring-damper, the distillation column and the four-tank system) the card then lists its **States** (symbol, meaning, unit, in the order of its state-space model) and its **Initial state** $x(0)$, one input for each state: the time responses add the free response of the loop from $x(0)$ (the controller starting at 0) to the responses to the signals; the measures of the design specifications stay those of the step from rest. For the other plants (the first-order lag, the lag with an unstable zero, the unstable first-order system and the entered plants) the card has an **Initial state** for each state of the state-space model of the plant: the states of the matrices entered, or of the realization of the transfer function that the panel **State-space model of the plant** shows.

| Plant | What it shows |
|---|---|
| **Two-inertia system (motor speed)** | A motor and a load joined by an elastic shaft (inertias, stiffness and damping of the shaft, friction); the speed of the motor is measured. The resonance of the shaft is the running example of the textbook |
| **Two-inertia system (load speed)** | The same system with the speed of the load measured: harder to control, since the shaft lies between the input and the output |
| **First-order lag** | K/(Ts + 1): the simplest plant, with a dead time from **Uncertainty of the plant** |
| **Mass-spring-damper** | A lightly damped resonance (mass, damping, stiffness) |
| **Lag with an unstable zero** | A zero in the right half-plane, which limits the bandwidth (6.2) |
| **Unstable first-order system** | An unstable pole with an actuator lag, which asks for a bandwidth above it (6.2) |
| **Distillation column (2 × 2)** | A plant whose gain differs greatly with the direction of the input (6.3) |
| **Four-tank system (2 × 2)** | The linearized four-tank system (areas, pump constants, the shares of the valves) |

### 4.2 Entering a plant of one's own

**Plant › Model** also has **State-space model (entered)** and **Transfer function (entered)**:

- **State-space model (entered)**: the matrices A, B, C, D written as in MATLAB, the rows separated by ; or a new line: `[0 1; -10 -2]`. `D = 0` is the zero matrix.
- **Transfer function (entered)**: each entry an expression in s, such as `10/(s^2 + 2 s + 10)` or `1/(s + 1)(0.5 s + 1)` (a product may be written without *, and binds closer than /). Several entries make a matrix, the entries separated by commas and the rows by ;: `[12.8/(16.7 s + 1), -18.9/(21 s + 1); 6.6/(10.9 s + 1), -19.4/(14.4 s + 1)]`. Each entry is brought to its lowest terms.

The plant has as many inputs as outputs (at most 4) and at most 20 states, and each entry is proper. A text is read when the field is left. An entered plant has no parameters: its set of plants is made of its dead time only, and no parameter can be varied.

### 4.3 The controller

**Controller › Kind** chooses the controller K (u = K e, e = r − y):

| Kind | Settings |
|---|---|
| **PID controller** | **Proportional gain** K_P, **Integral gain** K_I, **Derivative gain** K_D and the **Derivative filter** τ. With several loops, one PID on each loop, its sign taken from G(0) |
| **H∞ mixed sensitivity** | The weights W_S (**Bandwidth of S** ω_B, **Slope factor of W_S** M, **Bound of \|S\| at low frequencies** A), W_T (**Bandwidth of T** ω_T, the bounds M_T and A_T of \|T\|) and W_u (**Weight on u**), and **γ / γ_opt**: the controller is made for γ a little above the smallest γ_opt (7.2, 7.3) |
| **Decoupler G(0)⁻¹ with PID** | For several loops: G(0)⁻¹ followed by the same PID on each loop (6.3) |
| **Loop shaping (gain, PI, lead, notch, filter)** | K(s) = k · (s + ω_I)/s · lead or lag · notch · low-pass filter; a frequency of 0 leaves its element out (7.1) |
| **H∞ loop shaping (Glover–McFarlane)** | The compensator of loop shaping is the shaping weight W₁, and the controller K∞ that robustly stabilizes G W₁ is put after it, K = W₁ K∞; **γ / γ_min**. With several loops, **Several loops: W₁ includes G(0)⁻¹** aligns the loops at low frequencies (7.4) |

Each transfer function of the card, K(s) (or the shaping weight W₁(s), or the PID C(s) of each loop with the decoupler), W_S(s), W_T(s), W_u and F(s), is in its own frame, its formula given just before its parameters, and the tabs under **Kind** (K(s), W₁(s) or C(s), γ, W_S(s), W_T(s), W_u, F(s)) choose the frame shown (the arrow keys move between them); a new kind of controller shows its first tab, the controller itself. The frame **H∞ design** (tab γ) holds γ / γ_opt or γ / γ_min. Except for the H∞ design, the weights are used only to evaluate the performance (the panels of S and T, robust performance). The **Prefilter of the reference** F(s) = 1/(s/ω_F + 1)ⁿ (its **Bandwidth of the prefilter** and **Order of the prefilter**; ω_F = 0: none) gives every controller a second degree of freedom (7.5).

### 4.4 Reference, disturbance, noise, saturation and end time

- **Reference**: the reference r₁ of the time responses, a **Step signal**, a **Ramp signal** or a **Sine wave**, with its **Amplitude** (and the **Angular frequency ω (rad/s)** of a sine), or **None (zero-input response)**: r = 0, so that the time responses show the response from the **Initial state** of the plant (4.1) alone, with the disturbance and the noise if any. r in the block diagram opens this section.
- **Disturbance**: none, a step or a sine, added **At the input of the plant (u + d)** or **At the output of the plant (y + d)**, on one channel of a multivariable plant, from the **Start time t₀ (s)**. The block diagram draws it when its amplitude is not 0.
- **Measurement noise**: its **Standard deviation σ (0: none)**, added to every measured output (e = r − (y + n)); normal pseudo-random numbers, the same each time.
- **Actuator saturation**: **Limit each input to |u| ≤ u_max** with the **Largest input u_max**. Every input the controller computes is limited before it enters the plant, and the time responses are simulated step by step. There is no anti-windup: an integrator goes on integrating while the input is limited. The block diagram draws its block, and the panel Time response of the input the limits ±u_max.

The **End time (s)** of the time responses is set at the top of the panel **Time response of the output** (and of **Time response of the input**; one value for both). The design specifications and the comparison of designs are measured on the step response without saturation, whatever these signals are.

### 4.5 Uncertainty of the plant

**Uncertainty of the plant › Make a set of plants** makes a set of plants around the nominal one: up to two parameters varied over ranges given as factors of their nominal values (for example 0.5 to 2), with the **Points of each range**, and a **Largest dead time (s)**. **Error** chooses the relative (multiplicative) or additive error. The weight

W_I(s) = (τ s + r₀)/((τ/r∞) s + 1)

should cover the relative errors |G_k − G|/|G| of every plant of the set at every frequency; its r₀, r∞ and τ can be typed, or **Fit the weight to the set** finds them (r₀ from the error at low frequencies, r∞ from its largest value, and the smallest τ that covers). The set then stands for G(I + W_I Δ) with ‖Δ‖∞ ≤ 1.

The panel **Set of plants and weight** draws the gains of the plants of the set over the nominal |G|, and their relative errors under |W_I|, with the number of plants, whether the weight covers the set, the largest ratio of the error to the weight, and W_I(s).

<!-- shot: set -->
![The set of plants (load inertia 0.5 to 2 times) and the fitted weight](img/set.en.png)

### 4.6 Variations of the plant (simulation)

This section changes the plant of the simulation while the controller stays the one of the nominal plant:

- **Gain errors of the plant**: G(I + E) (at the input) or (I + E)G (at the output) with E = diag(e₁, e₂, …), the **Relative errors** written as a list. Their responses are drawn dashed, and the panel Performance evaluation says whether that loop is stable. For a multivariable plant, small errors at the input can upset an inverse-based controller (6.3).
- **Vary a parameter of the plant**: a **Parameter** multiplied by each of the **Factors**; the responses and |S| of those plants are drawn over the nominal ones, with the stability of each loop.

### 4.7 Design specifications

**Design specifications** sets the limits of the step response from r₁ to y₁ (0: not required): **Overshoot ≤ (%)**, **Settling time ≤ (s)** and **Largest |u| ≤**, and with **For every plant of the set too** for the worst plant of the set as well. The verdicts of nominal performance, robust stability and robust performance can be required too. The panel **Verdicts of the design specifications** shows whether the controller meets them (7.6). The overshoot is measured from the final value.

### 4.8 Interval polynomial

**Interval polynomial** gives p(s) = a₀ + a₁s + … + aₙsⁿ with each aᵢ between its **Lower bounds** and **Upper bounds** (from a₀ upwards, separated by commas or spaces), and the **Largest ω of the value sets**. The panel **Interval polynomial and Kharitonov's theorem** tests it (6.4).

### 4.9 Uncertain parameters

**Uncertain parameters** gives the range of each parameter of the plant as a percentage of its value: p = p₀(1 + (pct/100)δ) with −1 ≤ δ ≤ 1 (0 %: certain). It is for the two-inertia systems, the mass-spring-damper and the first-order lag, whose models are written so that each parameter appears once (one real scalar block of Δ each). The panels **Structure of the uncertainty**, **Parameter plane** and **Structured singular value μ** use it (6.5).

With **Dynamics left out of the model at the input: W_I Δ_I (W_I of the card Uncertainty of the plant)**, the dynamics left out of the model at the input of the plant, G(I + W_I Δ_I) with ‖Δ_I‖∞ ≤ 1 and the weight W_I of 4.5, are added as a full complex block after the real parameters; the margin k_m and the plane are then those of the real parameters with Δ_I = 0.

## 5. Reading the panels

### 5.1 Block diagram

The block diagram shows the system the settings describe, drawn from the parts they use: the prefilter, the controller with its structure (the terms of PID, the elements of loop shaping, K∞ and W₁, the weights W_S, W_u, W_T of mixed sensitivity with z₁, z₂, z₃) and the values of its parameters, the digital controller with its sampler and hold, the plant, the gain errors, the uncertainty W_I Δ of the set, the disturbance, the noise and the saturation. A click on a part opens its setting.

**Show** chooses **Control system** or **Generalized plant**. The generalized plant P (inputs w, u; outputs z, y) is drawn with the controller under it: the plant of mixed sensitivity (with the uncertainty Δ of the set of plants, w_Δ and z_Δ), or for H∞ loop shaping the plant of its coprime-factor problem. **File › Export results** saves the diagram as PNG or SVG.

<!-- shot: genplant -->
![The generalized plant of mixed sensitivity with the uncertainty of the set](img/genplant.en.png)

### 5.2 Time responses

**Time response of the output** draws the outputs y with the reference r; **Time response of the input** draws the inputs u (with the limit of |u| of the design specifications, and ±u_max with saturation). The plants with a varied parameter or with gain errors are drawn over the nominal response. Their responses are to the reference, the disturbance and the noise of 4.4; with the defaults, the step response.

### 5.3 Sensitivity and complementary sensitivity

**Bode diagram of the sensitivity and complementary sensitivity** draws |S| and |T| (their singular values for several loops) under the bounds 1/|W_S| and 1/|W_T|: where a curve stays under its bound, the weighted function is below 1. |S| small at low frequencies means good tracking and rejection of disturbances; |T| small at high frequencies means robustness to the errors of the model and to noise; S + T = I keeps them from both being small at one frequency.

### 5.4 Open loop: Bode diagram and Nyquist plot

**Bode diagram of the open loop** draws the gains of G, K and L = GK and the phase of L, with the gain crossover; with **Loop shaping** it adds the bounds |W_S| + 1 (|L| above it at low frequencies) and 1/(|W_T| + 1) (|L| under it at high frequencies). **Nyquist plot** draws L(jω) with the point −1 and the circle of the vector margin; with a set of plants, the discs |W_I L| around L(jω), red where a disc contains −1. The phase, the margins and the Nyquist plot are for a single loop (one input and one output).

### 5.5 Models: state space and transfer functions

- **State-space model of the plant**: the matrix [A B; C D] of G, its rows and columns labelled by x, u and y.
- **Transfer function of the plant**, **Transfer function of the controller**: each entry as a ratio of polynomials in its lowest terms (the poles and zeros that cancel removed, the denominator monic), with its poles and zeros. G_ij is from the input u_j to the output y_i; K_ij from the error e_j to the input u_i.
- **State-space model of the controller**: [A_K B_K; C_K D_K] of K.
- **State-space model of the generalized plant**: [A B₁ B₂; C₁ D₁₁ D₁₂; C₂ D₂₁ D₂₂] of the generalized plant of the block diagram, its rows and columns labelled by the states of G and of the weights (x_S (W_S), …), the inputs w, u and the outputs z, y, with the sizes of the blocks.
- **Transfer functions of S and T**: each entry of S = (I + GK)⁻¹ and T = GK(I + GK)⁻¹ (S_ij and T_ij from r_j to e_i and y_i).
- **Transfer functions of the weights**: W_S, W_T and W_u, W_I when the set of plants is on, and the shaping weight W₁ of H∞ loop shaping, with what each is used for.

### 5.6 Performance evaluation

**Performance evaluation** lists the results of the settings: whether the closed loop is stable, γ_opt and the γ of the controller (H∞ controllers), the H∞ norms ‖S‖∞, ‖T‖∞, ‖W_S S‖∞, ‖W_T T‖∞, ‖W_u KS‖∞ and ‖[W_S S; W_u KS; W_T T]‖∞, the gain, phase and vector (1/‖S‖∞) margins, the order of the controller, the peak of |u| in the step response, the largest real part of the closed-loop poles and the poles themselves, and the stability of the loops with gain errors or a varied parameter.

### 5.7 Norms and singular values

**Norms and singular values** draws the singular values over frequency of the **System** chosen: G, L, S, T, KS, or for several loops S_I and T_I at the input. It gives the H∞ norm with its frequency and the H2 norm, the singular value decomposition at **SVD at ω₀ (rad/s)** with the principal input and output directions and the condition number σ₁/σ₂, the relative gain array Λ(ω₀), and for two inputs the gain in the **Input direction θ (deg)**.

## 6. Analysing robustness

### 6.1 Robust stability

**Robust stability** checks the loop against the weight W_I of the set (4.5): it draws |T| under 1/|W_I| and |W_I T|, and gives ‖W_I T‖∞ with its frequency, the verdict of the small-gain theorem (robustly stable when ‖W_I T‖∞ < 1), the stability margin 1/‖W_I T‖∞, and the plants of the set checked one by one (a dead time by its Padé approximation of order 2).

The small-gain test is sufficient, not necessary: in the screenshot the first-order weight that covers the resonance of the set is large, so the test says no, while every plant of the set gives a stable loop. A weight of a higher order, or a set described more closely, would be less conservative.

<!-- shot: robust -->
![Robust stability of H∞ loop shaping over the set](img/robust.en.png)

### 6.2 Robust performance and the limits

**Robust performance and the limits** draws |W_S S|, |W T| and their sum, W being W_I of the set or else W_T, with the three verdicts: nominal performance (‖W_S S‖∞ < 1), robust stability (‖W T‖∞ < 1) and robust performance (‖|W_S S| + |W T|‖∞ < 1, for one input and output). It draws ln|S| on a linear axis of frequency with Bode's sensitivity integral (computed, and by its formula from the unstable poles), and gives the unstable zeros and poles of G with the lower bounds |W_S(z)| and |W(p)| they set: a slow unstable zero limits the bandwidth from above, a fast unstable pole from below. Try **Lag with an unstable zero** and **Unstable first-order system**.

### 6.3 Several inputs and outputs

With a 2 × 2 plant, **Norms and singular values** shows how much the gain depends on the direction of the input (the condition number and the relative gain array). The **Decoupler G(0)⁻¹ with PID** inverts the plant at low frequencies; **Variations of the plant (simulation) › Gain errors of the plant** then shows how small errors at the input can spoil it, and **Comparison of designs** compares it with mixed sensitivity and H∞ loop shaping over every combination of the signs of the errors, with the interaction (the largest |y₂| after a step of r₁).

### 6.4 Interval polynomial and Kharitonov's theorem

**Interval polynomial and Kharitonov's theorem** tests the interval polynomial of 4.8: the four Kharitonov polynomials, their stability and roots, and the verdict (every polynomial of the family is stable when the four are); and the value sets p(jω) — rectangles — at 31 frequencies up to the largest ω, with whether one on a fine grid contains the origin (the zero exclusion condition).

### 6.5 Structured uncertainty and μ

The uncertain parameters of 4.9, pulled out of the plant and closed by the controller, give the loop M–Δ with Δ = diag(δ₁, δ₂, …).

**Structure of the uncertainty** shows the blocks of Δ with their ranges, the size of M(s), and the largest error of F_u(P, Δ) against the model at the vertices of the box (the check of the LFT).

**Parameter plane** shows the stability of the loop on a grid of two parameters (chosen above the plot; the others nominal), with the box of the ranges, the largest box in which every loop is stable (the margin k_m of the real parameters) and the box that the small-gain theorem with one full block guarantees (1/‖M‖∞).

**Structured singular value μ** draws the upper and lower bounds of μ(M(jω)) with σ̄(M), and gives the peak of μ, the verdict of robust stability (μ < 1), the margin k_m = 1/μ with the worst combination of the parameters and the frequency of its pole on the imaginary axis, and the verdict of the small-gain theorem; below, the step responses of the plants at the vertices of the box, the one in the worst direction in bold. μ takes a few seconds: it is computed only while the panel is shown. The frequencies are those of a grid, with more added around the peaks of μ (μ of real parameters peaks sharply between the points of a grid); the frequencies added are the small dots on the curves. The table also gives the largest overshoot and the longest settling time over the box, searched inside it too (from the vertices and the worst direction, by a pattern search), and says whether each is at a vertex or inside; the response of the largest overshoot is dashed.

With **Robust performance (W_S S and W_u KS of the card Controller)** ticked, the panel also computes μ of robust performance by the main loop theorem: a full block of performance from [W_S e; W_u u] (the weights of the card Controller) to the reference is added to Δ, and μ < 1 means that every plant of the box meets the performance.

The computations that take a second or more (μ here; in chapter 7 the LMIs, the margins of LQG, LPV, D–K iteration, the reduction, the sampled-data designs and the comparison of the designs) run in the background, in Web Workers: the page answers while they run, and their panel shows the button **Stop**. A computation stopped is taken up again by **Compute again**, or by **Continue** for one made step by step.

## 7. Designing robust control

### 7.1 Classical loop shaping

With **Loop shaping (gain, PI, lead, notch, filter)**, the compensator is built from a gain, an integral action (corner ω_I), a lead or lag (centre ω_m and ratio α), a notch (frequency ω_n and the damping of its zeros and poles) and a low-pass filter (corner ω_f). The Bode diagram of the open loop shows |L| between the bounds |W_S| + 1 and 1/(|W_T| + 1); a notch at the resonance of the two-inertia system takes the peak away.

### 7.2 H∞ design

**H∞ design** shows how the H∞ controller of the generalized plant is found: the levels of the bisection on γ with the reason each one fails (a Riccati equation without a stabilizing solution, or ρ(X∞Y∞) ≥ γ²), the solutions X∞ and Y∞ with ρ(X∞Y∞) and γ² at the chosen γ, and the order and poles of the controller. **γ / γ_opt** below 1 shows why no controller exists at that level.

### 7.3 Mixed sensitivity

**Mixed-sensitivity design** shows the weighted functions |W_S S|, |W_u KS| and |W_T T| against γ, and |S|, |T| and |KS| against γ/|W|, with the peak of each term and the largest one (the term that sets γ), the bandwidths of S and T, ‖S‖∞, ‖T‖∞, the largest |u|, the slope of |K| at high frequencies, the orders of G and the weights, and with the set of plants ‖W_I T‖∞ and the stable loops of the set. Raise ω_B for a faster loop, lower ω_T for robustness at high frequencies, raise w_u for a smaller input.

<!-- shot: mix -->
![Mixed-sensitivity design](img/mix.en.png)

### 7.4 H∞ loop shaping

With **H∞ loop shaping (Glover–McFarlane)**, the loop is first shaped by W₁ (the compensator of loop shaping), and K∞ then robustly stabilizes G W₁ against coprime-factor uncertainty. The panel **H∞ loop shaping** draws the shaped loop |G W₁| and the achieved loop |G K|, with γ_min, the largest stability margin ε_max = 1/γ_min, the γ and ε of the controller, its order and poles, and the gain and phase margins. ε_max above about 0.25 means that the shape can be kept robustly; a small ε_max asks for a new shape.

<!-- shot: hls -->
![H∞ loop shaping of the two-inertia system](img/hls.en.png)

### 7.5 Two degrees of freedom

The **Prefilter of the reference** F(s) = 1/(s/ω_F + 1)ⁿ (4.3) shapes the response to the reference without changing the loop: robustness is set by K, the tracking by F. It is drawn in the block diagram, and used by every controller.

### 7.6 Verdicts of the design specifications

**Verdicts of the design specifications** measures the step response of the nominal plant and, with **For every plant of the set too**, the worst plant of the set: overshoot, settling time and largest |u| against their limits (4.7), and the verdicts of nominal performance, robust stability and robust performance when they are required.

### 7.7 Comparison of designs

**Comparison of designs** keeps up to four designs (**Keep this design**: the controller and the prefilter of the settings now) and runs them on the plant and the set of the settings: the step responses of y and u (the nominal plant thick, the plants of the set thin), and a table of the nominal and worst overshoot, settling time and largest |u|, the stable loops of the set, ‖S‖∞ and ε. **Limit of |u| (0: none)** simulates the designs with the input limited. **Clear the kept designs** forgets them.

<!-- shot: compare -->
![PI, mixed sensitivity and H∞ loop shaping on the same set](img/compare.en.png)

### 7.8 Model reduction

**Model reduction** lowers the order of the controller (K, or K∞ of H∞ loop shaping) by balanced truncation: **Order of the controller (0: full)**. It draws the Hankel singular values (blue: kept, red: removed) and gives the bound 2 Σ σᵢ of the removed ones, the actual error ‖K − K_r‖∞ and the error that keeps the loop stable for sure. The reduced controller is used by every panel.

### 7.9 Digital control

**Digital control** samples the controller (the reduced one when an order is set) with the **Sampling period Ts (0: none)** and the **Discretization** (**Tustin** or **Zero-order hold**). It draws the step response at the samples against the continuous one, and gives the spectral radius of the sampled loop, its gain, phase and vector margins, the plants of the set with a stable sampled loop, and the update equations of the discrete controller, x[k+1] = A x[k] + B e[k] and u[k] = C x[k] + D e[k], with the numbers of A, B, C, D.

### 7.10 D–K iteration

**D–K iteration** designs a controller for robust performance with the uncertain parameters of 4.9 and the weights W_S and W_u of the card Controller (μ synthesis). Each iteration designs the H∞ controller of the plant scaled by D(s) (the K step; the first with D = I), computes μ of its loop, and fits the scalings d_i(ω) of the upper bound of μ by stable minimum-phase D_i(s) of the **Order of the fits of D** (the D step). The real parameters are taken as complex in the D step, so the design is conservative for them.

**Next iteration** runs one iteration, **Run D–K iteration** the rest up to the **Most iterations**; each iteration takes some seconds, and the iteration also stops when the peak of μ falls by less than 1 % or a controller does not stabilize the loop. The panel shows the upper bound of μ of each iteration, the scalings of the last D step with their fits, the record of the iterations (γ reached, the peak of μ with the real parameters real and all complex, the order of the controller, the method), and the step responses of the best controller at the vertices of the box with the nominal response of the controller of the settings.

### 7.11 Linear matrix inequalities (LMI)

**Linear matrix inequalities (LMI)** draws the feasible set of an LMI F(x) ⪰ 0 in two variables x = (x₁, x₂) and solves the semidefinite program minimize cᵀx over it by a primal–dual interior-point method. The **LMI** is one of three: **Schur complement [[x₁, 1], [1, x₂]] ⪰ 0**; **Lyapunov inequality of A (X₂₂ = 1)**, that is X ⪰ 0 and −(AᵀX + XA) ⪰ 0 with X = [[x₁, x₂], [x₂, 1]] for a 2 × 2 matrix **A**, which has interior points exactly when A is stable; and **F₀ + x₁F₁ + x₂F₂ ⪰ 0 (entered)**, with symmetric matrices **F₀**, **F₁**, **F₂** of the same size. The **Cost c** and the ranges of x₁ and x₂ are set below them.

The plane shows the points of a grid where every block is positive definite, the iterates of the interior-point method from x = 0 (the start need not be feasible), the solution and the line cᵀx = the optimal cost; below, the gap and the largest residual of each iterate in log₁₀. The table gives the status, the solution, the primal cost cᵀx and the dual cost −Σ tr(F₀Z), the duality gap, the number of iterations, the smallest eigenvalue of each block at the solution (zero for a block on the boundary), and for the Lyapunov inequality the eigenvalues of A.

### 7.12 Analysis with LMIs

**Analysis with LMIs** solves LMIs about the closed loop of the settings. For the **System of the norms** chosen (**complementary sensitivity T**, **sensitivity S** or **KS (from r to u)**) it gives the H∞ norm by the bounded real lemma and the H2 norm by its LMI, each beside the value by the Hamiltonian bisection or the Gramian. For the uncertain parameters of the card **Uncertain parameters**, it checks the closed loop at the vertices of their box: quadratic stability (one Lyapunov matrix X for every vertex) at the box of the settings and the largest scaling k_Q of the box with it, beside the exact stability margin k_m of the real parameters. The button **Parameter-dependent X** does the same with a Lyapunov matrix for each vertex (a parameter-dependent X, with common slack matrices), one LMI at a time: it gives the verdict at the box and the largest scaling k_P. A chart compares k_Q, k_P and k_m with the box of the settings (scaling 1).

The closed-loop matrix is multi-affine in the parameters (in the reciprocals of the inertias, masses and time constants), so an LMI that holds at the vertices holds over the whole box. The very fast modes that H∞ controllers can have (faster than 1000 times the plant's fastest pole) are replaced by their static gains for the LMIs, as the table says; a value the solver did not reach to its tolerance is marked as the best iterate.

### 7.13 Design with LMIs

**Design with LMIs** designs a state feedback u = Kx by LMIs, for the plant of the settings with the input disturbance w entering with u and the output z = [y; ρu]. The **Objective** is the H2 norm or the H∞ norm from w to z, with the **Weight of u ρ**; the **Decay rate α** asks the closed-loop poles to have real parts below −α, and the **Damping ζ** asks their damping to be at least ζ (0 turns either off). With **Every vertex of the box**, the same K must meet the LMIs at every vertex of the box of the card **Uncertain parameters** (a quadratically stabilizing K). The LMIs are written in X ≻ 0 and Y = KX, so that K = YX⁻¹; the least bound is found first, and K is then taken well inside the LMIs at 1.05 times it.

The plot shows the closed-loop poles (nominal, and at the vertices of the box) with the boundary of the region, and below the response of y to a unit step of w. The table gives K, the bound of the LMIs (γ or √tr W), the norm with K at the nominal plant and the largest at the vertices, the largest real part and the least damping of the poles, the fastest pole, and whether the poles lie in the region. With the region and the objective in one X the bound is above the norm actually reached: the price of a common Lyapunov matrix. With the H∞ objective and a small ρ the bound is close to ρ: a constant disturbance must be cancelled by u. Below, for comparison, the table gives γ_opt of the H∞ output feedback of the mixed-sensitivity weights of the card Controller by the Riccati equations and by LMIs, and ‖F_l(P, K)‖∞ and the order of the LMI controller made for 1.1 γ_opt.

### 7.14 H2 control and the Kalman filter

**H2 control and the Kalman filter** adds white process noise w, entering with u, and white measurement noise v, added to y, to the plant of the settings, with the intensities **Process noise W** and **Measurement noise V**. The Kalman filter x̂' = Ax̂ + Bu + L(y + v − Cx̂) has the gain L = PCᵀ/V, where P, the covariance of the estimation error in the steady state, solves the filter Riccati equation AP + PAᵀ − PCᵀCP/V + W BBᵀ = 0. The LQR u = −Kx minimizes E[yᵀy + ρ²uᵀu] with the **Weight of u ρ**, and the H2 (LQG) controller is u = −Kx̂.

With **Loop** set to **Estimation (u a unit step)**, the first plot shows the true y, the measured y + v and the estimate Cx̂ for a unit step of u; with **LQG (H2) control**, it shows y with the H2 controller and y without control under the same w. The second plot shows the **State shown** and its estimate, with the band x̂ ± 2σ of P. The noises are held over each of 2000 steps (variances W/h and V/h); the **Seed of the noises** changes them. The table gives L, the standard deviations √P_ii and the RMS of the errors in the second half of the simulation, the poles of the filter, K and the poles of the regulator, the H2 norm of the LQG loop from the normalized noises to [y; ρu] with its square split as tr(CᵀC P) + tr(X L V Lᵀ), and whether the closed-loop poles are those of the regulator and of the filter (the separation). The H2 controller needs D = 0.

### 7.15 LQG and loop transfer recovery

**LQG and loop transfer recovery** compares, for a plant with one input and one output, the loop of the LQR, K(sI − A)⁻¹B, with the loops K(s)G(s) of LQG controllers, broken at the input of the plant. The LQR is that of **Weight of u ρ**, as in 7.14; the filter of each LQG controller is designed with the measurement noise **Measurement noise V** and the process noise W + q², entering with u, for each value of **Recovery q (list)** (one to five numbers): q = 0 is the LQG controller of **Process noise W**, and a large q recovers the loop of the LQR when the plant is minimum phase (loop transfer recovery, Doyle and Stein), at the price of a fast filter.

The Nyquist plot shows the loops near −1 with the circle |1 + L| = 1, which the loop of the LQR never enters (its gain margins [1/2, ∞) and phase margin of at least 60°); below are their gains. The table gives, for the LQR, each LQG controller and the controller of the settings, the interval of the gains that keep the loop stable, the phase margin, the least |1 + L| and the margin k_m of the uncertain parameters (6.5), computed after the page is drawn.

### 7.16 Gain scheduling and LPV

**Gain scheduling and LPV** lets one parameter of an example system, the **Parameter θ** (by default the load inertia of the two-inertia system), vary over **Range ± (%)** around its value in the settings. The plants at the two ends are the vertices of a polytope that holds every plant in between when the system matrix is affine in θ or in 1/θ (the table gives the distance); the input and output matrices must not change with θ. The performance is the H∞ norm from the disturbance w (entering as set in **Disturbance w enters**: with u, or as the derivative of one state) to z = [y; ρu], with the **Weight of u ρ**. Two state feedbacks are designed by LMIs: the fixed robust gain, with one Lyapunov matrix for both ends, which holds however fast θ varies; and the LPV gain K(θ) of a Lyapunov matrix that depends on θ, for the largest rate of a sinusoidal variation of θ with the **Period of the variation T (s)** (Wu; Apkarian and Adams).

The first plot shows the H∞ norms of the two closed loops with θ frozen over the range, with the bounds of the LMIs and the bound with θ frozen (rate 0). The second shows their responses to a unit step of w while θ varies as in the third plot (two periods). The table gives the rate, the three bounds, the largest norms with θ frozen, the gains, the peaks of the responses and the distance of the plants from the polytope.

### 7.17 Controller reduction

**Controller reduction** reduces a controller of a single loop to each order below its own by the **Method** chosen: **Balanced truncation** (the bound 2 Σ σᵢ of ‖K − K_r‖∞); **Hankel norm approximation** (the optimal Hankel norm approximation of Glover: ‖K − K_r‖_H = σᵣ₊₁, and ‖K − K_r‖∞ is at most Σ σᵢ, half the bound of balanced truncation); **Coprime factors** (balanced truncation of the normalized coprime factors of K, which may be unstable; the loop stays stable while the error of the factors is below the stability margin b(G, K)); and **Weighted by the closed loop** (the frequency-weighted balanced truncation of Enns with the input weight S and the output weight S G, as T − T_r ≈ S G (K − K_r) S; neither stability nor a bound is assured). The other three methods keep the unstable part of K (an integrator) as it is. **Controller** chooses the controller: **Of the settings**, or **Best of D–K iteration**, the best controller of the run of **D–K iteration** (run it in its panel first). **Order r** sets the order shown in the plots.

The first plot shows the gains of K, of K_r and of their difference; the second the step responses of the loops with K and with K_r; the third, with uncertain parameters, the peak of μ of robust performance (as in **D–K iteration**) against the order, with that of K, computed one order at a time after the page is drawn (without uncertain parameters, ‖T − T_r‖∞). The table gives for each order the value truncated, the bound, ‖K − K_r‖∞ (for the coprime factors the error of the factors, green below b(G, K)), ‖S G (K − K_r)‖∞ (green below 1: the loop stays stable for sure by the small-gain theorem), ‖T − T_r‖∞ and the peak of μ; below it come the order of K, the states of its unstable part, μ of K and the Hankel norm of the error of the order shown.

### 7.18 Sampled-data control

**Sampled-data control** puts a digital controller on the plant of the settings (a single loop): its input is held over each **Sampling period h (s)** and its output is sampled at its start. The problem is the mixed sensitivity of the weights of the card Controller, with the reference coming through the low-pass (ω_r/(s + ω_r))² of **Bandwidth of the reference ω_r**, so that the exogenous input reaches the sampler only through strictly proper systems (a signal that reaches it directly is aliased). Three controllers are compared: **Continuous design, Tustin** (the controller of the settings discretized by Tustin), **Discrete design at the samples** (the discrete H∞ design that sees the signals at the samples only) and **Sampled-data design (N = 4)** (the H∞ design of the plant lifted with **Fast samples N** instants in each period, which sees the signals between the samples). The designs, by LMIs through the bilinear map, take some seconds each and are computed after **Run the designs** is pressed (then for every change of the settings).

The first plot shows the step responses of the loops between the samples (the samples as dots) with the continuous loop of the controller of the settings. With **Sweep the period** the second plot shows the sampled-data norms of the three controllers for periods from h/2 to 3h, computed one at a time. The table gives for each controller the norm at the samples, the sampled-data norm (lifting with 32 instants), the spectral radius of the loop at the samples, and the peaks of y between the samples and at them; the last row gives the norm of the continuous loop.

### 7.19 Comparison of the robust designs

**Comparison of the robust designs** makes the designs of the two textbooks for the loop of the uncertain parameters of the settings (a single loop of an example system) and measures them the same way, after **Run the designs** is pressed, one at a time: **H∞ mixed sensitivity** and **H∞ loop shaping** (with the weights and the shaping of the settings), **LQG** (W, V and ρ of **H2 control and the Kalman filter**; no integral action), **μ synthesis (D–K)** (two iterations, fits of order 1, as **D–K iteration**; some tens of seconds) and the μ controller reduced to order 4 by the weights of the closed loop.

The first plot shows the nominal step responses, the second the upper bounds of μ of robust performance (log₁₀). The table gives for each design the order, the peak of μ (green below 1), the margin k_m of the uncertain parameters (the box can grow k_m times; green above 1), the overshoot and the settling time of the nominal response and the worst over the box (searched inside it too, not only at its vertices), the largest period up to which the loop of the controller discretized by Tustin is stable at the samples, and the time of the design.

## 8. Writing the inputs: a summary

| Field | How it is written | Example |
|---|---|---|
| Matrices A, B, C, D | elements separated by spaces or commas, rows by ; or a new line | `[0 1; -10 -2]` |
| Transfer function | an expression in s; a product without * binds closer than / | `10/(s^2 + 2 s + 10)`, `1/(s + 1)(0.5 s + 1)` |
| Matrix of transfer functions | entries separated by commas, rows by ; | `[1/(s + 1), 0; 0, 2/(s + 3)]` |
| Relative errors, factors | a list separated by commas or spaces | `0.2, -0.2`, `0.5, 2` |
| Bounds of an interval polynomial | from a₀ upwards | `1, 3, 2, 1` |

## 9. Exercises

The menu **Exercises** lists, under the topics of the chapters of the textbook (numbered), the kinds of self-check exercise and, last, the design tasks. One exercise is chosen at a time; **None (no exercise)** ends it.

### 9.1 Self-check exercises

A self-check exercise is a small problem solved by hand. Choosing a kind shows only the panel **Self-check exercise** (the other panels are closed); it does not change the settings. Each **Number** (1 to 9999) gives a problem of its own, the same every time; **New problem** picks a number at random. Enter each answer (a number; a list separated by commas where the label asks for one) and press **Check**: each entry is marked right or wrong, within about 1 %. **Show the answer** gives the true values, and **Show the steps** shows the solution one step at a time (**Next step**). **Try it in the simulator** puts the problem in the settings (the plant, the controller, the set of plants, the weight or the sampling period of the problem; the other settings at their defaults) and shows only the panels where the answer can be read, with the exercise.

| Topic | Kinds |
|---|---|
| Sensitivity, norms and uncertainty | **Sensitivity of a first-order loop**, **Gain crossover and phase margin**, **H∞ and H2 norms of a first-order system**, **Resonance peak of a second-order system**, **Singular values of a matrix**, **Relative error of a dead time**, **Nominal gain of an uncertain gain** |
| Robust stability and performance | **Small-gain theorem**, **Kharitonov's theorem**, **Bode's sensitivity integral**, **Limit of an unstable zero**, **Relative gain array** |
| Design and implementation | **Weight of the sensitivity**, **Hankel singular value of a first-order controller**, **Discretization by Tustin's method** |
| μ and LMIs | **Stability margin of an uncertain gain**, **An LMI of two variables** |
| H2 control, LQG and sampled data | **Kalman filter of a first-order plant**, **LQR of a first-order plant**, **Discretization by the zero-order hold**, **Gain limit of a sampled loop** |

<!-- shot: quiz -->
![A self-check exercise on the small-gain theorem, with its first steps](img/quiz.en.png)

### 9.2 Design tasks

**Exercises** lists the kinds of design task under **Design tasks**: **Robust control of a first-order lag with a dead time** (its gain in a range and a dead time), **Robust stabilization of an unstable first-order system** (its gain in a range, an actuator lag), **Robust position control of a mass-spring-damper** (its mass and its damping in ranges) and **Robust speed control of a two-inertia system** (the load inertia in a range). Choosing one shows the panel **Design task** at the top, with only the panels the task needs (**Time response of the output**, **Time response of the input**, **Verdicts of the design specifications** and **Robust stability**; the others are closed); choose a **Number** (each number gives other values) and press **Start the task**. The plant, the set of plants, the specifications and the end time of the task are set, and the controller becomes zero. Design any controller; each change is graded on the worst plant of the set (overshoot, settling time, largest |u| and the stable loops of the set), and the panel says whether the plant, the set, the specifications and the end time are still those of the task. **Reference design** shows a design that meets the task (a PI controller; a PID controller for the mass-spring-damper). In a class, each student can get a number, and show the link of their design (**File › Copy link**). **Robust digital control of a two-inertia system** (the load inertia and the stiffness in ranges) also asks for a controller of at most a given order (reduce it in **Model reduction**) whose loop, discretized by Tustin with the period of the task, is stable for every plant of the set; it opens **Model reduction** and **Digital control** too.

<!-- shot: task -->
![A design task met by the reference design](img/task.en.png)

## 10. Saving, sharing and exporting

- **File › Copy link**: a link with the language and the settings in its address, as `#lang=…&s=…`; opening it starts with the same settings. The links of the Web edition of the textbook have the same form.
- **File › Save to file**, **File › Open file**: the settings in a JSON file. The settings are also kept in the browser.
- **File › Reset to defaults**: every setting back to its first value.
- **File › Export results**:
  - **Time response (CSV)**: the time t, the reference r, every output y and every input u.
  - **Frequency responses (CSV)**: the angular frequency ω and the gains (dB) of G, K, L, S and T (the largest singular value for several loops), and the phase of L for a single loop.
  - **Block diagram (PNG)**, **Block diagram (SVG)**: the block diagram of the settings as an image.
  - **Plant, controller and generalized plant (MATLAB/Octave)**, **Plant, controller and generalized plant (Python)**: their matrices as a script.
- In the artifact, the viewer asks before a file is saved.

## 11. The textbook

Each chapter of *Hands-On Robust Control* has boxes “Try it in GammaDelta”; in the Web edition they have links that open GammaDelta with their settings.

| Textbook | Features of GammaDelta |
|---|---|
| Chapter 1 | the two-inertia system, varying a parameter |
| Chapter 2 | S and T, the margins, the Nyquist plot |
| Chapter 3 | norms and singular values |
| Chapter 4 | the set of plants and the weight W_I |
| Chapter 5 | robust stability, Kharitonov's theorem |
| Chapter 6 | robust performance, the limits of performance |
| Chapter 7 | several inputs and outputs, gain errors |
| Chapter 8 | design specifications, design tasks |
| Chapter 9 | classical loop shaping |
| Chapter 10 | H∞ design, the generalized plant |
| Chapter 11 | mixed sensitivity |
| Chapter 12 | H∞ loop shaping, two degrees of freedom, the comparison of designs |
| Chapter 13 | robust control of several loops |
| Chapter 14 | model reduction, digital control |
