// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Self-check exercises: sensitivity, margins, norms, uncertainty and robust stability =================
   The kinds of the first chapters of the textbook (2 to 5), each with its problem, answers, steps and the settings
   that show it in the simulator (073-quiz-base.ts). The others: 075-quiz-design.ts. */
import { T } from './020-i18n.ts';
import type { QuizType } from './052-quiz-kinds.ts';
import { enteredTf, gainController, int, line, n4, pick, type QuizDef, type QuizProblem } from './073-quiz-base.ts';

const DEG = 180 / Math.PI;
// the crossover frequency of k/(s(s + a)): ω⁴ + a²ω² − k² = 0
const crossover = (k: number, a: number) => Math.sqrt((-a * a + Math.sqrt(a ** 4 + 4 * k * k)) / 2);
// the singular values of a 2 × 2 matrix [a b; c d]: σ² are the eigenvalues of MᵀM
function sv2(a: number, b: number, c: number, d: number): [number, number] {
  const s = a * a + b * b + c * c + d * d,
    det = a * d - b * c,
    root = Math.sqrt(Math.max(0, s * s - 4 * det * det));
  return [Math.sqrt((s + root) / 2), Math.sqrt(Math.max(0, (s - root) / 2))];
}
// the values of a problem
const x = (p: QuizProblem) => p.x;

// T: G(s) = 1/(s + {a}), K = {k} (a constant gain), L = GK, unit step reference.
// T: Find the steady-state error e(∞) of the step response, the bandwidth of T (where |T| falls to T(0)/√2) and ‖S‖∞.
// T: Steady-state error e(∞)
// T: Bandwidth of T (rad/s)
// T: ‖S‖∞
// T: T = L/(1 + L) = {k}/(s + {ak}) and S = 1/(1 + L) = (s + {a})/(s + {ak}).
// T: The error to a unit step tends to S(0) = {a}/{ak} = {e}.
// T: |T(jω)| = {k}/√(ω² + {ak}²) falls to T(0)/√2 at ω = {ak} rad/s.
// T: |S(jω)|² = (ω² + {a}²)/(ω² + {ak}²) is below 1 and tends to 1 at high frequencies: ‖S‖∞ = 1.
const sens1: QuizDef = {
  seed: 2654435761,
  make: r => {
    const a = int(r, 1, 5),
      k = int(r, 1, 10);
    return {
      lines: [line('G(s) = 1/(s + {a}), K = {k} (a constant gain), L = GK, unit step reference.', { a, k })],
      x: { a, k },
    };
  },
  ask: 'Find the steady-state error e(∞) of the step response, the bandwidth of T (where |T| falls to T(0)/√2) and ‖S‖∞.',
  answers: p => [
    { label: 'Steady-state error e(∞)', v: x(p).a / (x(p).a + x(p).k), abs: 0.001, rel: 0.01 },
    { label: 'Bandwidth of T (rad/s)', v: x(p).a + x(p).k, rel: 0.01 },
    { label: '‖S‖∞', v: 1, abs: 0.01 },
  ],
  steps: p => {
    const { a, k } = x(p),
      ak = a + k;
    return [
      line('T = L/(1 + L) = {k}/(s + {ak}) and S = 1/(1 + L) = (s + {a})/(s + {ak}).', { k, a, ak }),
      line('The error to a unit step tends to S(0) = {a}/{ak} = {e}.', { a, ak, e: a / ak }),
      line('|T(jω)| = {k}/√(ω² + {ak}²) falls to T(0)/√2 at ω = {ak} rad/s.', { k, ak }),
      line('|S(jω)|² = (ω² + {a}²)/(ω² + {ak}²) is below 1 and tends to 1 at high frequencies: ‖S‖∞ = 1.', { a, ak }),
    ];
  },
  use: (p, st) => {
    enteredTf(st, `1/(s + ${x(p).a})`);
    gainController(st, x(p).k);
    st.tEnd = 4 / (x(p).a + x(p).k) + 1;
  },
  panel: 'results',
  also: ['step', 'sens'],
};

// T: L(s) = {k}/(s(s + {a})) (G = 1/(s(s + {a})), K = {k}).
// T: Find the gain crossover frequency ω_c (where |L| = 1) and the phase margin.
// T: Gain crossover ω_c (rad/s)
// T: Phase margin (deg)
// T: |L(jω)| = {k}/(ω√(ω² + {a}²)) = 1 gives ω⁴ + {a2}ω² − {k2} = 0.
// T: ω_c² = (−{a2} + √({a4} + 4·{k2}))/2, so ω_c = {wc} rad/s.
// T: ∠L(jω) = −90° − arctan(ω/{a}): the phase margin is 180° + ∠L(jω_c) = 90° − arctan({wc}/{a}) = {pm}°.
const margins: QuizDef = {
  seed: 2246822519,
  make: r => {
    const a = int(r, 1, 4),
      k = pick(r, [1, 2, 4, 6, 8, 10]);
    return { lines: [line('L(s) = {k}/(s(s + {a})) (G = 1/(s(s + {a})), K = {k}).', { k, a })], x: { a, k } };
  },
  ask: 'Find the gain crossover frequency ω_c (where |L| = 1) and the phase margin.',
  answers: p => {
    const wc = crossover(x(p).k, x(p).a);
    return [
      { label: 'Gain crossover ω_c (rad/s)', v: wc, rel: 0.01 },
      { label: 'Phase margin (deg)', v: 90 - Math.atan(wc / x(p).a) * DEG, abs: 0.5 },
    ];
  },
  steps: p => {
    const { a, k } = x(p),
      wc = crossover(k, a);
    return [
      line('|L(jω)| = {k}/(ω√(ω² + {a}²)) = 1 gives ω⁴ + {a2}ω² − {k2} = 0.', { k, a, a2: a * a, k2: k * k }),
      line('ω_c² = (−{a2} + √({a4} + 4·{k2}))/2, so ω_c = {wc} rad/s.', { a2: a * a, a4: a ** 4, k2: k * k, wc }),
      line('∠L(jω) = −90° − arctan(ω/{a}): the phase margin is 180° + ∠L(jω_c) = 90° − arctan({wc}/{a}) = {pm}°.', {
        a,
        wc,
        pm: 90 - Math.atan(wc / a) * DEG,
      }),
    ];
  },
  use: (p, st) => {
    enteredTf(st, `1/(s(s + ${x(p).a}))`);
    gainController(st, x(p).k);
    st.tEnd = 10;
  },
  panel: 'results',
  also: ['loop'],
};

// T: G(s) = {k}/(s + {a}).
// T: Find the H∞ norm ‖G‖∞ and the H2 norm ‖G‖₂.
// T: ‖G‖∞
// T: ‖G‖₂
// T: |G(jω)| = {k}/√(ω² + {a}²) is largest at ω = 0: ‖G‖∞ = {k}/{a} = {hinf}.
// T: The impulse response is g(t) = {k}e^(−{a}t): ‖G‖₂² = ∫ g(t)² dt = {k}²/(2·{a}), so ‖G‖₂ = {h2}.
const norm1: QuizDef = {
  seed: 3266489917,
  make: r => {
    const a = int(r, 1, 10),
      k = int(r, 1, 10);
    return { lines: [line('G(s) = {k}/(s + {a}).', { k, a })], x: { a, k } };
  },
  ask: 'Find the H∞ norm ‖G‖∞ and the H2 norm ‖G‖₂.',
  answers: p => [
    { label: '‖G‖∞', v: x(p).k / x(p).a, rel: 0.01 },
    { label: '‖G‖₂', v: x(p).k / Math.sqrt(2 * x(p).a), rel: 0.01 },
  ],
  steps: p => {
    const { a, k } = x(p);
    return [
      line('|G(jω)| = {k}/√(ω² + {a}²) is largest at ω = 0: ‖G‖∞ = {k}/{a} = {hinf}.', { k, a, hinf: k / a }),
      line('The impulse response is g(t) = {k}e^(−{a}t): ‖G‖₂² = ∫ g(t)² dt = {k}²/(2·{a}), so ‖G‖₂ = {h2}.', {
        k,
        a,
        h2: k / Math.sqrt(2 * a),
      }),
    ];
  },
  use: (p, st) => {
    enteredTf(st, `${x(p).k}/(s + ${x(p).a})`);
    st.norm = { ...st.norm, sys: 'G' };
  },
  panel: 'norms',
};

// T: G(s) = {c}/(s² + {b}s + {c}).
// T: Find the H∞ norm ‖G‖∞ (the resonance peak) and the frequency ω_p of the peak.
// T: Frequency of the peak ω_p (rad/s)
// T: Compared with ω_n²/(s² + 2ζω_n s + ω_n²): ω_n = √{c} = {wn} and ζ = {b}/(2·{wn}) = {z}.
// T: For ζ < 1/√2 the gain has a peak at ω_p = ω_n√(1 − 2ζ²) = {wp} rad/s.
// T: Its value: ‖G‖∞ = 1/(2ζ√(1 − ζ²)) = {peak}.
const peak2: QuizDef = {
  seed: 668265263,
  make: r => {
    const z = pick(r, [0.1, 0.2, 0.25, 0.3, 0.4, 0.5]),
      wn = int(r, 1, 10);
    return { lines: [line('G(s) = {c}/(s² + {b}s + {c}).', { b: 2 * z * wn, c: wn * wn })], x: { z, wn } };
  },
  ask: 'Find the H∞ norm ‖G‖∞ (the resonance peak) and the frequency ω_p of the peak.',
  answers: p => {
    const { z, wn } = x(p);
    return [
      { label: '‖G‖∞', v: 1 / (2 * z * Math.sqrt(1 - z * z)), rel: 0.01 },
      { label: 'Frequency of the peak ω_p (rad/s)', v: wn * Math.sqrt(1 - 2 * z * z), rel: 0.01 },
    ];
  },
  steps: p => {
    const { z, wn } = x(p);
    return [
      line('Compared with ω_n²/(s² + 2ζω_n s + ω_n²): ω_n = √{c} = {wn} and ζ = {b}/(2·{wn}) = {z}.', {
        c: wn * wn,
        wn,
        b: 2 * z * wn,
        z,
      }),
      line('For ζ < 1/√2 the gain has a peak at ω_p = ω_n√(1 − 2ζ²) = {wp} rad/s.', {
        wp: wn * Math.sqrt(1 - 2 * z * z),
      }),
      line('Its value: ‖G‖∞ = 1/(2ζ√(1 − ζ²)) = {peak}.', { peak: 1 / (2 * z * Math.sqrt(1 - z * z)) }),
    ];
  },
  use: (p, st) => {
    const { z, wn } = x(p);
    enteredTf(st, `${n4(wn * wn)}/(s^2 + ${n4(2 * z * wn)} s + ${n4(wn * wn)})`);
    st.norm = { ...st.norm, sys: 'G' };
  },
  panel: 'norms',
};

// T: M = [{a} {b}; {c} {d}] (a constant gain matrix, y = Mu).
// T: Find the singular values σ₁ ≥ σ₂ of M and its condition number σ₁/σ₂.
// T: σ₁
// T: σ₂
// T: Condition number σ₁/σ₂
// T: σ₁² and σ₂² are the eigenvalues of MᵀM: tr(MᵀM) = {a}² + {b}² + {c}² + {d}² = {s} and det(MᵀM) = (det M)² = {det2}.
// T: σ² = (tr ± √(tr² − 4 det))/2 gives σ₁ = {s1} and σ₂ = {s2}.
// T: The condition number: σ₁/σ₂ = {cond}.
const svd: QuizDef = {
  seed: 374761393,
  make: r => {
    for (;;) {
      const [a, b, c, d] = [int(r, -3, 4), int(r, -3, 4), int(r, -3, 4), int(r, -3, 4)];
      if (a * d - b * c !== 0 && (b !== 0 || c !== 0))
        return {
          lines: [line('M = [{a} {b}; {c} {d}] (a constant gain matrix, y = Mu).', { a, b, c, d })],
          x: { a, b, c, d },
        };
    }
  },
  ask: 'Find the singular values σ₁ ≥ σ₂ of M and its condition number σ₁/σ₂.',
  answers: p => {
    const { a, b, c, d } = x(p),
      [s1, s2] = sv2(a, b, c, d);
    return [
      { label: 'σ₁', v: s1, rel: 0.01 },
      { label: 'σ₂', v: s2, rel: 0.01 },
      { label: 'Condition number σ₁/σ₂', v: s1 / s2, rel: 0.01 },
    ];
  },
  steps: p => {
    const { a, b, c, d } = x(p),
      [s1, s2] = sv2(a, b, c, d);
    return [
      line(
        'σ₁² and σ₂² are the eigenvalues of MᵀM: tr(MᵀM) = {a}² + {b}² + {c}² + {d}² = {s} and det(MᵀM) = (det M)² = {det2}.',
        { a, b, c, d, s: a * a + b * b + c * c + d * d, det2: (a * d - b * c) ** 2 },
      ),
      line('σ² = (tr ± √(tr² − 4 det))/2 gives σ₁ = {s1} and σ₂ = {s2}.', { s1, s2 }),
      line('The condition number: σ₁/σ₂ = {cond}.', { cond: s1 / s2 }),
    ];
  },
  use: (p, st) => {
    const { a, b, c, d } = x(p);
    enteredTf(st, `[${a}/(s + 1), ${b}/(s + 1); ${c}/(s + 1), ${d}/(s + 1)]`);
    gainController(st, 0);
    st.norm = { ...st.norm, sys: 'G', w0: 0.001 };
  },
  panel: 'norms',
};

// T: A plant with a dead time of up to θ = {th} s: G_k(s) = G(s)e^(−θs).
// T: Find the relative error |G_k − G|/|G| at ω₀ = {w0} rad/s, its largest value over all frequencies, and the lowest frequency where it reaches 1.
// T: Relative error at ω₀
// T: Largest relative error
// T: Lowest frequency where it reaches 1 (rad/s)
// T: (G_k − G)/G = e^(−jωθ) − 1, and |e^(−jωθ) − 1| = 2|sin(ωθ/2)|.
// T: At ω₀ = {w0} rad/s: 2|sin({w0}·{th}/2)| = {e0}. Its largest value is 2, where ωθ = π.
// T: It reaches 1 where sin(ωθ/2) = 1/2, ωθ = π/3: ω = π/(3·{th}) = {w1} rad/s. Above it the dead time cannot be ignored.
const delay: QuizDef = {
  seed: 2166136261,
  make: r => {
    const th = pick(r, [0.05, 0.1, 0.2, 0.5, 1]),
      w0 = pick(r, [0.5, 1, 1.5, 2]) / th;
    return {
      lines: [line('A plant with a dead time of up to θ = {th} s: G_k(s) = G(s)e^(−θs).', { th })],
      x: { th, w0 },
    };
  },
  ask: 'Find the relative error |G_k − G|/|G| at ω₀ = {w0} rad/s, its largest value over all frequencies, and the lowest frequency where it reaches 1.',
  answers: p => [
    { label: 'Relative error at ω₀', v: 2 * Math.abs(Math.sin((x(p).w0 * x(p).th) / 2)), rel: 0.01 },
    { label: 'Largest relative error', v: 2, abs: 0.01 },
    { label: 'Lowest frequency where it reaches 1 (rad/s)', v: Math.PI / (3 * x(p).th), rel: 0.01 },
  ],
  steps: p => {
    const { th, w0 } = x(p);
    return [
      line('(G_k − G)/G = e^(−jωθ) − 1, and |e^(−jωθ) − 1| = 2|sin(ωθ/2)|.'),
      line('At ω₀ = {w0} rad/s: 2|sin({w0}·{th}/2)| = {e0}. Its largest value is 2, where ωθ = π.', {
        w0,
        th,
        e0: 2 * Math.abs(Math.sin((w0 * th) / 2)),
      }),
      line(
        'It reaches 1 where sin(ωθ/2) = 1/2, ωθ = π/3: ω = π/(3·{th}) = {w1} rad/s. Above it the dead time cannot be ignored.',
        { th, w1: Math.PI / (3 * th) },
      ),
    ];
  },
  use: (p, st) => {
    st.plant = 'lag';
    st.p.lag = { ...st.p.lag, K: 1, T: 1 };
    st.unc = { ...st.unc, on: true, mode: 'mult', ranges: [], n: 5, delay: x(p).th };
  },
  panel: 'unc',
};

// T: The gain of a plant G(s) = k/(s + 1) is known to lie between {k1} and {k2}.
// T: Find the nominal gain k₀ that makes the largest relative error |k − k₀|/k₀ smallest, and that error.
// T: Nominal gain k₀
// T: Largest relative error r₀
// T: The relative error |k − k₀|/k₀ is largest at an end of the range.
// T: It is the same at both ends when k₀ − {k1} = {k2} − k₀: k₀ = ({k1} + {k2})/2 = {k0}.
// T: Then r₀ = ({k2} − {k1})/({k2} + {k1}) = {r0}: the set is G₀(1 + r₀Δ) with |Δ| ≤ 1.
const gainunc: QuizDef = {
  seed: 16777619,
  make: r => {
    const k1 = int(r, 1, 6),
      k2 = k1 + int(r, 1, 6);
    return {
      lines: [line('The gain of a plant G(s) = k/(s + 1) is known to lie between {k1} and {k2}.', { k1, k2 })],
      x: { k1, k2 },
    };
  },
  ask: 'Find the nominal gain k₀ that makes the largest relative error |k − k₀|/k₀ smallest, and that error.',
  answers: p => [
    { label: 'Nominal gain k₀', v: (x(p).k1 + x(p).k2) / 2, abs: 0.01 },
    { label: 'Largest relative error r₀', v: (x(p).k2 - x(p).k1) / (x(p).k2 + x(p).k1), abs: 0.001, rel: 0.01 },
  ],
  steps: p => {
    const { k1, k2 } = x(p);
    return [
      line('The relative error |k − k₀|/k₀ is largest at an end of the range.'),
      line('It is the same at both ends when k₀ − {k1} = {k2} − k₀: k₀ = ({k1} + {k2})/2 = {k0}.', {
        k1,
        k2,
        k0: (k1 + k2) / 2,
      }),
      line('Then r₀ = ({k2} − {k1})/({k2} + {k1}) = {r0}: the set is G₀(1 + r₀Δ) with |Δ| ≤ 1.', {
        k1,
        k2,
        r0: (k2 - k1) / (k2 + k1),
      }),
    ];
  },
  use: (p, st) => {
    const { k1, k2 } = x(p),
      k0 = (k1 + k2) / 2;
    st.plant = 'lag';
    st.p.lag = { ...st.p.lag, K: k0, T: 1 };
    st.unc = { ...st.unc, on: true, mode: 'mult', ranges: [{ key: 'K', lo: k1 / k0, hi: k2 / k0 }], n: 5, delay: 0 };
  },
  panel: 'unc',
};

// T: G(s) = 1/(s + {a}), K = {k}, and a set of plants G(1 + W_IΔ), ‖Δ‖∞ ≤ 1, with the constant weight W_I = {r}.
// T: Find ‖W_I T‖∞, whether the loop is robustly stable by the small-gain theorem (1: yes, 0: no), and the largest constant weight for which it is.
// T: ‖W_I T‖∞
// T: Robustly stable (1: yes, 0: no)
// T: Largest W_I
// T: T = {k}/(s + {ak}): |T(jω)| is largest at ω = 0, ‖T‖∞ = {k}/{ak}.
// T: ‖W_I T‖∞ = {r}·{k}/{ak} = {peak}.
// T: Robustly stable when ‖W_I T‖∞ < 1, that is for W_I < {ak}/{k} = {rmax}: here {verdict}.
const smallgain: QuizDef = {
  seed: 2147483647,
  make: r => {
    for (;;) {
      const a = int(r, 1, 5),
        k = int(r, 1, 10),
        w = pick(r, [0.5, 0.8, 1.2, 1.5, 2]);
      if (Math.abs((w * k) / (a + k) - 1) > 0.03)
        return {
          lines: [
            line(
              'G(s) = 1/(s + {a}), K = {k}, and a set of plants G(1 + W_IΔ), ‖Δ‖∞ ≤ 1, with the constant weight W_I = {r}.',
              {
                a,
                k,
                r: w,
              },
            ),
          ],
          x: { a, k, w },
        };
    }
  },
  ask: 'Find ‖W_I T‖∞, whether the loop is robustly stable by the small-gain theorem (1: yes, 0: no), and the largest constant weight for which it is.',
  answers: p => {
    const { a, k, w } = x(p),
      peak = (w * k) / (a + k);
    return [
      { label: '‖W_I T‖∞', v: peak, rel: 0.01 },
      { label: 'Robustly stable (1: yes, 0: no)', v: peak < 1 ? 1 : 0, abs: 0 },
      { label: 'Largest W_I', v: (a + k) / k, rel: 0.01 },
    ];
  },
  steps: p => {
    const { a, k, w } = x(p),
      ak = a + k,
      peak = (w * k) / ak;
    return [
      line('T = {k}/(s + {ak}): |T(jω)| is largest at ω = 0, ‖T‖∞ = {k}/{ak}.', { k, ak }),
      line('‖W_I T‖∞ = {r}·{k}/{ak} = {peak}.', { r: w, k, ak, peak }),
      line('Robustly stable when ‖W_I T‖∞ < 1, that is for W_I < {ak}/{k} = {rmax}: here {verdict}.', {
        ak,
        k,
        rmax: ak / k,
        verdict: T(peak < 1 ? 'yes' : 'no'),
      }),
    ];
  },
  use: (p, st) => {
    const { a, k, w } = x(p);
    enteredTf(st, `1/(s + ${a})`);
    gainController(st, k);
    st.unc = { ...st.unc, on: true, mode: 'mult', ranges: [], n: 5, delay: 0, wI: { r0: w, rinf: w, tau: 1 } };
  },
  panel: 'robust',
};

/** The kinds of chapters 2 to 5 */
export const LOOP_QUIZZES: Partial<Record<QuizType, QuizDef>> = {
  sens1,
  margins,
  norm1,
  peak2,
  svd,
  delay,
  gainunc,
  smallgain,
};
