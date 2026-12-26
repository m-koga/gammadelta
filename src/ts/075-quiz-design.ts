// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Self-check exercises: Kharitonov, the limits, several loops, weights, reduction and sampling =====
   The kinds of the later chapters of the textbook (5 to 14), each with its problem, answers, steps and the settings
   that show it in the simulator (073-quiz-base.ts). The others: 074-quiz-loops.ts. */
import { T } from './020-i18n.ts';
import type { QuizType } from './052-quiz-kinds.ts';
import {
  enteredTf,
  gainController,
  int,
  lagController,
  line,
  pick,
  type QuizDef,
  type QuizProblem,
} from './073-quiz-base.ts';

const x = (p: QuizProblem) => p.x;
const yes = (b: boolean) => (b ? T('yes') : T('no'));

// the four Kharitonov polynomials of a₀ + a₁s + a₂s² + s³ (coefficients from a₀ up), and whether each is stable
// (a cubic with positive coefficients is stable when a₂a₁ > a₀)
function kharitonovCubic(lo: number[], hi: number[]) {
  const polys = [
    [lo[0], lo[1], hi[2], 1],
    [hi[0], hi[1], lo[2], 1],
    [hi[0], lo[1], lo[2], 1],
    [lo[0], hi[1], hi[2], 1],
  ];
  return polys.map(a => ({ a, d: a[2] * a[1] - a[0], stable: a.every(c => c > 0) && a[2] * a[1] > a[0] }));
}
// a polynomial a₀ + a₁s + a₂s² + s³ as text
const cubic = (a: number[]) => `s³ + ${a[2]}s² + ${a[1]}s + ${a[0]}`;

// T: The interval polynomial p(s) = s³ + a₂s² + a₁s + a₀ with {l2} ≤ a₂ ≤ {h2}, {l1} ≤ a₁ ≤ {h1} and {l0} ≤ a₀ ≤ {h0}.
// T: Find how many of the four Kharitonov polynomials are stable, and whether every polynomial of the family is stable (1: yes, 0: no).
// T: Stable Kharitonov polynomials
// T: Every polynomial stable (1: yes, 0: no)
// T: The four Kharitonov polynomials take the bounds of a₀, a₁, a₂ in the patterns (−, −, +), (+, +, −), (+, −, −) and (−, +, +).
// T: {p}: a₂a₁ − a₀ = {d}, {verdict}.
// T: stable
// T: not stable
// T: A cubic with positive coefficients is stable when a₂a₁ > a₀ (Routh–Hurwitz). By Kharitonov's theorem every polynomial of the family is stable when the four are: here {verdict}.
const kharitonov: QuizDef = {
  seed: 1103515245,
  make: r => {
    const l = [int(r, 1, 6), int(r, 1, 6), int(r, 1, 6)],
      h = l.map(v => v + int(r, 0, 4));
    return {
      lines: [
        line(
          'The interval polynomial p(s) = s³ + a₂s² + a₁s + a₀ with {l2} ≤ a₂ ≤ {h2}, {l1} ≤ a₁ ≤ {h1} and {l0} ≤ a₀ ≤ {h0}.',
          { l0: l[0], h0: h[0], l1: l[1], h1: h[1], l2: l[2], h2: h[2] },
        ),
      ],
      x: { l0: l[0], l1: l[1], l2: l[2], h0: h[0], h1: h[1], h2: h[2] },
    };
  },
  ask: 'Find how many of the four Kharitonov polynomials are stable, and whether every polynomial of the family is stable (1: yes, 0: no).',
  answers: p => {
    const k = kharitonovCubic([x(p).l0, x(p).l1, x(p).l2], [x(p).h0, x(p).h1, x(p).h2]),
      n = k.filter(q => q.stable).length;
    return [
      { label: 'Stable Kharitonov polynomials', v: n, abs: 0 },
      { label: 'Every polynomial stable (1: yes, 0: no)', v: n === 4 ? 1 : 0, abs: 0 },
    ];
  },
  steps: p => {
    const k = kharitonovCubic([x(p).l0, x(p).l1, x(p).l2], [x(p).h0, x(p).h1, x(p).h2]);
    return [
      line(
        'The four Kharitonov polynomials take the bounds of a₀, a₁, a₂ in the patterns (−, −, +), (+, +, −), (+, −, −) and (−, +, +).',
      ),
      ...k.map(q =>
        line('{p}: a₂a₁ − a₀ = {d}, {verdict}.', {
          p: cubic(q.a),
          d: q.d,
          verdict: T(q.stable ? 'stable' : 'not stable'),
        }),
      ),
      line(
        "A cubic with positive coefficients is stable when a₂a₁ > a₀ (Routh–Hurwitz). By Kharitonov's theorem every polynomial of the family is stable when the four are: here {verdict}.",
        { verdict: yes(k.every(q => q.stable)) },
      ),
    ];
  },
  use: (p, st) => {
    const { l0, l1, l2, h0, h1, h2 } = x(p);
    st.kh = { lo: [l0, l1, l2, 1], hi: [h0, h1, h2, 1], wmax: 3 };
  },
  panel: 'interval',
};

// T: G(s) = 1/((s − {p})(s + {a})), K = {k} (a constant gain).
// T: Find the smallest gain K for which the loop is stable, and the value of Bode's sensitivity integral ∫₀^∞ ln|S(jω)| dω.
// T: Smallest stable gain
// T: ∫ ln|S| dω
// T: The closed-loop characteristic polynomial is (s − {p})(s + {a}) + K = s² + {am}s + (K − {pa}): stable when K > {pa}.
// T: L has two more poles than zeros, and one unstable pole p = {p}: ∫₀^∞ ln|S(jω)| dω = π·{p} = {int}.
// T: The area where |S| > 1 exceeds the area where |S| < 1: an unstable pole costs sensitivity.
const bode: QuizDef = {
  seed: 1664525,
  make: r => {
    const p = pick(r, [1, 2]),
      a = p + int(r, 1, 4),
      k = p * a + int(r, 1, 10);
    return { lines: [line('G(s) = 1/((s − {p})(s + {a})), K = {k} (a constant gain).', { p, a, k })], x: { p, a, k } };
  },
  ask: "Find the smallest gain K for which the loop is stable, and the value of Bode's sensitivity integral ∫₀^∞ ln|S(jω)| dω.",
  answers: p => [
    { label: 'Smallest stable gain', v: x(p).p * x(p).a, rel: 0.01 },
    { label: '∫ ln|S| dω', v: Math.PI * x(p).p, rel: 0.01 },
  ],
  steps: p => {
    const { p: pole, a } = x(p);
    return [
      line(
        'The closed-loop characteristic polynomial is (s − {p})(s + {a}) + K = s² + {am}s + (K − {pa}): stable when K > {pa}.',
        {
          p: pole,
          a,
          am: a - pole,
          pa: pole * a,
        },
      ),
      line('L has two more poles than zeros, and one unstable pole p = {p}: ∫₀^∞ ln|S(jω)| dω = π·{p} = {int}.', {
        p: pole,
        int: Math.PI * pole,
      }),
      line('The area where |S| > 1 exceeds the area where |S| < 1: an unstable pole costs sensitivity.'),
    ];
  },
  use: (p, st) => {
    enteredTf(st, `1/((s - ${x(p).p})(s + ${x(p).a}))`);
    gainController(st, x(p).k);
    st.tEnd = 6;
  },
  panel: 'perf',
};

// T: G(s) = ({z} − s)/(s + 1), with an unstable zero at z = {z}, and the weight W_S(s) = ω_B/(Ms + Aω_B) with ω_B = {wb}, M = {M}, A = {A}.
// T: Find the lower bound |W_S(z)| of ‖W_S S‖∞ for every stabilizing controller, and the largest ω_B for which ‖W_S S‖∞ < 1 is not excluded by it.
// T: Lower bound of ‖W_S S‖∞
// T: Largest ω_B
// T: At an unstable zero L(z) = 0, so S(z) = 1 for every controller that keeps the loop stable.
// T: By the maximum modulus theorem ‖W_S S‖∞ ≥ |W_S(z)S(z)| = |W_S(z)| = {wb}/({M}·{z} + {A}·{wb}) = {bound}.
// T: |W_S(z)| < 1 asks for ω_B < Mz/(1 − A) = {wmax}: a slow unstable zero limits the bandwidth.
const rhpzero: QuizDef = {
  seed: 22695477,
  make: r => {
    const z = pick(r, [1, 2, 4, 5, 10]),
      wb = pick(r, [0.5, 1, 2, 5, 10, 20]),
      M = pick(r, [1.5, 2]),
      A = pick(r, [0.01, 0.05]);
    return {
      lines: [
        line(
          'G(s) = ({z} − s)/(s + 1), with an unstable zero at z = {z}, and the weight W_S(s) = ω_B/(Ms + Aω_B) with ω_B = {wb}, M = {M}, A = {A}.',
          { z, wb, M, A },
        ),
      ],
      x: { z, wb, M, A },
    };
  },
  ask: 'Find the lower bound |W_S(z)| of ‖W_S S‖∞ for every stabilizing controller, and the largest ω_B for which ‖W_S S‖∞ < 1 is not excluded by it.',
  answers: p => {
    const { z, wb, M, A } = x(p);
    return [
      { label: 'Lower bound of ‖W_S S‖∞', v: wb / (M * z + A * wb), rel: 0.01 },
      { label: 'Largest ω_B', v: (M * z) / (1 - A), rel: 0.01 },
    ];
  },
  steps: p => {
    const { z, wb, M, A } = x(p);
    return [
      line('At an unstable zero L(z) = 0, so S(z) = 1 for every controller that keeps the loop stable.'),
      line('By the maximum modulus theorem ‖W_S S‖∞ ≥ |W_S(z)S(z)| = |W_S(z)| = {wb}/({M}·{z} + {A}·{wb}) = {bound}.', {
        wb,
        M,
        z,
        A,
        bound: wb / (M * z + A * wb),
      }),
      line('|W_S(z)| < 1 asks for ω_B < Mz/(1 − A) = {wmax}: a slow unstable zero limits the bandwidth.', {
        wmax: (M * z) / (1 - A),
      }),
    ];
  },
  use: (p, st) => {
    const { z, wb, M, A } = x(p);
    enteredTf(st, `(${z} - s)/(s + 1)`);
    st.w = { ...st.w, wb, M, A };
  },
  panel: 'perf',
};

// the element λ₁₁ of the relative gain array of a 2 × 2 matrix
const rga11 = (g: number[]) => 1 / (1 - (g[1] * g[2]) / (g[0] * g[3]));

// T: The DC gain matrix G(0) = [{g11} {g12}; {g21} {g22}] of a plant with two inputs and two outputs.
// T: Find the elements λ₁₁ and λ₁₂ of the relative gain array Λ of G(0), and the pairing with less interaction (1: u₁ to y₁ and u₂ to y₂; 2: u₁ to y₂ and u₂ to y₁).
// T: λ₁₁
// T: λ₁₂
// T: Pairing (1 or 2)
// T: λ₁₁ = 1/(1 − g₁₂g₂₁/(g₁₁g₂₂)) = 1/(1 − ({g12})({g21})/(({g11})({g22}))) = {l11}.
// T: Each row and each column of Λ adds up to 1: λ₁₂ = 1 − λ₁₁ = {l12}.
// T: Pair the inputs and outputs whose λ is closer to 1: pairing {pair}.
const rga: QuizDef = {
  seed: 3735928559,
  make: r => {
    for (;;) {
      const g = [int(r, 1, 4), int(r, -3, 3), int(r, -3, 3), int(r, 1, 4)];
      if (g[1] !== 0 && g[2] !== 0 && g[0] * g[3] !== g[1] * g[2] && Math.abs(rga11(g) - 0.5) > 0.05)
        return {
          lines: [
            line('The DC gain matrix G(0) = [{g11} {g12}; {g21} {g22}] of a plant with two inputs and two outputs.', {
              g11: g[0],
              g12: g[1],
              g21: g[2],
              g22: g[3],
            }),
          ],
          x: { g11: g[0], g12: g[1], g21: g[2], g22: g[3] },
        };
    }
  },
  ask: 'Find the elements λ₁₁ and λ₁₂ of the relative gain array Λ of G(0), and the pairing with less interaction (1: u₁ to y₁ and u₂ to y₂; 2: u₁ to y₂ and u₂ to y₁).',
  answers: p => {
    const l = rga11([x(p).g11, x(p).g12, x(p).g21, x(p).g22]);
    return [
      { label: 'λ₁₁', v: l, abs: 0.001, rel: 0.01 },
      { label: 'λ₁₂', v: 1 - l, abs: 0.001, rel: 0.01 },
      { label: 'Pairing (1 or 2)', v: l > 0.5 ? 1 : 2, abs: 0 },
    ];
  },
  steps: p => {
    const { g11, g12, g21, g22 } = x(p),
      l = rga11([g11, g12, g21, g22]);
    return [
      line('λ₁₁ = 1/(1 − g₁₂g₂₁/(g₁₁g₂₂)) = 1/(1 − ({g12})({g21})/(({g11})({g22}))) = {l11}.', {
        g11,
        g12,
        g21,
        g22,
        l11: l,
      }),
      line('Each row and each column of Λ adds up to 1: λ₁₂ = 1 − λ₁₁ = {l12}.', { l12: 1 - l }),
      line('Pair the inputs and outputs whose λ is closer to 1: pairing {pair}.', { pair: l > 0.5 ? 1 : 2 }),
    ];
  },
  use: (p, st) => {
    const { g11, g12, g21, g22 } = x(p);
    enteredTf(st, `[${g11}/(s + 1), ${g12}/(s + 1); ${g21}/(s + 1), ${g22}/(s + 1)]`);
    gainController(st, 0);
    st.norm = { ...st.norm, sys: 'G', w0: 0.001 };
  },
  panel: 'norms',
};

// T: The weight of the sensitivity W_S(s) = ω_B/(Ms + Aω_B) with ω_B = {wb}, M = {M} and A = {A}; ‖W_S S‖∞ < 1 asks for |S(jω)| < 1/|W_S(jω)|.
// T: Find the bound of |S| at low frequencies, the frequency where the bound 1/|W_S| reaches 1, and the bound 1/|W_S(jω₀)| at ω₀ = {w0} rad/s.
// T: Bound of |S| at low frequencies
// T: Frequency where 1/|W_S| = 1 (rad/s)
// T: Bound of |S| at ω₀
// T: 1/|W_S(jω)| = √(M²ω² + A²ω_B²)/ω_B: at ω = 0 it is A = {A}.
// T: It reaches 1 where M²ω² + A²ω_B² = ω_B²: ω = ω_B√(1 − A²)/M = {w1} rad/s.
// T: At ω₀ = {w0}: √({M}²·{w0}² + {A}²·{wb}²)/{wb} = {b0}.
const ws: QuizDef = {
  seed: 1013904223,
  make: r => {
    const wb = pick(r, [1, 2, 5, 10]),
      M = pick(r, [1.5, 2, 3]),
      A = pick(r, [0.01, 0.05, 0.1]),
      w0 = (wb / M) * pick(r, [0.2, 0.5, 2]);
    return {
      lines: [
        line(
          'The weight of the sensitivity W_S(s) = ω_B/(Ms + Aω_B) with ω_B = {wb}, M = {M} and A = {A}; ‖W_S S‖∞ < 1 asks for |S(jω)| < 1/|W_S(jω)|.',
          { wb, M, A },
        ),
      ],
      x: { wb, M, A, w0 },
    };
  },
  ask: 'Find the bound of |S| at low frequencies, the frequency where the bound 1/|W_S| reaches 1, and the bound 1/|W_S(jω₀)| at ω₀ = {w0} rad/s.',
  answers: p => {
    const { wb, M, A, w0 } = x(p);
    return [
      { label: 'Bound of |S| at low frequencies', v: A, abs: 1e-4, rel: 0.01 },
      { label: 'Frequency where 1/|W_S| = 1 (rad/s)', v: (wb * Math.sqrt(1 - A * A)) / M, rel: 0.01 },
      { label: 'Bound of |S| at ω₀', v: Math.sqrt(M * M * w0 * w0 + A * A * wb * wb) / wb, rel: 0.01 },
    ];
  },
  steps: p => {
    const { wb, M, A, w0 } = x(p);
    return [
      line('1/|W_S(jω)| = √(M²ω² + A²ω_B²)/ω_B: at ω = 0 it is A = {A}.', { A }),
      line('It reaches 1 where M²ω² + A²ω_B² = ω_B²: ω = ω_B√(1 − A²)/M = {w1} rad/s.', {
        w1: (wb * Math.sqrt(1 - A * A)) / M,
      }),
      line('At ω₀ = {w0}: √({M}²·{w0}² + {A}²·{wb}²)/{wb} = {b0}.', {
        w0,
        M,
        A,
        wb,
        b0: Math.sqrt(M * M * w0 * w0 + A * A * wb * wb) / wb,
      }),
    ];
  },
  use: (p, st) => {
    st.w = { ...st.w, wb: x(p).wb, M: x(p).M, A: x(p).A };
  },
  panel: 'sens',
};

// T: The controller K(s) = {g}/(s + {a}), realized as ẋ = −{a}x + bu, y = cx with bc = {g}.
// T: Find its Hankel singular value σ₁ and the bound 2σ₁ of the error ‖K − K_r‖∞ when it is truncated to order 0.
// T: σ₁
// T: Bound 2σ₁
// T: The controllability and observability Gramians solve −2·{a}P + b² = 0 and −2·{a}Q + c² = 0: P = b²/(2·{a}), Q = c²/(2·{a}).
// T: σ₁ = √(PQ) = |bc|/(2·{a}) = {g}/{a2} = {s1}, whatever b and c are.
// T: The bound 2σ₁ = {b} equals ‖K‖∞ = {g}/{a}: truncating the whole controller leaves nothing.
const hankel: QuizDef = {
  seed: 1566083941,
  make: r => {
    const a = int(r, 1, 10),
      g = int(r, 1, 20);
    return {
      lines: [line('The controller K(s) = {g}/(s + {a}), realized as ẋ = −{a}x + bu, y = cx with bc = {g}.', { g, a })],
      x: { a, g },
    };
  },
  ask: 'Find its Hankel singular value σ₁ and the bound 2σ₁ of the error ‖K − K_r‖∞ when it is truncated to order 0.',
  answers: p => [
    { label: 'σ₁', v: x(p).g / (2 * x(p).a), rel: 0.01 },
    { label: 'Bound 2σ₁', v: x(p).g / x(p).a, rel: 0.01 },
  ],
  steps: p => {
    const { a, g } = x(p);
    return [
      line(
        'The controllability and observability Gramians solve −2·{a}P + b² = 0 and −2·{a}Q + c² = 0: P = b²/(2·{a}), Q = c²/(2·{a}).',
        { a },
      ),
      line('σ₁ = √(PQ) = |bc|/(2·{a}) = {g}/{a2} = {s1}, whatever b and c are.', { a, g, a2: 2 * a, s1: g / (2 * a) }),
      line('The bound 2σ₁ = {b} equals ‖K‖∞ = {g}/{a}: truncating the whole controller leaves nothing.', {
        b: g / a,
        g,
        a,
      }),
    ];
  },
  use: (p, st) => {
    lagController(st, x(p).g, x(p).a);
  },
  panel: 'red',
};

// T: The controller K(s) = {g}/(s + {a}) is discretized by Tustin's method s = (2/T)(z − 1)/(z + 1) with the sampling period T = {T} s.
// T: Find the pole of K(z) and its DC gain K(z = 1).
// T: Pole of K(z)
// T: DC gain K(1)
// T: K(z) = {g}/((2/T)(z − 1)/(z + 1) + {a}) = {g}T(z + 1)/((2 + {a}T)z − (2 − {a}T)).
// T: Its pole: z = (2 − {a}T)/(2 + {a}T) = {pole} (the image of s = −{a}, inside the unit circle).
// T: At z = 1 (s = 0): K(1) = {g}·2T/(2·{a}T) = {g}/{a} = {dc}: Tustin's method keeps the DC gain.
const tustin: QuizDef = {
  seed: 69069,
  make: r => {
    const a = int(r, 1, 10),
      g = int(r, 1, 20),
      Ts = pick(r, [0.01, 0.05, 0.1, 0.2]);
    return {
      lines: [
        line(
          "The controller K(s) = {g}/(s + {a}) is discretized by Tustin's method s = (2/T)(z − 1)/(z + 1) with the sampling period T = {T} s.",
          { g, a, T: Ts },
        ),
      ],
      x: { a, g, Ts },
    };
  },
  ask: 'Find the pole of K(z) and its DC gain K(z = 1).',
  answers: p => {
    const { a, g, Ts } = x(p);
    return [
      { label: 'Pole of K(z)', v: (2 - a * Ts) / (2 + a * Ts), abs: 0.001, rel: 0.005 },
      { label: 'DC gain K(1)', v: g / a, rel: 0.01 },
    ];
  },
  steps: p => {
    const { a, g, Ts } = x(p);
    return [
      line('K(z) = {g}/((2/T)(z − 1)/(z + 1) + {a}) = {g}T(z + 1)/((2 + {a}T)z − (2 − {a}T)).', { g, a }),
      line('Its pole: z = (2 − {a}T)/(2 + {a}T) = {pole} (the image of s = −{a}, inside the unit circle).', {
        a,
        pole: (2 - a * Ts) / (2 + a * Ts),
      }),
      line("At z = 1 (s = 0): K(1) = {g}·2T/(2·{a}T) = {g}/{a} = {dc}: Tustin's method keeps the DC gain.", {
        g,
        a,
        dc: g / a,
      }),
    ];
  },
  use: (p, st) => {
    lagController(st, x(p).g, x(p).a);
    st.disc = { Ts: x(p).Ts, method: 'tustin' };
  },
  panel: 'disc',
};

/** The kinds of chapters 5 to 14 */
export const DESIGN_QUIZZES: Partial<Record<QuizType, QuizDef>> = {
  kharitonov,
  bode,
  rhpzero,
  rga,
  ws,
  hankel,
  tustin,
};
