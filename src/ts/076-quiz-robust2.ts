// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Self-check exercises of the second textbook =================
   The kinds of Hands-On Robust Control II, each solved by hand with small numbers and shown in the panel of its
   chapter (073-quiz-base.ts): the stability margin of an uncertain gain (the panel Structured singular value μ), an
   LMI of two variables (Linear matrix inequalities), the Kalman filter and the LQR of a first-order plant (H2 control
   and the Kalman filter, LQG and loop transfer recovery), and the zero-order hold of a controller and the gain limit
   of a sampled loop (Digital control). The others: 074-quiz-loops.ts, 075-quiz-design.ts. */
import type { QuizType } from './052-quiz-kinds.ts';
import { enteredTf, gainController, lagController, line, pick, type QuizDef } from './073-quiz-base.ts';

// the values of a problem
const x = (p: { x: Record<string, number> }) => p.x,
  DEG = 180 / Math.PI;

// T: G(s) = k/({T}s + 1) with k = {k0}(1 + {r}δ), |δ| ≤ 1 (an uncertainty of ±{p}%), and the controller u = −{kp}y.
// T: Find the stability margin k_m of the real parameter (the largest scaling of the box for which every loop is stable) and the gain k at which the loop becomes unstable.
// T: Stability margin k_m
// T: Gain k at the boundary
// T: The closed-loop pole is s = −(1 + {kp}k)/{T}: the loop is stable while 1 + {kp}k > 0, that is k > −1/{kp} = {kc}.
// T: k = {k0}(1 + {r}δ) reaches {kc} at δ = −(1 + 1/({kp}·{k0}))/{r} = −{km}.
// T: The pole crosses the imaginary axis at s = 0 (ω = 0): k_m = {km}, so every plant of the box (k_m > 1) has a stable loop.
const mukm: QuizDef = {
  seed: 1597334677,
  make: r => {
    const k0 = pick(r, [1, 2, 4]),
      T = pick(r, [0.5, 1, 2]),
      kp = pick(r, [0.5, 1, 2, 4]),
      p = pick(r, [20, 25, 40, 50]);
    return {
      lines: [
        line(
          'G(s) = k/({T}s + 1) with k = {k0}(1 + {r}δ), |δ| ≤ 1 (an uncertainty of ±{p}%), and the controller u = −{kp}y.',
          {
            T,
            k0,
            r: p / 100,
            p,
            kp,
          },
        ),
      ],
      x: { k0, T, kp, p },
    };
  },
  ask: 'Find the stability margin k_m of the real parameter (the largest scaling of the box for which every loop is stable) and the gain k at which the loop becomes unstable.',
  answers: p => {
    const { k0, kp, p: pct } = x(p);
    return [
      { label: 'Stability margin k_m', v: (100 / pct) * (1 + 1 / (kp * k0)), rel: 0.01 },
      { label: 'Gain k at the boundary', v: -1 / kp, abs: 0.001, rel: 0.01 },
    ];
  },
  steps: p => {
    const { k0, T, kp, p: pct } = x(p),
      r = pct / 100,
      km = (1 + 1 / (kp * k0)) / r;
    return [
      line(
        'The closed-loop pole is s = −(1 + {kp}k)/{T}: the loop is stable while 1 + {kp}k > 0, that is k > −1/{kp} = {kc}.',
        {
          kp,
          T,
          kc: -1 / kp,
        },
      ),
      line('k = {k0}(1 + {r}δ) reaches {kc} at δ = −(1 + 1/({kp}·{k0}))/{r} = −{km}.', { k0, r, kc: -1 / kp, kp, km }),
      line(
        'The pole crosses the imaginary axis at s = 0 (ω = 0): k_m = {km}, so every plant of the box (k_m > 1) has a stable loop.',
        { km },
      ),
    ];
  },
  use: (p, st) => {
    const { k0, T, kp, p: pct } = x(p);
    st.plant = 'lag';
    st.p.lag = { K: k0, T };
    gainController(st, kp);
    st.upar.pct.lag = { K: pct, T: 0 };
    st.tEnd = 5 * T;
  },
  panel: 'mu',
  also: ['ulft'],
};

// T: Minimize {c1}x₁ + {c2}x₂ subject to F(x) = [[x₁, 1], [1, x₂]] ⪰ 0.
// T: Find the optimal x₁ and x₂ and the optimal cost.
// T: Optimal x₁
// T: Optimal x₂
// T: Optimal cost
// T: F(x) ⪰ 0 holds when x₁ ≥ 0, x₂ ≥ 0 and det F = x₁x₂ − 1 ≥ 0 (the Schur complement x₂ − 1/x₁ ≥ 0).
// T: At the optimum x₁x₂ = 1: minimize {c1}x₁ + {c2}/x₁, whose derivative {c1} − {c2}/x₁² vanishes at x₁ = √({c2}/{c1}) = {x1}.
// T: x₂ = 1/x₁ = {x2}, and the cost is 2√({c1}·{c2}) = {cost}.
const lmischur: QuizDef = {
  seed: 3432918353,
  make: r => {
    const c1 = pick(r, [1, 2, 3, 4]),
      c2 = pick(r, [1, 2, 3, 4, 6]);
    return {
      lines: [line('Minimize {c1}x₁ + {c2}x₂ subject to F(x) = [[x₁, 1], [1, x₂]] ⪰ 0.', { c1, c2 })],
      x: { c1, c2 },
    };
  },
  ask: 'Find the optimal x₁ and x₂ and the optimal cost.',
  answers: p => {
    const { c1, c2 } = x(p);
    return [
      { label: 'Optimal x₁', v: Math.sqrt(c2 / c1), rel: 0.01 },
      { label: 'Optimal x₂', v: Math.sqrt(c1 / c2), rel: 0.01 },
      { label: 'Optimal cost', v: 2 * Math.sqrt(c1 * c2), rel: 0.01 },
    ];
  },
  steps: p => {
    const { c1, c2 } = x(p);
    return [
      line('F(x) ⪰ 0 holds when x₁ ≥ 0, x₂ ≥ 0 and det F = x₁x₂ − 1 ≥ 0 (the Schur complement x₂ − 1/x₁ ≥ 0).'),
      line(
        'At the optimum x₁x₂ = 1: minimize {c1}x₁ + {c2}/x₁, whose derivative {c1} − {c2}/x₁² vanishes at x₁ = √({c2}/{c1}) = {x1}.',
        { c1, c2, x1: Math.sqrt(c2 / c1) },
      ),
      line('x₂ = 1/x₁ = {x2}, and the cost is 2√({c1}·{c2}) = {cost}.', {
        x2: Math.sqrt(c1 / c2),
        c1,
        c2,
        cost: 2 * Math.sqrt(c1 * c2),
      }),
    ];
  },
  use: (p, st) => {
    st.lmi = { ...st.lmi, ex: 'schur', c: [x(p).c1, x(p).c2], range: [0, 4, 0, 4] };
  },
  panel: 'lmi',
};

// T: G(s) = 1/(s + {a}): ẋ = −{a}x + u + w, y = x + v, with white noises w and v of intensities W = {W} and V = {V}.
// T: Find the variance P of the estimation error, the Kalman gain L and the pole of the filter.
// T: Variance P of the error
// T: Kalman gain L
// T: Pole of the filter
// T: The Riccati equation of the filter: 0 = −2·{a}P + W − P²/V (A = −{a}, B = C = 1).
// T: Its positive root: P = V(−{a} + √({a}² + W/V)) = {P}.
// T: L = P/V = {L}, and the pole of the filter is −{a} − L = −√({a}² + W/V) = {pole}.
const kalman1: QuizDef = {
  seed: 2654435789,
  make: r => {
    const a = pick(r, [1, 2, 3]),
      W = pick(r, [1, 2, 4, 8]),
      V = pick(r, [0.25, 0.5, 1]);
    return {
      lines: [
        line(
          'G(s) = 1/(s + {a}): ẋ = −{a}x + u + w, y = x + v, with white noises w and v of intensities W = {W} and V = {V}.',
          {
            a,
            W,
            V,
          },
        ),
      ],
      x: { a, W, V },
    };
  },
  ask: 'Find the variance P of the estimation error, the Kalman gain L and the pole of the filter.',
  answers: p => {
    const { a, W, V } = x(p),
      s = Math.sqrt(a * a + W / V);
    return [
      { label: 'Variance P of the error', v: V * (s - a), rel: 0.01 },
      { label: 'Kalman gain L', v: s - a, rel: 0.01 },
      { label: 'Pole of the filter', v: -s, rel: 0.01 },
    ];
  },
  steps: p => {
    const { a, W, V } = x(p),
      s = Math.sqrt(a * a + W / V);
    return [
      line('The Riccati equation of the filter: 0 = −2·{a}P + W − P²/V (A = −{a}, B = C = 1).', { a }),
      line('Its positive root: P = V(−{a} + √({a}² + W/V)) = {P}.', { a, P: V * (s - a) }),
      line('L = P/V = {L}, and the pole of the filter is −{a} − L = −√({a}² + W/V) = {pole}.', {
        L: s - a,
        a,
        pole: -s,
      }),
    ];
  },
  use: (p, st) => {
    const { a, W, V } = x(p);
    enteredTf(st, `1/(s + ${a})`);
    st.h2kf = { ...st.h2kf, W, V, loop: 'est' };
  },
  panel: 'h2kf',
};

// T: G(s) = 1/(s + {a}) (ẋ = −{a}x + u, y = x) with the LQR of J = ∫(y² + ρ²u²)dt, ρ = {rho}.
// T: Find the gain K of the LQR (u = −Kx), the closed-loop pole and the phase margin of the LQR loop K(sI − A)⁻¹B.
// T: LQR gain K
// T: Closed-loop pole
// T: Phase margin of the LQR loop (deg)
// T: The Riccati equation: 0 = −2·{a}X + 1 − X²/ρ², so X = ρ²(−{a} + √({a}² + 1/ρ²)) = {X}.
// T: K = X/ρ² = {K}, and the closed-loop pole is −{a} − K = −√({a}² + 1/ρ²) = {pole}.
// T: The loop L(s) = {K}/(s + {a}) crosses |L| = 1 at ω_c = √(K² − {a}²) = {wc} rad/s, where its phase is −arctan(ω_c/{a}): the phase margin is 180° − arctan({wc}/{a}) = {pm}° (at least 60°, as for every LQR).
const lqr1: QuizDef = {
  seed: 1103515245,
  make: r => {
    const a = pick(r, [1, 2]),
      rho = pick(r, [0.1, 0.2, 0.25]);
    return {
      lines: [
        line('G(s) = 1/(s + {a}) (ẋ = −{a}x + u, y = x) with the LQR of J = ∫(y² + ρ²u²)dt, ρ = {rho}.', { a, rho }),
      ],
      x: { a, rho },
    };
  },
  ask: 'Find the gain K of the LQR (u = −Kx), the closed-loop pole and the phase margin of the LQR loop K(sI − A)⁻¹B.',
  answers: p => {
    const { a, rho } = x(p),
      s = Math.sqrt(a * a + 1 / rho ** 2),
      K = s - a;
    return [
      { label: 'LQR gain K', v: K, rel: 0.01 },
      { label: 'Closed-loop pole', v: -s, rel: 0.01 },
      { label: 'Phase margin of the LQR loop (deg)', v: 180 - Math.atan(Math.sqrt(K * K - a * a) / a) * DEG, abs: 0.5 },
    ];
  },
  steps: p => {
    const { a, rho } = x(p),
      s = Math.sqrt(a * a + 1 / rho ** 2),
      K = s - a,
      wc = Math.sqrt(K * K - a * a);
    return [
      line('The Riccati equation: 0 = −2·{a}X + 1 − X²/ρ², so X = ρ²(−{a} + √({a}² + 1/ρ²)) = {X}.', {
        a,
        X: rho * rho * K,
      }),
      line('K = X/ρ² = {K}, and the closed-loop pole is −{a} − K = −√({a}² + 1/ρ²) = {pole}.', { K, a, pole: -s }),
      line(
        'The loop L(s) = {K}/(s + {a}) crosses |L| = 1 at ω_c = √(K² − {a}²) = {wc} rad/s, where its phase is −arctan(ω_c/{a}): the phase margin is 180° − arctan({wc}/{a}) = {pm}° (at least 60°, as for every LQR).',
        { K, a, wc, pm: 180 - Math.atan(wc / a) * DEG },
      ),
    ];
  },
  use: (p, st) => {
    const { a, rho } = x(p);
    enteredTf(st, `1/(s + ${a})`);
    st.h2kf = { ...st.h2kf, rho, loop: 'lqg' };
    st.lqg = { ...st.lqg, rho, q: [0] };
  },
  panel: 'lqg',
  also: ['h2kf'],
};

// T: The controller K(s) = {g}/(s + {a}) is discretized with a zero-order hold at its input, with the sampling period T = {T} s.
// T: Find the pole of K(z) and the coefficient b of K(z) = b/(z − pole).
// T: Coefficient b
// T: Over one period, ẋ = −{a}x + {g}u with u held gives x(k + 1) = e^(−{a}T)x(k) + ({g}/{a})(1 − e^(−{a}T))u(k).
// T: The pole of K(z) is e^(−{a}T) = {pole}: the image of s = −{a} by z = e^(sT).
// T: b = ({g}/{a})(1 − e^(−{a}T)) = {b}, so that K(1) = b/(1 − pole) = {g}/{a}: the hold keeps the DC gain too.
const zoh: QuizDef = {
  seed: 22695477,
  make: r => {
    const a = pick(r, [1, 2, 5, 10]),
      g = pick(r, [1, 2, 5, 10, 20]),
      Ts = pick(r, [0.01, 0.05, 0.1, 0.2]);
    return {
      lines: [
        line(
          'The controller K(s) = {g}/(s + {a}) is discretized with a zero-order hold at its input, with the sampling period T = {T} s.',
          { g, a, T: Ts },
        ),
      ],
      x: { a, g, Ts },
    };
  },
  ask: 'Find the pole of K(z) and the coefficient b of K(z) = b/(z − pole).',
  answers: p => {
    const { a, g, Ts } = x(p),
      e = Math.exp(-a * Ts);
    return [
      { label: 'Pole of K(z)', v: e, abs: 0.001, rel: 0.005 },
      { label: 'Coefficient b', v: (g / a) * (1 - e), rel: 0.01 },
    ];
  },
  steps: p => {
    const { a, g, Ts } = x(p),
      e = Math.exp(-a * Ts);
    return [
      line(
        'Over one period, ẋ = −{a}x + {g}u with u held gives x(k + 1) = e^(−{a}T)x(k) + ({g}/{a})(1 − e^(−{a}T))u(k).',
        { a, g },
      ),
      line('The pole of K(z) is e^(−{a}T) = {pole}: the image of s = −{a} by z = e^(sT).', { a, pole: e }),
      line(
        'b = ({g}/{a})(1 − e^(−{a}T)) = {b}, so that K(1) = b/(1 − pole) = {g}/{a}: the hold keeps the DC gain too.',
        {
          g,
          a,
          b: (g / a) * (1 - e),
        },
      ),
    ];
  },
  use: (p, st) => {
    lagController(st, x(p).g, x(p).a);
    st.disc = { Ts: x(p).Ts, method: 'zoh' };
  },
  panel: 'disc',
};

// T: The plant G(s) = 1/(s + {a}) is held by a zero-order hold and sampled with the period T = {T} s; the controller is the constant gain u(k) = −{k}y(k).
// T: Find the pole of the sampled loop and the largest gain k_max for which it is stable.
// T: Pole of the sampled loop
// T: Largest gain k_max
// T: The held plant: y(k + 1) = e^(−{a}T)y(k) + ((1 − e^(−{a}T))/{a})u(k), with e^(−{a}T) = {e}.
// T: With u(k) = −{k}y(k) the pole of the loop is z = {e} − {k}(1 − {e})/{a} = {z}.
// T: The loop is stable while |z| < 1: z > −1 gives k < {a}(1 + {e})/(1 − {e}) = {kmax}.
// T: Here |z| = {rho} < 1: the sampled loop is stable.
// T: Here |z| = {rho} ≥ 1: the sampled loop is unstable, though the continuous loop is stable for every k > 0.
const sdgain: QuizDef = {
  seed: 1664525,
  make: r => {
    const a = pick(r, [1, 2]),
      Ts = pick(r, [0.1, 0.2, 0.5]),
      k = pick(r, [1, 2, 5, 10, 20, 40]);
    return {
      lines: [
        line(
          'The plant G(s) = 1/(s + {a}) is held by a zero-order hold and sampled with the period T = {T} s; the controller is the constant gain u(k) = −{k}y(k).',
          { a, T: Ts, k },
        ),
      ],
      x: { a, Ts, k },
    };
  },
  ask: 'Find the pole of the sampled loop and the largest gain k_max for which it is stable.',
  answers: p => {
    const { a, Ts, k } = x(p),
      e = Math.exp(-a * Ts);
    return [
      { label: 'Pole of the sampled loop', v: e - (k * (1 - e)) / a, abs: 0.001, rel: 0.01 },
      { label: 'Largest gain k_max', v: (a * (1 + e)) / (1 - e), rel: 0.01 },
    ];
  },
  steps: p => {
    const { a, Ts, k } = x(p),
      e = Math.exp(-a * Ts),
      z = e - (k * (1 - e)) / a;
    return [
      line('The held plant: y(k + 1) = e^(−{a}T)y(k) + ((1 − e^(−{a}T))/{a})u(k), with e^(−{a}T) = {e}.', { a, e }),
      line('With u(k) = −{k}y(k) the pole of the loop is z = {e} − {k}(1 − {e})/{a} = {z}.', { e, k, a, z }),
      line('The loop is stable while |z| < 1: z > −1 gives k < {a}(1 + {e})/(1 − {e}) = {kmax}.', {
        a,
        e,
        kmax: (a * (1 + e)) / (1 - e),
      }),
      Math.abs(z) < 1
        ? line('Here |z| = {rho} < 1: the sampled loop is stable.', { rho: Math.abs(z) })
        : line(
            'Here |z| = {rho} ≥ 1: the sampled loop is unstable, though the continuous loop is stable for every k > 0.',
            { rho: Math.abs(z) },
          ),
    ];
  },
  use: (p, st) => {
    enteredTf(st, `1/(s + ${x(p).a})`);
    gainController(st, x(p).k);
    st.disc = { Ts: x(p).Ts, method: 'zoh' };
    st.tEnd = 2;
  },
  panel: 'disc',
};

/** The kinds of the second textbook */
export const ROBUST2_QUIZZES: Partial<Record<QuizType, QuizDef>> = { mukm, lmischur, kalman1, lqr1, zoh, sdgain };
