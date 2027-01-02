<!-- SPDX-License-Identifier: CC-BY-4.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# Numerical accuracy of GammaDelta

English | [日本語](ACCURACY.ja.md)

GammaDelta does every computation in the browser with its own TypeScript code (the computing layer: the files of `src/ts` numbered below 400). This document describes the numerical methods (algorithms) of those computations, and shows how accurate they are and what they were compared with and how. It describes version 0.59.0. Every table under [Results](#results) is printed by `npm run accuracy` (`scripts/accuracy.ts`), and the unit tests (`tests/core.test.ts`, `tests/hinf.test.ts`, `tests/accuracy.test.ts` and others) check at every change that the accuracy stays the same.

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
| Semidefinite programs (LMIs) | Lyapunov equation, eigenvalues, H∞ norm | 7 × 10⁻⁹ or less (the accuracy asked for, 10⁻⁸) |
| Structured singular value μ (upper and lower bounds), stability margin of real parameters | cases where μ is known (rank one, one block, three complex scalars, a margin found by hand) | the bounds meet μ within 4 × 10⁻¹³ |
| D–K iteration: the fit of the scalings, H∞ control by LMIs | an exact D(s); the Riccati design | 2 × 10⁻¹⁶; γ_opt within 6 × 10⁻⁵ of the Riccati bisection (stopped at 10⁻⁴), also for the mixed-sensitivity plants of the examples; every controller reaches its γ |
| H2 control: the Kalman filter, the LQR, the LQG loop | closed forms for a first-order plant and Doyle's example; tr(CᵀCP) + tr(XLVLᵀ) | 3 × 10⁻¹⁵ or less; the closed-loop poles are those of the regulator and the filter; the LQR loop has its guaranteed margins |
| Model reduction: the optimal Hankel norm approximation, the normalized coprime factors, the stability margin | σᵣ₊₁ (the Hankel error is σᵣ₊₁ exactly), the identity ∣Ñ∣² + ∣M̃∣² = 1, the closed form 1/√2 | 1.2 × 10⁻¹³ or less; every H∞ error within its bound Σ σᵢ |
| Sampled-data systems: the bilinear map, the lifted norm | the frequency response at the same point; the H∞ norm, approached as N grows | 5 × 10⁻¹⁶; 6 × 10⁻⁶ with N = 64 |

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

The numerical methods are described in the next section, [Numerical methods (algorithms)](#numerical-methods-algorithms).

## Numerical methods (algorithms)

GammaDelta uses no numerical library: every computation is its own TypeScript code. The methods are standard ones of numerical linear algebra and robust control, chosen for a good balance of accuracy and speed on the small systems of a course (up to about 20 states). Each file also describes them at its top.

### Basic matrix computations (`030-matrix.ts`, shared with LambdaPhi)

| Computation | Method | Accuracy |
| --- | --- | --- |
| Linear equations AX = B | LU decomposition with partial pivoting | Backward stable; a singular matrix (a pivot too small) is an error |
| Matrix exponential e^A | Scaling and squaring (halved until the 1-norm is at most 1/2) with the diagonal Padé approximant of degree 6 | Used by the time responses and the zero-order-hold discretization; the error of the approximant is below the rounding of double precision |
| Eigenvalues | Balancing (rows and columns of comparable size), reduction to Hessenberg form, shifted QR algorithm (Francis double shift) | Balancing keeps the accuracy for systems with poles of very different sizes |
| Eigenvectors | Inverse iteration with a small shift | Real eigenvalues only (for showing modes) |

### Complex matrices and the singular value decomposition (`031-complex.ts`, `032-svd.ts`)

| Computation | Method | Accuracy |
| --- | --- | --- |
| Frequency response G(jω) = C(jωI − A)⁻¹B + D | (jωI − A)X = B by Gaussian elimination in complex arithmetic with partial pivoting | Each row is first divided by its largest element, so that a matrix with rows of very different sizes (a companion form) is not taken for singular; one system at many frequencies reuses its work arrays (for speed) |
| Singular value decomposition A = UΣVᵀ | One-sided Jacobi method (Hestenes): plane rotations of pairs of columns until they are orthogonal; the norms of the columns are the singular values | Good relative accuracy down to small singular values. A complex matrix is decomposed through its real form [[Re, −Im], [Im, Re]] (each singular value twice); the largest singular value of a system of one input and one output is |G(jω)| |

### Lyapunov and Riccati equations (`033-riccati.ts`)

- **Lyapunov equations** FᵀX + XF + M = 0: solved as a linear system of n² unknowns by the Kronecker product. Simple and reliable, but its cost grows as n⁶, hence the limit of about 20 states. Used for the Gramians (H2 norm, Hankel singular values).
- **Riccati equations** AᵀX + XA − XRX + Q = 0 (R may be indefinite, as in the H∞ Riccati equations, where R = B₂B₂ᵀ − γ⁻²B₁B₁ᵀ): the stabilizing solution comes from the stable invariant subspace of the Hamiltonian matrix H = [A −R; −Q −Aᵀ].
  - That subspace is found by the sign function of H (Newton's iteration with scaling by the determinant).
  - The solution is then refined by Newton's method on the equation (each step a Lyapunov equation), which makes the residual small.
  - An eigenvalue of H on the imaginary axis means that there is no stabilizing solution (used by the existence conditions of the H∞ design).
  - For the LQR example the difference from `control.care` is 4 × 10⁻¹⁵ ([Results](#results)).

### Norms (`035-norms.ts`)

- **H∞ norm** ‖G‖∞ = sup_ω σ̄(G(jω)): the algorithm of Bruinsma and Steinbuch (a faster form of that of Boyd, Balakrishnan and Kabamba).
  - For a lower bound γ, the frequencies where σ̄(G(jω)) = γ are the imaginary eigenvalues jω of a Hamiltonian matrix H(γ).
  - σ̄ is computed at the middles of the intervals they bound, and the largest becomes the next lower bound. This is repeated until H((1 + 2·tol)·bound) has no imaginary eigenvalue.
  - With tol = 10⁻⁹ the norm is known to a relative accuracy of 10⁻⁹. Unlike a search on a grid of frequencies, it does not miss the peak of a sharp resonance.
  - For an unstable system with no pole on the imaginary axis the same gives the L∞ norm.
- **H2 norm** ‖G‖₂ = √tr(CWCᵀ), W the controllability Gramian; for a stable, strictly proper system.

### H∞ design (`036-hinf.ts`)

- **Existence conditions**: u and y of the generalized plant P are first scaled so that D₁₂ᵀD₁₂ = I and D₂₁D₂₁ᵀ = I (Cholesky factors). A level γ is then tested by three conditions (Zhou, Doyle and Glover, ch. 17, without the assumptions D₁₂ᵀC₁ = 0, B₁D₂₁ᵀ = 0):
  1. the Riccati equation of X∞ has a stabilizing solution, with X∞ ⪰ 0;
  2. the dual equation of Y∞ has a stabilizing solution, with Y∞ ⪰ 0;
  3. the spectral radius condition ρ(X∞Y∞) < γ².
- **γ_opt**: found by bisection on these conditions to a relative accuracy of 10⁻⁴. The panel H∞ design shows the condition that fails at each step.
- **Controller**: the central controller for γ = (the setting γ / γ_opt, by default 1.1) × γ_opt. Near γ_opt the matrix Z = (I − γ⁻²Y∞X∞)⁻¹ becomes ill conditioned, hence the slightly larger γ by default.
- **How it is checked**: the controller is checked to stabilize the loop and to give ‖F_l(P, K)‖∞ < γ, by the H∞ norm above ([Results](#results)).

### H∞ loop shaping (`037-loopshaping.ts`)

- The two Riccati equations (X and Z) of the normalized coprime factors of the shaped plant G_s = G W₁ give γ_min = √(1 + ρ(XZ)) and ε_max = 1/γ_min (Glover and McFarlane).
- The central controller for γ > γ_min is given by the formulas of Skogestad and Postlethwaite, sec. 9.4 (one inverse, no iteration).
- How it is checked: ‖[I; K](I + G_s K)⁻¹[I G_s]‖∞ lies between γ_min and γ.

### Reduction and discretization (`038-balred.ts`, `071-discrete.ts`, `070-response.ts`)

- **Hankel singular values and balanced truncation**: the square-root method.
  - The Gramians are factored by Cholesky, P = LₚLₚᵀ and Q = L_qL_qᵀ, and the SVD of L_qᵀLₚ gives the balancing transformation.
  - The product PQ is never formed, which keeps the accuracy. Before the Gramians are solved, a diagonal similarity makes the rows and columns of A of comparable size (for systems with poles far apart).
  - The error bound 2(σ_{r+1} + … + σ_n) is shown too. An unstable system is reduced in its stable part only.
- **Discretization**:
  - The zero-order hold is exp([[A, B], [0, 0]] T) = [[Φ, Γ], [0, I]], exact for an input held over each period.
  - The bilinear (Tustin) transformation s = (2/T)(z − 1)/(z + 1) is done in state space.
- **Time responses**: the system and the generator of its input (step, ramp, sine) together are propagated by one matrix exponential, exact at the sample times (no error of a time step). The number of samples is 20 a period of the fastest oscillating pole (500 to 5000). With saturation the loop is not linear, and it is propagated step by step with the input limited.

### Analysis of the loop (`085-margins.ts`, `089-performance.ts`, `091-tf.ts`)

- **Stability margins**:
  - The phase and gain crossovers are found on a logarithmic grid of 3000 points from 10⁻⁴ to 10⁶ rad/s.
  - Each interval where the sign changes is refined by bisection.
  - The vector margin min|1 + L| is refined by golden section around the minimum of the grid.
- **Peak of robust performance** ‖|W_S S| + |W T|‖∞: a grid of 2000 points, refined by golden section around its maximum (the H∞ norm of a sum of gains has no Hamiltonian test).
- **Bode's sensitivity integral**:
  - It is integrated by adaptive Simpson's rule in ln ω (each panel halved until its two halves agree with the whole to 10⁻⁷).
  - Where |S| is close to 1, ln|S| = −½ ln(1 + 2 Re L + |L|²) is computed from L so as not to lose digits.
  - Outside 10⁻³ ω_min to 10⁶ ω_max the parts are added analytically from the way ln|S| behaves there: a constant or ln ω below, a negative integer power of ω above.
  - The difference from the formula π Σ Re p − (π/2) lim sL(s) is 10⁻⁸ or less.
- **Transfer functions and zeros**:
  - The denominator is det(sI − A), made from the eigenvalues of A.
  - The numerator is d det(sI − A) + det(sI − A + bc) − det(sI − A), made from the eigenvalues of the matrix A − bc.
  - The poles and zeros that cancel (to a relative 10⁻⁶) are removed, so that each entry is in its lowest terms.

### Uncertainty and parameters (`087-uncertainty.ts`, `088-robust.ts`, `039-kharitonov.ts`)

- **Set of plants**: the ranges of the parameters on a grid (geometric for a positive range). A dead time is kept as e^{−jωθ} in the frequency responses, and taken by its Padé approximation of order 2 for poles and stability.
- **Fitting the weight W_I**: r₀ and r_∞ come from the envelope of the errors, and the smallest τ that covers it is found by bisection.
- **Small-gain test**: ‖W_I T‖∞ < 1 is decided by the H∞ norm, and the closed loop of each plant of the set is also checked by its eigenvalues.
- **Kharitonov's theorem**: the four polynomials are tested by the Routh–Hurwitz criterion (every element of the first column of the Routh array positive). Their roots are shown as the eigenvalues of the companion matrix, and the value set is the rectangle with the four corners p(jω).

### Uncertain systems, LMIs and μ (`043-ulft.ts`, `044-sdp.ts`, `045-mu.ts`, `046-param-margin.ts`)

- **Uncertain matrices**: an upper LFT F_u(M, Δ) whose channels are tagged with their parameter; sums, products, inverses and concatenations give LFTs again. The channels of each repeated scalar are reduced to its controllable and observable part (orthonormal bases from the SVD), so that a parameter written once in the physics is one channel.
- **Semidefinite programs**: a primal–dual interior-point method (HKM direction, Mehrotra's predictor–corrector), on the problem scaled block by block and variable by variable; Cholesky factors for the inverses and the Schur complement, and the Jacobi method when the QR iteration does not converge for the step length.
- **Upper bound of μ**: D and G scalings (Fan, Tits and Doyle). Each LMI is solved on M balanced by the best scalings so far, M̃ = L_z*ML_w⁻* with D = LL*, and every scaling found gives the bound √λmax of a Hermitian pencil, so the bound is always that of an explicit scaling.
- **Lower bound of μ**: the power iteration of Packard and Doyle for the complex blocks, the vertices and sweeps of the real parameters; the worst Δ found is returned with I − MΔ singular.
- **Over frequencies** (version 0.77): the grid is refined around the largest peaks of the upper bound, round by round, with the midpoints of the intervals on both sides and the top of the parabola through three points of −1/μ² in log ω (where a lightly damped resonance has its peak), until the peak changes by less than 10⁻⁴; the upper bound at the peak is computed again to 10⁻⁴. A sharp peak of real parameters where μ jumps (as at the critical frequency of the margin) is not found this way: the frequencies near the pole that the worst parameters put on the axis are added to the grid.
- **Stability margin of real parameters**: for each direction of the parameters the least scaling at which a pole of the closed loop reaches the axis (or the loop stops being well posed) is found by a scan and bisection.

### D–K iteration (`047-dfit.ts`, `048-hinflmi.ts`, `049-dk.ts`)

- **Fitting the scalings**: D(s) = k ∏(s + z_i)/∏(s + p_i) with real z_i, p_i > 0 (stable and minimum phase, so D(s)⁻¹ is stable), its log-magnitude fitted to log d(ω) by Levenberg–Marquardt with the exact Jacobian, weighted by μ at each frequency, from several starts; the zeros and poles stay within the range of the frequencies.
- **H∞ control by LMIs** (Gahinet and Apkarian): γ_opt from the two projected LMIs in X and Y, on two realizations of the plant (its states balanced by a diagonal similarity, and, when it is stable and minimal, its balanced realization of equal Gramians) and with growing bounds on tr X + tr Y (10⁴, 10⁶, 10⁸ times n + 1: one of X, Y can grow without bound as γ approaches γ_opt, as for the mixed-sensitivity plants); the least γ that its solution verifies. The controller for 1.1 γ_opt is made on the first realization whose γ is within 1 % of γ_opt, from one of two: from the closed-loop Lyapunov matrix built from X and Y well inside the LMIs (the bounded real lemma as an LMI in Ω = [[A_K, B_K], [C_K, D_K]], written in coordinates where that matrix is I), and from the linearizing change of variables of Scherer, Gahinet and Chilali (one LMI in X, Y, K̂, L̂, M̂, N̂ with its least margin maximized, then A_K, B_K, C_K, D_K from U = I, V = I − YX), which stays well conditioned when one of X, Y is large; the first when it reaches γ (its controllers behave better in D–K iteration), else the second when it does, else the better of them. It needs only D₂₂ = 0.
- **The iteration**: the K step by the Riccati equations when D₁₁ = 0 and their rank conditions hold, otherwise by LMIs (at 1.05 γ_opt, then 1.3 and 2 γ_opt when the controller does not stabilize the loop); the D step by the upper bound of μ with every block complex and D = diag(d_i I), each d_i(ω) held within a factor of 30 of its geometric mean (weighted by μ) before it is fitted (a fit over many decades leaves the next K step too badly conditioned); it stops when the peak of μ falls by less than 1 %.

### Why these methods, and their limits

- **Stopping rules**: every iterative computation (the H∞ norm, the Riccati equations, the bisection on γ, the sensitivity integral) stops on a relative accuracy, so the accuracy does not depend on the units of the system.
- **Agreement with the textbook**: the numbers of the textbook (`data/numbers.tex` of `m-koga/gammadelta-textbook`) are computed by this same computing layer, so the app and the book always agree.
- **Accuracy may fall for large systems**: the methods are meant for small systems. Systems of more than 20 states (the cost of the Kronecker product), or nearly uncontrollable or unobservable ones (ill-conditioned Gramians), may lose accuracy.
- **μ is computed between bounds**: the upper bound is found by a search over levels of LMIs, to a relative accuracy of 10⁻³ at each frequency of a plot and 10⁻⁴ at the peak. For real parameters, μ is not zero only at the frequencies where a pole crosses the axis, so the lower bound on a grid of frequencies misses the peak; the stability margin of the parameters (`046-param-margin.ts`) is found in the time domain instead. D–K iteration takes the real parameters as complex in its D step (the usual D–K iteration), so it is conservative for them; their real μ is still computed. The controllers made by LMIs reach their γ but are not as accurate as those of the Riccati equations, which D–K iteration uses whenever they apply.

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

### Semidefinite programs (LMIs), against solutions known otherwise

| Problem | LMI | Reference | Relative error |
|---|---|---|---|
| least tr X with AᵀX + XA + Q ⪯ 0 | 2.000000002 | 2.000000000 | 8.1e-10 |
| largest eigenvalue | 4.732050818 | 4.732050808 | 2.2e-9 |
| H∞ norm by the bounded real lemma | 2.551551827 | 2.551551815 | 4.4e-9 |

### Structured singular value μ, against the cases where it is known

| Case | Lower bound | Upper bound | Exact | Relative error of the upper bound |
|---|---|---|---|---|
| rank one, three real scalars: Σ∣u_i v_i∣ | 3.90000 | 3.90000 | 3.90000 | 0 |
| rank one, three complex scalars: Σ∣u_i v_i∣ | 3.90000 | 3.90000 | 3.90000 | 0 |
| one repeated complex scalar: ρ(M) | 2.48533 | 2.48533 | 2.48533 | 3.1e-14 |
| three complex scalars (upper bound = μ) | 3.69728 | 3.69728 | 3.69728 | 1.2e-11 |
| k/(s + 1)³, k = 1 ± 0.5, gain 4: peak at √3 | 0.500000 | 0.500000 | 0.500000 | 1.1e-15 |
| resonance ζ = 0.001, 20 frequencies: peak on the grid alone | 4.00431 | 4.00431 | 328.086 | 9.9e-1 |
| resonance ζ = 0.001: peak with the grid refined (14 more) | 327.688 | 327.688 | 328.086 | 1.2e-3 |

### The parts of D–K iteration: the fit of a scaling and H∞ control by LMIs

| Computation | Result | Reference | Relative error or check |
|---|---|---|---|
| fit of ∣D(jω)∣ of D(s) = 2(s + 1)/(s + 10), order 1 | k = 2.0000000, z = 1.0000000, p = 10.000000 | k = 2, z = 1, p = 10 | 1.8e-16 |
| γ_opt by LMIs (D₁₁ = 0) | 0.209976 | 0.209976 (Riccati, bisection to 10⁻³) | 2.3e-6 |
| controller by LMIs (D₁₁ = 0): ‖F_l(P, K)‖∞ < γ | 0.217852 | γ = 0.230973 | passes |
| controller by LMIs (D₁₁ ≠ 0): ‖F_l(P, K)‖∞ < γ | 0.604225 | γ = 0.633194 | passes |
| γ_opt by LMIs, mixed sensitivity of twoMotor | 0.506279 | 0.506287 (Riccati, bisection to 10⁻⁴) | 1.5e-5 |
| controller by LMIs, mixed sensitivity of twoMotor: ‖F_l(P, K)‖∞ < γ | 0.516274 | γ = 0.556907 | passes |
| γ_opt by LMIs, mixed sensitivity of msd | 0.668600 | 0.668640 (Riccati, bisection to 10⁻⁴) | 6.0e-5 |
| controller by LMIs, mixed sensitivity of msd: ‖F_l(P, K)‖∞ < γ | 0.695664 | γ = 0.735460 | passes |
| γ_opt by LMIs, mixed sensitivity of lag | 0.508621 | 0.508636 (Riccati, bisection to 10⁻⁴) | 3.1e-5 |
| controller by LMIs, mixed sensitivity of lag: ‖F_l(P, K)‖∞ < γ | 0.518366 | γ = 0.559483 | passes |

### H2 control and the Kalman filter

| Computation | Result | Reference | Relative error or check |
|---|---|---|---|
| error covariance P of ẋ = −2x + 3(u + w), W = 0.5, V = 0.1 | 0.5000000000 | 0.5000000000 (closed form) | 0 |
| LQR gain K of the same plant, ρ = 0.2 | 4.377581983 | 4.377581983 (closed form) | 2.0e-16 |
| gains of Doyle's example, q = σ = 100 | 12.19803903, 12.19803903 | 12.19803903 = 2 + √104 | 2.2e-15 |
| margins of the LQR loop of twoLoad: gains [≤ 1/2, ∞), PM ≥ 60°, min ∣1 + L∣ ≥ 1 | [0.1496, ∞), 60.82°, 1.00000 | the guaranteed margins | passes |
| H2 norm² of the LQG loop of twoMotor (W = V = 0.01, ρ = 0.1) | 1.061548547 | 1.061548547 = tr(CᵀCP) + tr(XLVLᵀ) | 0 |
| closed-loop poles of twoMotor = those of A − BK and A − LC | 6 | the separation | passes |
| H2 norm² of the LQG loop of msd (W = V = 0.01, ρ = 0.1) | 0.002598349394 | 0.002598349394 = tr(CᵀCP) + tr(XLVLᵀ) | 1.7e-16 |
| closed-loop poles of msd = those of A − BK and A − LC | 4 | the separation | passes |
| H2 norm² of the LQG loop of lag (W = V = 0.01, ρ = 0.1) | 0.004297406942 | 0.004297406942 = tr(CᵀCP) + tr(XLVLᵀ) | 0 |
| closed-loop poles of lag = those of A − BK and A − LC | 2 | the separation | passes |

### Model reduction

| Computation | Result | Reference | Relative error or check |
|---|---|---|---|
| Hankel norm approximation of a fifth-order system, r = 1: ‖G − G_r‖_H | 0.1919280200 | 0.1919280200 = σ2 | 1.2e-13 |
| the same, ‖G − G_r‖∞ ≤ Σ_{i>r} σᵢ | 0.208646 | 0.269280 | passes |
| Hankel norm approximation of a fifth-order system, r = 2: ‖G − G_r‖_H | 0.03301989844 | 0.03301989844 = σ3 | 4.5e-14 |
| the same, ‖G − G_r‖∞ ≤ Σ_{i>r} σᵢ | 0.0353587 | 0.0773521 | passes |
| Hankel norm approximation of a fifth-order system, r = 3: ‖G − G_r‖_H | 0.02631819857 | 0.02631819857 = σ4 | 3.4e-15 |
| the same, ‖G − G_r‖∞ ≤ Σ_{i>r} σᵢ | 0.0263205 | 0.0443322 | passes |
| Hankel norm approximation of a fifth-order system, r = 4: ‖G − G_r‖_H | 0.01801403828 | 0.01801403828 = σ5 | 6.4e-14 |
| the same, ‖G − G_r‖∞ ≤ Σ_{i>r} σᵢ | 0.0180140 | 0.0180140 | passes |
| normalized coprime factors of (s + 2)/(s² − s + 3): max ∣|Ñ|² + |M̃|² − 1∣ on 200 frequencies | 1.1e-15 | 0 | passes |
| stability margin b(G, K) of G = 1/s, K = 1 | 0.7071067812 | 0.7071067812 = 1/√2 | 3.1e-16 |

### Sampled-data systems

| Computation | Result | Reference | Relative error or check |
|---|---|---|---|
| bilinear map z = (α + s)/(α − s) of the discretized (s + 3)/(s² + 0.8s + 4), h = 0.1, at ω = 3 | -0.3611876001 − 0.6907654457j | G_d(e^{jθ}) at the same point | 5.1e-16 |
| lifted norm of the same system, h = 0.5, N = 4 | 2.27210 | 2.27577 (H∞ norm) | 1.6e-3 |
| lifted norm of the same system, h = 0.5, N = 16 | 2.27554 | 2.27577 (H∞ norm) | 1.0e-4 |
| lifted norm of the same system, h = 0.5, N = 64 | 2.27576 | 2.27577 (H∞ norm) | 6.3e-6 |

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
