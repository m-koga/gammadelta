<!-- SPDX-License-Identifier: CC-BY-4.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# Numerical accuracy of GammaDelta's computing layer

The computing layer (`src/ts/030`–`039`) is compared with python-control 0.10.2 and slycot (the SLICOT library: `ab13dd` for the H∞ norm; `control.care` for the Riccati equation, `control.hsvd` for the Hankel singular values). The reference values are made by `npm run reference` (`tests/reference/make.py`) into `tests/reference/values.json`, which is committed; the tests (`tests/core.test.ts`, `tests/hinf.test.ts`) and this table (`npm run accuracy`) need no Python.

The systems: `siso` an unstable third-order system (its L∞ norm), `lowdamp` a resonance with ζ = 0.005, `biproper` a system with D ≠ 0, `mimo` a 2×2 system, `motor` and `load` the two-inertia system measured on the motor side and on the load side. σ(G(jω)) is compared at ω = 0.1, 1, 3, 10.

| System | n | ‖G‖∞ | rel. error | ‖G‖₂ rel. error | Hankel σ max rel. error | σ(G(jω)) max rel. error |
|---|---|---|---|---|---|---|
| siso | 3 | 3.7621948 | 1.2e-16 | — | — | 1.6e-16 |
| lowdamp | 2 | 100.00125 | 1.4e-16 | 1.3e-16 | 1.4e-16 | 3.3e-16 |
| biproper | 2 | 2.0332471 | 6.6e-11 | — | 2.1e-16 | 1.1e-15 |
| mimo | 3 | 1.3507307 | 3.3e-16 | — | 1.0e-15 | 1.9e-15 |
| motor | 3 | 33.920726 | 3.0e-10 | 5.6e-15 | 3.7e-14 | 9.5e-15 |
| load | 3 | 25.000000 | 3.3e-15 | 3.6e-15 | 2.3e-14 | 4.3e-15 |

| Synthesis | γ_opt | test at 0.99 γ_opt | test at 1.01 γ_opt | γ of K | ‖F_l(P, K)‖∞ |
|---|---|---|---|---|---|
| 1/(s+1)², W_S, W_u, W_T | 1.10736 | fails | passes | 1.21810 | 1.20876 |
| two-inertia, W_S, W_u, W_T | 0.323151 | fails | passes | 0.355466 | 0.352304 |

| Loop shaping | γ_min | γ of K | ‖[I; K](I + GK)⁻¹[I G]‖∞ |
|---|---|---|---|
| 10/(s² + 0.5s + 4) | 1.93313 | 2.12644 | 2.10254 |
| 2/(s + 1) | 1.17557 | 1.29313 | 1.27328 |

The H∞ synthesis is checked by what it must guarantee, not against another program: γ_opt found by bisection (relative accuracy 10⁻⁴) fails the test of existence a little below and passes a little above; the controller made for γ = 1.1 γ_opt stabilizes the loop and its closed loop has ‖F_l(P, K)‖∞ < γ. The loop-shaping controller gives a norm between γ_min and its γ. The H∞ norm is computed to the relative tolerance 10⁻⁹ (Bruinsma and Steinbuch), which is the error seen for `biproper` and `motor`.
