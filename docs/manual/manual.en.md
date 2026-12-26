# GammaDelta user manual

GammaDelta is a robust control simulator that runs in a browser. It is made for the textbook *Hands-On Robust Control* and works the same way as its sister apps SigmaOmega (classical control) and LambdaPhi (modern control).

## The screen

The page has a header (the language and the version; the version opens the change log), the menu bar, the settings panel on the left and the panels on the right. Every change of a value computes again at once and redraws every panel.

| Menu | What it does |
| --- | --- |
| File | Open a file of settings, save the settings to a file, copy a link with the settings, reset to the defaults, and export the results (the time response — t, r, every y and every u — and the frequency responses as CSV, the block diagram as PNG or SVG, the plant, the controller and the generalized plant for MATLAB/Octave or Python) |
| Plots to show | In five groups. **Control system**: the block diagram, the time response of the output (the outputs y), the time response of the input (the inputs u, with the limit of |u| of the design specifications when it is set). **Plant**: its state-space model and transfer function, the set of plants and its weight, the state-space model of the generalized plant. **Controller**: its state-space model and transfer function. **Sensitivity and complementary sensitivity**: the Bode diagram of the sensitivity and complementary sensitivity (|S| and |T|), the transfer functions of S and T and of the weights. **Open loop**: the Bode diagram of the open loop, the Nyquist plot. In the groups Plant, Controller and Sensitivity and complementary sensitivity the items leave out the words of the heading (State-space model, Transfer function, Bode diagram, …); the heading of the panel gives its full name |
| System setup | The section of the settings shown: plant, uncertainty of the plant, variations of the plant (simulation), controller, reference, disturbance, measurement noise, actuator saturation, design specifications, interval polynomial |
| Analysis and design | Norms and singular values, robust stability, robust performance and the limits, H∞ design, mixed sensitivity, H∞ loop shaping, the verdicts of the design specifications, the performance evaluation, the comparison of designs, model reduction, digital control, the interval polynomial and Kharitonov's theorem |
| Exercises | The design tasks: a kind and a number make a task of one's own |
| View settings | The panels in one column, two columns or side by side; reset the layout; reopen the separate windows |
| Help | This manual |

## The settings panel

Only the section chosen in **System setup** is shown. **≪** above it folds it into a narrow button (**≫** shows it again), **⇔** widens it, and its right edge can be dragged. **⧉** at the top right of a section opens it in a separate window.

- A number typed into the settings is used as it is typed (a moment after the last key); a value outside its range is marked when the input is left, and not used.
- **Plant**: an example (the two-inertia system with the motor or the load speed, a first-order lag, a mass-spring-damper, a lag with an unstable zero, an unstable first-order system, the distillation column, the four-tank system) and its parameters, or a plant of one's own: **State-space model (entered)**, the matrices A, B, C, D written as in MATLAB ([0 1; -10 -2], the rows separated by ; or a new line; D = 0 is the zero matrix), or **Transfer function (entered)**, each entry an expression in s such as 10/(s^2 + 2 s + 10) or 1/(s + 1)(0.5 s + 1) (a product may be written without *, and binds closer than /), several entries as a matrix with the entries separated by commas and the rows by ; ([12.8/(16.7 s + 1), -18.9/(21 s + 1); 6.6/(10.9 s + 1), -19.4/(14.4 s + 1)]). A text is read when it is left; one with an error is marked with its message and not used. The plant has as many inputs as outputs (at most 4) and at most 20 states. An entered plant has no parameters: its set of plants is made of its dead time only, and no parameter can be varied.
- **Controller**: PID, H∞ mixed sensitivity, the decoupler G(0)⁻¹ with PID, loop shaping, or H∞ loop shaping; the weights W_S, W_T, W_u and γ/γ_opt; the prefilter of the reference.
- **Uncertainty of the plant**: a set of plants from ranges of up to two parameters and a dead time, and the weight W_I that covers it (**Fit the weight to the set**).
- **Design specifications**: limits of the step response, for the nominal plant and every plant of the set, and the verdicts of nominal performance, robust stability and robust performance; the panel **Verdicts of the design specifications** (menu Analysis and design) shows whether the controller meets them.
- **Interval polynomial**: the bounds of the coefficients for Kharitonov's theorem.
- **Reference**: the reference r₁ of the time response, a step, a ramp or a sine (its amplitude, and the angular frequency of a sine). r in the block diagram opens this section.
- **Disturbance**: none, a step or a sine, added at the input (u + d) or at the output (y + d) of the plant, on one channel of a multivariable plant, from a start time t₀. The block diagram draws it (not when its amplitude is 0).
- **Actuator saturation** (as LambdaPhi): **Limit each input to |u| ≤ u_max** and the **Largest input u_max**. Every input the controller computes is limited before it enters the plant; the time responses are then simulated step by step (the plant and the controller held over each step), with no anti-windup. The block diagram draws its block, and the panel Time response of the input the limits ±u_max. The design specifications and the comparison of designs use the response without it.
- **Measurement noise**: its standard deviation (0: none); added to every measured output (e = r − (y + n)), normal pseudo-random numbers that are the same each time. The block diagram draws it when it is not 0.
- The panels Time response of the output and Time response of the input show the responses to these signals (with the default, a step reference alone, the step response); the design specifications are measured on the step response all the same, and the plants with a varied parameter or with gain errors get the same signals.
- **Variations of the plant (simulation)**: gain errors at the input or output of the plant, and a parameter of the plant varied by factors, with the controller of the nominal plant. The end time of the time responses is set in the panels Time response of the output and Time response of the input (one value for both).

## The panels

Each panel has buttons at its top: **⠿** (top left) moves it (drag it to another row, beside another panel, or between two rows; or the arrow keys), **⧉** opens it in a separate window, **⇤** places it under the settings panel (**⇥** brings it back), and **×** hides it (show it again from its menu). The bottom edge of a panel sets its height, and the border between two panels side by side shares their widths; a double-click goes back to the first size. The layout is kept in the browser; **View settings › Reset the layout** brings back the first one.

The **block diagram** shows the system the settings describe, drawn from the parts they use; a click on a part opens its setting. **Show: Generalized plant** draws instead the generalized plant P (inputs w, u; outputs z, y) with the controller below it: the plant of mixed sensitivity (with the uncertainty Δ of the set of plants), or for H∞ loop shaping the plant of the coprime-factor problem.

In **Plots to show**, **State-space model of the plant** shows the matrix [A B; C D] of the plant G, and **State-space model of the generalized plant** the matrix [A B₁ B₂; C₁ D₁₁ D₁₂; C₂ D₂₁ D₂₂] of the same generalized plant P as the block diagram, with its rows and columns labelled by the states, inputs and outputs they belong to (for example x_S (W_S), the state of the weight W_S, or z₁ = W_S e) and the sizes of the blocks under it. **State-space model of the controller** shows [A_K B_K; C_K D_K] of the controller (u = K e), and **Transfer function of the plant** and **Transfer function of the controller** show each entry as a ratio of polynomials in its lowest terms (the poles and zeros that cancel removed, the denominator monic), with its poles and zeros. **Transfer functions of S and T** shows in the same way the sensitivity S = (I + GK)⁻¹ and the complementary sensitivity T = GK(I + GK)⁻¹ of the loop (S_ij and T_ij from the reference r_j to the error e_i and to the output y_i). **Transfer functions of the weights** shows in the same way the weights W_S, W_T and W_u, the weight W_I of the set of plants when it is on, and the shaping weight W₁ of the H∞ loop shaping, and says what each is used for (the weights of mixed sensitivity design only that controller; for the others they evaluate the performance).

## Design tasks

Choose a kind in **Exercises**: the panel Design task appears at the top with the task of its number (change the number there and press **Start the task**). The plant, the set and the specifications are set and the controller becomes zero; design any controller, and each change is graded. **Reference design** shows a PI controller that meets the task.

## Links and files

The settings are kept in the browser. **File › Copy link** gives a link with the language and the settings in its address (`#lang=…&s=…`); the links of the textbook have the same form. **Save to file** and **Open file** keep the settings in a JSON file. All computation is done in the browser, and nothing is sent anywhere.
