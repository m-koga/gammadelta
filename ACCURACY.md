<!-- SPDX-License-Identifier: CC-BY-4.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# Numerical accuracy of GammaDelta

English | [日本語](ACCURACY.ja.md)

GammaDelta does every computation in the browser with its own TypeScript code (the computing layer: the files of `src/ts` numbered below 400). This document shows how accurate those computations are, and what they were compared with and how. It describes version 0.52.0. Every table under [Results](#results) is printed by `npm run accuracy` (`scripts/accuracy.ts`), and the unit tests (`tests/core.test.ts`, `tests/hinf.test.ts`, `tests/accuracy.test.ts` and others) check at every change that the accuracy stays the same.

## Summary

| Computation | Compared with | Result (relative error) |
| --- | --- | --- |
| H∞ norm, H2 norm, Hankel singular values, singular values of the frequency response | python-control 0.10.2 and SLICOT (six systems) | H∞ norm 3 × 10⁻¹⁰ or less (the accuracy asked for, 10⁻⁹); the others 4 × 10⁻¹⁴ or less |
| Riccati equation of LQR | `control.care` | 4 × 10⁻¹⁵ |
| Stability margins (phase and gain margins and the crossover frequencies) | `control.stability_margins` | 10⁻¹¹ or less |
| Step response, discretization (zero-order hold, Tustin), balanced truncation | python-control | 5 × 10⁻¹³ or less |
| Resonance peak, first-order response, pole of a discretization, Kharitonov's theorem | analytic solutions and hand calculation | 6 × 10⁻¹⁵ or less; every verdict the same |
| Bode's sensitivity integral | the formula π Σ Re p − (π/2) lim sL(s) | 7 × 10⁻⁹ or less |
| H∞ controllers (mixed sensitivity), H∞ loop shaping | the properties the controller must have | all hold |

The errors are far below the digits shown in the textbook and the exercises (3 to 6). Only the H∞ norm is stopped at a relative accuracy of 10⁻⁹, to keep it fast (see [Limits](#limits)).

## What is checked

The computations behind the numbers on the screen are checked in three ways.

1. **Against established programs.** The reference values are those of python-control, the Python library widely used in control engineering, and of the Fortran library SLICOT under it (through slycot).
   - H∞ norm (SLICOT `ab13dd`), H2 norm, Hankel singular values (`control.hsvd`), singular values of the frequency response G(jω) (NumPy's SVD)
   - The solution of the Riccati equation of LQR (`control.care`), solved by the same code as the Riccati equations of the H∞ designs and loop shaping
   - Stability margins: phase and gain margins and their frequencies (`control.stability_margins`)
   - The step response of a closed loop (`control.step_response`)
   - The discretization of a controller: Tustin and zero-order hold (`control.c2d`). The state-space realization depends on the method, so the discrete frequency responses K(e^{jωT}) are compared
   - Model reduction by balanced truncation (`control.balred`), compared by the frequency response as well
2. **Against analytic solutions.** Problems whose answer is a formula: the resonance peak 1/(2ζ√(1 − ζ²)) of a second-order system, the H2 norm of a first-order system, the step response 1 − e^{−t} of a first-order lag, the pole e^{−T} of a zero-order-hold discretization, the verdicts of Kharitonov's theorem (by the Routh–Hurwitz conditions, by hand), and Bode's sensitivity integral (the formula π Σ Re p − (π/2) lim sL(s); loops with mixed sensitivity, PID, and PI on an unstable first-order system).
3. **By the properties a result must have.** An H∞ controller is not necessarily the same as that of another program (for one γ there are many). So the properties it must have are checked.
   - The optimum γ_opt found by bisection: the existence conditions fail just below (0.99 γ_opt) and hold just above (1.01 γ_opt)
   - The controller K made with γ = 1.1 γ_opt stabilizes the loop and gives ‖F_l(P, K)‖∞ < γ
   - The H∞ loop-shaping controller gives γ_min ≤ ‖[I; K](I + GK)⁻¹[I G]‖∞ < γ

## How it is measured

| | |
| --- | --- |
| Reference | python-control 0.10.2, slycot 0.7.1 (SLICOT). `npm run reference` (`tests/reference/make.py`) writes them into `tests/reference/values.json`, which is committed: the tests and the tables of this document need no Python |
| Systems | `siso` an unstable third-order system (its L∞ norm), `lowdamp` a resonance with ζ = 0.005, `biproper` a system with D ≠ 0, `mimo` a system of 2 inputs and 2 outputs, `motor` and `load` the two-inertia system measured on the motor side and on the load side (as the example of the app) |
| Loops | the two-inertia system (motor speed) with the PI controller 0.2 + 1/s (infinite gain margin), and 4/(s(s + 1)(s + 2)) (a finite gain margin) |
| Frequencies | singular values at ω = 0.1, 1, 3, 10; discretization at ω = 1, 10, 100 (T = 0.01 s); reduction at ω = 0.1, 1, 10, 30, 100 |
| Errors | relative errors \|x − x_ref\| / \|x_ref\|; for a complex value \|z − z_ref\| / \|z_ref\|; matrices in the Frobenius norm; Hankel singular values divided by the largest; the step response divided by its largest value; the phase margin as an absolute error in degrees |

The numerical methods (each file of `src/ts` describes them at its top):

- H∞ norm: the algorithm of Bruinsma and Steinbuch (the imaginary eigenvalues of a Hamiltonian matrix), relative accuracy 10⁻⁹ (`035-norms.ts`)
- H2 norm and Hankel singular values: from the Gramians (Lyapunov equations) (`033-riccati.ts`, `038-balred.ts`)
- Riccati equations: the stable invariant subspace of the Hamiltonian matrix by its sign function (Newton's iteration with scaling), refined by Newton's method on the equation (`033-riccati.ts`)
- Time responses: the matrix exponential of the zero-order hold, exact at the sample times (no error of a time step) (`070-response.ts`)
- Frequency responses: (jωI − A)X = B solved by Gaussian elimination in complex arithmetic with partial pivoting, each row first divided by its largest element, so that matrices with rows of very different sizes (as a companion form) keep their accuracy (`031-complex.ts`)
- Stability margins: the crossings found on a fine logarithmic grid and refined by bisection (`085-margins.ts`)
- Bode's sensitivity integral: adaptive Simpson's rule in ln ω (each panel halved until its two halves agree with the whole to 10⁻⁷); where |S| is close to 1, ln|S| = −½ ln(1 + 2 Re L + |L|²) is computed from L so as not to lose digits; outside 10⁻³ ω_min to 10⁶ ω_max the parts are added from the way ln|S| behaves there (a constant or ln ω below, a negative power of ω above) (`089-performance.ts`)
- H∞ design: bisection on γ by the existence conditions (two Riccati equations and the spectral radius), relative accuracy 10⁻⁴, and the central controller (`036-hinf.ts`)

## Results

### Norms and singular values (against python-control and SLICOT)

| System | n | ‖G‖∞ | ‖G‖∞ rel. error | ‖G‖₂ rel. error | Hankel σ max rel. error | σ(G(jω)) max rel. error |
|---|---|---|---|---|---|---|
| siso | 3 | 3.7621948 | 2.4e-16 | — | — | 3.2e-16 |
| lowdamp | 2 | 100.00125 | 2.8e-16 | 1.3e-16 | 0 | 4.4e-16 |
| biproper | 2 | 2.0332471 | 6.6e-11 | — | 2.1e-16 | 1.1e-15 |
| mimo | 3 | 1.3507307 | 6.6e-16 | — | 1.0e-15 | 1.9e-15 |
| motor | 3 | 33.920726 | 3.0e-10 | 5.6e-15 | 3.7e-14 | 9.3e-15 |
| load | 3 | 25.000000 | 3.4e-15 | 3.6e-15 | 2.3e-14 | 4.3e-15 |

### Riccati equation of LQR (against control.care)

| Equation | ‖X − X_ref‖F / ‖X_ref‖F | residual / ‖Q‖F |
|---|---|---|
| A = [0 1; −2 −3], B = [0; 1], Q = diag(10, 1), R = 0.5 | 3.6e-15 | 1.9e-16 |

### Stability margins (against control.stability_margins)

| Loop | PM [deg] | PM error [deg] | ω_gc rel. error | GM [dB] | GM rel. error | ω_pc rel. error |
|---|---|---|---|---|---|---|
| two-inertia (motor speed) × PI 0.2 + 1/s | 66.5110 | 4.0e-12 | 2.3e-13 | ∞ | ∞ (same) | — |
| 4/(s(s + 1)(s + 2)) | 11.4250 | 1.1e-11 | 2.1e-13 | 3.5218 | 7.2e-13 | 3.6e-13 |

### Responses, discretization and reduction (against python-control)

| Computation | Compared | max rel. error |
|---|---|---|
| Step response of the closed loop T (two-inertia × PI) | 501 times on 0–1 s (error / ‖y‖∞) | 1.2e-14 |
| Tustin discretization of a 3rd-order controller, T = 0.01 s | K(e^{jωT}) at ω = 1, 10, 100 | 2.4e-15 |
| Zero-order-hold discretization of the same controller | K(e^{jωT}) at ω = 1, 10, 100 | 9.1e-15 |
| Balanced truncation of the two-inertia system (load) to 2 states | G_r(jω) at ω = 0.1, 1, 10, 30, 100 | 4.1e-13 |

### Against analytic solutions

| Computation | Exact value | error |
|---|---|---|
| ‖1/(s² + 2ζs + 1)‖∞, ζ = 0.005 | 1/(2ζ√(1 − ζ²)) | 2.8e-16 (rel.) |
| ‖1/(s + 2)‖₂ | 1/2 | 0 (rel.) |
| Step response of 1/(s + 1), 501 times on 0–5 s | 1 − e^{−t} | 5.4e-15 (abs.) |
| Pole of 1/(s + 1) by zero-order hold, T = 0.1 s | e^{−T} | 1.2e-16 (rel.) |
| Sensitivity integral ∫₀^∞ ln\|S(jω)\| dω: mixed sensitivity, two-inertia system | 0 | 6.4e-9 (rel. or abs.) |
| Sensitivity integral ∫₀^∞ ln\|S(jω)\| dω: PID, two-inertia system | −(π/2) lim sL(s) | 4.1e-11 (rel. or abs.) |
| Sensitivity integral ∫₀^∞ ln\|S(jω)\| dω: PI, unstable 1st order | π p − (π/2) lim sL(s) | 1.3e-10 (rel. or abs.) |
| Kharitonov: s³ + [2, 4]s² + [3, 5]s + [1, 2] | robustly stable | same |
| Kharitonov: s³ + [0.5, 1]s² + [1, 2]s + [1, 3] | not robustly stable | same |

### H∞ synthesis (mixed sensitivity), checked by its properties

| Problem | γ_opt | condition at 0.99 γ_opt | condition at 1.01 γ_opt | γ of K | ‖F_l(P, K)‖∞ |
|---|---|---|---|---|---|
| 1/(s+1)², W_S, W_u, W_T | 1.10736 | fails | passes | 1.21810 | 1.20876 |
| two-inertia, W_S, W_u, W_T | 0.323151 | fails | passes | 0.355466 | 0.352304 |

### H∞ loop shaping, checked by its properties

| Shaped plant | γ_min | γ of K | ‖[I; K](I + GK)⁻¹[I G]‖∞ |
|---|---|---|---|
| 10/(s² + 0.5s + 4) | 1.93313 | 2.12644 | 2.10254 |
| 2/(s + 1) | 1.17557 | 1.29313 | 1.27328 |

Reference: python-control 0.10.2 with slycot (SLICOT).

## Limits

- **The H∞ norm to 10⁻⁹.** To keep it fast, it stops when the upper and lower bounds are within 1 + 2 × 10⁻⁹. The errors of `biproper` (about 7 × 10⁻¹¹) and `motor` (3 × 10⁻¹⁰) come from this, and do not show in the digits displayed.
- **γ_opt to 10⁻⁴.** The optimum of the H∞ design is found by bisection to a relative accuracy of 10⁻⁴: read the fourth and later digits of γ_opt with this in mind. The controller is made with γ = (the setting γ / γ_opt) × γ_opt, so the properties of the loop are not affected.
- **Large systems.** The methods are meant for up to a few tens of states (Lyapunov equations are solved by the Kronecker product, so up to 20 states). Larger systems, or nearly uncontrollable or unobservable ones, may lose accuracy.
- **Poles on the imaginary axis.** Loops with an integrator are handled, but when a closed-loop pole lies on the imaginary axis (the limit of stability) the norms and margins are not defined (the app says "unstable" or the like).
- **Not compared.** The structured singular value μ and D–K iteration are not handled (they are planned for the second textbook).

## Reproducing the measurements

```bash
npm run accuracy                # the tables of this document (no Python)
npm run accuracy -- --lang=ja   # the tables of ACCURACY.ja.md (Japanese)
npm run reference               # the reference values again (needs pip install control slycot)
node --test tests/core.test.ts tests/hinf.test.ts tests/accuracy.test.ts
```
