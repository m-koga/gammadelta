<!-- SPDX-License-Identifier: CC-BY-4.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# GammaDelta の計算の層の数値精度

計算の層（`src/ts/030`〜`039`）を python-control 0.10.2 と slycot（SLICOT ライブラリ。H∞ ノルムは `ab13dd`。リッカチ方程式は `control.care`，ハンケル特異値は `control.hsvd`）と比べた。参照値は `npm run reference`（`tests/reference/make.py`）で `tests/reference/values.json` に書き出してコミットしてある。テスト（`tests/core.test.ts`，`tests/hinf.test.ts`）とこの表（`npm run accuracy`）は Python を必要としない。

系：`siso` 不安定な 3 次系（L∞ ノルム），`lowdamp` ζ = 0.005 の共振，`biproper` D ≠ 0 の系，`mimo` 2×2 の系，`motor` と `load` モーター側と負荷側で速度を測る 2 慣性系。σ(G(jω)) は ω = 0.1, 1, 3, 10 で比べた。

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

H∞ 制御器の設計は，ほかのプログラムとではなく，保証すべき性質で確かめる：二分法（相対精度 10⁻⁴）で求めた γ_opt は，少し下では存在条件を満たさず，少し上では満たす。γ = 1.1 γ_opt で作った制御器は閉ループを安定にし，‖F_l(P, K)‖∞ < γ となる。ループ整形の制御器は γ_min と γ の間のノルムを与える。H∞ ノルムは相対許容誤差 10⁻⁹（Bruinsma–Steinbuch 法）で計算しており，`biproper` と `motor` の誤差はこれによる。
