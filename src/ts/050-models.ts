// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Example plants, controllers and weights =================
   A table: an example plant is one entry of MODELS (its parameters and its state-space model); its name and the
   names of its parameters are translated through src/i18n.json. */
import { ss, tf, type SS } from './034-ss.ts';

/** A parameter of a table: key, symbol (TeX-free text), default, and the range accepted */
export interface Param {
  key: string;
  sym: string;
  name: string;
  def: number;
  min: number;
  max: number;
  /** the unit of a parameter of a physical model ('' for a ratio) */
  unit?: string;
}
/** A state of a physical model: its symbol, what it is (English; translated when shown) and its unit */
interface StateInfo {
  sym: string;
  name: string;
  unit: string;
  /** the values of {name} in the name */
  vars?: Record<string, number>;
}
interface Model {
  /** the name of the plant (English; translated when shown) */
  name: string;
  params: Param[];
  sys: (p: Record<string, number>) => SS;
  /** the states of a physical model, in the order of its state-space model (an initial state can be set for them) */
  states?: StateInfo[];
}

// the two-inertia system: motor torque u, states (ω_M, ω_L, θ_M − θ_L), output the motor or load speed
function twoInertia(p: Record<string, number>, out: 'motor' | 'load'): SS {
  const { JM, JL, k, c, dM, dL } = p;
  return ss(
    [
      [-(c + dM) / JM, c / JM, -k / JM],
      [c / JL, -(c + dL) / JL, k / JL],
      [1, -1, 0],
    ],
    [[1 / JM], [0], [0]],
    [out === 'motor' ? [1, 0, 0] : [0, 1, 0]],
    [[0]],
  );
}
// T: Angular velocity of the motor
// T: Angular velocity of the load
// T: Twist of the shaft
const TWO_INERTIA_STATES: StateInfo[] = [
  { sym: 'ω_M', name: 'Angular velocity of the motor', unit: 'rad/s' },
  { sym: 'ω_L', name: 'Angular velocity of the load', unit: 'rad/s' },
  { sym: 'θ_M − θ_L', name: 'Twist of the shaft', unit: 'rad' },
];
const TWO_INERTIA: Param[] = [
  // T: Motor inertia
  { key: 'JM', sym: 'J_M', name: 'Motor inertia', def: 0.01, min: 1e-6, max: 1e3, unit: 'kg·m²' },
  // T: Load inertia
  { key: 'JL', sym: 'J_L', name: 'Load inertia', def: 0.02, min: 1e-6, max: 1e3, unit: 'kg·m²' },
  // T: Shaft stiffness
  { key: 'k', sym: 'k', name: 'Shaft stiffness', def: 10, min: 1e-6, max: 1e6, unit: 'N·m/rad' },
  // T: Shaft damping
  { key: 'c', sym: 'c', name: 'Shaft damping', def: 0.002, min: 0, max: 1e3, unit: 'N·m·s/rad' },
  // T: Motor friction
  { key: 'dM', sym: 'd_M', name: 'Motor friction', def: 0.02, min: 0, max: 1e3, unit: 'N·m·s/rad' },
  // T: Load friction
  { key: 'dL', sym: 'd_L', name: 'Load friction', def: 0.02, min: 0, max: 1e3, unit: 'N·m·s/rad' },
];

/** The example plants */
export const MODELS = {
  twoMotor: {
    // T: Two-inertia system (motor speed)
    name: 'Two-inertia system (motor speed)',
    params: TWO_INERTIA,
    sys: p => twoInertia(p, 'motor'),
    states: TWO_INERTIA_STATES,
  },
  twoLoad: {
    // T: Two-inertia system (load speed)
    name: 'Two-inertia system (load speed)',
    params: TWO_INERTIA,
    sys: p => twoInertia(p, 'load'),
    states: TWO_INERTIA_STATES,
  },
  lag: {
    // T: First-order lag
    name: 'First-order lag',
    params: [
      // T: Gain
      { key: 'K', sym: 'K', name: 'Gain', def: 1, min: -1e6, max: 1e6 },
      // T: Time constant
      { key: 'T', sym: 'T', name: 'Time constant', def: 1, min: 1e-6, max: 1e6 },
    ],
    sys: p => tf([p.K], [p.T, 1]),
  },
  msd: {
    // T: Mass-spring-damper
    name: 'Mass-spring-damper',
    params: [
      // T: Mass
      { key: 'm', sym: 'm', name: 'Mass', def: 1, min: 1e-6, max: 1e6, unit: 'kg' },
      // T: Damping
      { key: 'c', sym: 'c', name: 'Damping', def: 0.4, min: 0, max: 1e6, unit: 'N·s/m' },
      // T: Stiffness
      { key: 'k', sym: 'k', name: 'Stiffness', def: 4, min: 0, max: 1e6, unit: 'N/m' },
    ],
    // states: the position and the velocity of the mass; input: the force; output: the position
    sys: p =>
      ss(
        [
          [0, 1],
          [-p.k / p.m, -p.c / p.m],
        ],
        [[0], [1 / p.m]],
        [[1, 0]],
        [[0]],
      ),
    // T: Position of the mass
    // T: Velocity of the mass
    states: [
      { sym: 'y', name: 'Position of the mass', unit: 'm' },
      { sym: 'ẏ', name: 'Velocity of the mass', unit: 'm/s' },
    ],
  },
  nmp: {
    // T: Lag with an unstable zero
    name: 'Lag with an unstable zero',
    params: [
      // T: Gain
      { key: 'K', sym: 'K', name: 'Gain', def: 1, min: -1e6, max: 1e6 },
      // T: Unstable zero
      { key: 'z', sym: 'z', name: 'Unstable zero', def: 2, min: 1e-6, max: 1e6 },
      // T: Time constant
      { key: 'T', sym: 'T', name: 'Time constant', def: 1, min: 1e-6, max: 1e6 },
    ],
    // G(s) = K (1 − s/z)/(T s + 1)
    sys: p => tf([-p.K / p.z, p.K], [p.T, 1]),
  },
  upole: {
    // T: Unstable first-order system
    name: 'Unstable first-order system',
    params: [
      // T: Gain
      { key: 'K', sym: 'K', name: 'Gain', def: 1, min: -1e6, max: 1e6 },
      // T: Unstable pole
      { key: 'p', sym: 'p', name: 'Unstable pole', def: 1, min: 1e-6, max: 1e6 },
      // T: Time constant of the actuator
      { key: 'T', sym: 'T', name: 'Time constant of the actuator', def: 0.02, min: 1e-6, max: 1e6 },
    ],
    // G(s) = K/((s − p)(T s + 1))
    sys: p => tf([p.K], [p.T, 1 - p.T * p.p, -p.p]),
  },
  distill: {
    // T: Distillation column (2 × 2)
    name: 'Distillation column (2 × 2)',
    params: [
      // T: Time constant
      { key: 'tau', sym: 'τ', name: 'Time constant', def: 75, min: 1e-6, max: 1e6, unit: 's' },
    ],
    // G(s) = 1/(τs + 1) [[87.8, −86.4], [108.2, −109.6]] (the LV model of Skogestad and Postlethwaite): two
    // states, x' = −x/τ + M u/τ, y = x
    sys: p =>
      ss(
        [
          [-1 / p.tau, 0],
          [0, -1 / p.tau],
        ],
        [
          [87.8 / p.tau, -86.4 / p.tau],
          [108.2 / p.tau, -109.6 / p.tau],
        ],
        [
          [1, 0],
          [0, 1],
        ],
        [
          [0, 0],
          [0, 0],
        ],
      ),
    // T: Top composition (deviation)
    // T: Bottom composition (deviation)
    states: [
      { sym: 'y_D', name: 'Top composition (deviation)', unit: '' },
      { sym: 'x_B', name: 'Bottom composition (deviation)', unit: '' },
    ],
  },
  fourtank: {
    // T: Four-tank system (2 × 2)
    name: 'Four-tank system (2 × 2)',
    params: [
      // T: Cross-section of a tank
      { key: 'S', sym: 'S', name: 'Cross-section of a tank', def: 30, min: 1e-3, max: 1e6, unit: 'cm²' },
      // T: Cross-section of an outlet
      { key: 'a', sym: 'a', name: 'Cross-section of an outlet', def: 0.1, min: 1e-6, max: 1e6, unit: 'cm²' },
      // T: Pump constant
      { key: 'kp', sym: 'k', name: 'Pump constant', def: 3, min: 1e-6, max: 1e6, unit: 'cm³/(V·s)' },
      // T: Share of pump 1 to tank 1
      { key: 'g1', sym: 'γ₁', name: 'Share of pump 1 to tank 1', def: 0.7, min: 0.01, max: 0.99, unit: '' },
      // T: Share of pump 2 to tank 2
      { key: 'g2', sym: 'γ₂', name: 'Share of pump 2 to tank 2', def: 0.6, min: 0.01, max: 0.99, unit: '' },
      // T: Voltage at the operating point
      { key: 'v0', sym: 'v₀', name: 'Voltage at the operating point', def: 5, min: 1e-3, max: 1e3, unit: 'V' },
    ],
    // the linearized four-tank system of LambdaPhi (Johansson): states the levels h1 … h4 (cm, deviations; tanks 3
    // and 4 above tanks 1 and 2), inputs the pump voltages (V), outputs the levels of the lower tanks;
    // dh1/dt = −h1/T1 + h3/T3 + γ1 k v1/S, dh3/dt = −h3/T3 + (1 − γ2) k v2/S, T_i = (2S/c)√h_i0, c = a√(2g)
    sys: p => {
      const g = 981,
        c = p.a * Math.sqrt(2 * g),
        q = p.kp * p.v0,
        h0 = [(p.g1 + 1 - p.g2) * q, (p.g2 + 1 - p.g1) * q, (1 - p.g2) * q, (1 - p.g1) * q].map(x => (x / c) ** 2),
        [t1, t2, t3, t4] = h0.map(h => c / (2 * p.S * Math.sqrt(h))),
        b = p.kp / p.S;
      return ss(
        [
          [-t1, 0, t3, 0],
          [0, -t2, 0, t4],
          [0, 0, -t3, 0],
          [0, 0, 0, -t4],
        ],
        [
          [p.g1 * b, 0],
          [0, p.g2 * b],
          [0, (1 - p.g2) * b],
          [(1 - p.g1) * b, 0],
        ],
        [
          [1, 0, 0, 0],
          [0, 1, 0, 0],
        ],
        [
          [0, 0],
          [0, 0],
        ],
      );
    },
    // T: Level of tank {n} (deviation)
    states: [1, 2, 3, 4].map(n => ({
      sym: `h${'₀₁₂₃₄'[n]}`,
      name: 'Level of tank {n} (deviation)',
      unit: 'cm',
      vars: { n },
    })),
  },
} satisfies Record<string, Model>;
/** The states of a plant (none for a model without physical states or a plant entered by the user) */
export const statesOf = (plant: string): StateInfo[] =>
  (Object.prototype.hasOwnProperty.call(MODELS, plant) ? (MODELS[plant as ModelKey] as Model).states : undefined) ?? [];
export type ModelKey = keyof typeof MODELS;
export const isModel = (x: unknown): x is ModelKey =>
  typeof x === 'string' && Object.prototype.hasOwnProperty.call(MODELS, x);

/** The parameters of the PID controller K(s) = K_P + K_I/s + K_D s/(τ s + 1) */
export const PID_PARAMS: Param[] = [
  // T: Proportional gain
  { key: 'kp', sym: 'K_P', name: 'Proportional gain', def: 0.05, min: -1e6, max: 1e6 },
  // T: Integral gain
  { key: 'ki', sym: 'K_I', name: 'Integral gain', def: 0.5, min: -1e6, max: 1e6 },
  // T: Derivative gain
  { key: 'kd', sym: 'K_D', name: 'Derivative gain', def: 0, min: -1e6, max: 1e6 },
  // T: Derivative filter
  { key: 'tau', sym: 'τ', name: 'Derivative filter', def: 0.001, min: 1e-6, max: 1e3 },
];
/** The PID controller */
export function pid(p: Record<string, number>): SS {
  // K_P + K_I/s + K_D s/(τs + 1) = ((K_P τ + K_D) s² + (K_P + K_I τ) s + K_I) / (τ s² + s)
  const { kp, ki, kd, tau } = p;
  if (kd !== 0) return tf([kp * tau + kd, kp + ki * tau, ki], [tau, 1, 0]);
  if (ki !== 0) return tf([kp, ki], [1, 0]);
  return tf([kp], [1]);
}

/** The parameters of the compensator of classical loop shaping (a parameter of 0 leaves its element out):
 *  K(s) = k · (s + ω_I)/s · (1 + √α s/ω_m)/(1 + s/(√α ω_m)) · (s² + 2ζ_z ω_n s + ω_n²)/(s² + 2ζ_p ω_n s + ω_n²) · 1/(s/ω_f + 1),
 *  a gain, a PI element, a lead (α > 1; its largest phase lead at ω_m) or lag (α < 1), a notch at ω_n, and a low-pass
 *  filter */
export const SHAPE_PARAMS: Param[] = [
  // T: Gain
  { key: 'k', sym: 'k', name: 'Gain', def: 0.05, min: -1e6, max: 1e6 },
  // T: Corner of the integral action
  { key: 'wi', sym: 'ω_I', name: 'Corner of the integral action', def: 0, min: 0, max: 1e6 },
  // T: Centre of the lead or lag
  { key: 'wm', sym: 'ω_m', name: 'Centre of the lead or lag', def: 0, min: 0, max: 1e6 },
  // T: Ratio of the lead (> 1) or lag (< 1)
  { key: 'alpha', sym: 'α', name: 'Ratio of the lead (> 1) or lag (< 1)', def: 4, min: 1e-4, max: 1e4 },
  // T: Frequency of the notch
  { key: 'wn', sym: 'ω_n', name: 'Frequency of the notch', def: 0, min: 0, max: 1e6 },
  // T: Damping of the zeros of the notch
  { key: 'zz', sym: 'ζ_z', name: 'Damping of the zeros of the notch', def: 0.05, min: 0, max: 10 },
  // T: Damping of the poles of the notch
  { key: 'zp', sym: 'ζ_p', name: 'Damping of the poles of the notch', def: 0.7, min: 1e-4, max: 10 },
  // T: Corner of the low-pass filter
  { key: 'wf', sym: 'ω_f', name: 'Corner of the low-pass filter', def: 0, min: 0, max: 1e7 },
];
/** The compensator of classical loop shaping */
export function shapeCompensator(p: Record<string, number>): SS {
  let num = [p.k],
    den = [1];
  const mulp = (a: number[], b: number[]) => {
      const c = new Array<number>(a.length + b.length - 1).fill(0);
      a.forEach((x, i) => b.forEach((y, j) => (c[i + j] += x * y)));
      return c;
    },
    times = (n: number[], d: number[]) => {
      num = mulp(num, n);
      den = mulp(den, d);
    };
  if (p.wi > 0) times([1, p.wi], [1, 0]);
  if (p.wm > 0 && p.alpha !== 1) {
    const r = Math.sqrt(p.alpha);
    times([r / p.wm, 1], [1 / (r * p.wm), 1]);
  }
  if (p.wn > 0) times([1, 2 * p.zz * p.wn, p.wn * p.wn], [1, 2 * p.zp * p.wn, p.wn * p.wn]);
  if (p.wf > 0) times([1], [1 / p.wf, 1]);
  return tf(num, den);
}

/** The parameters of the weights of the mixed-sensitivity design:
 *  W_S(s) = ω_B / (M s + A ω_B)  (|S| ≲ A at low frequencies, 1/|W_S| crossing 1 near ω_B/M and rising
 *  with M ω/ω_B above, strictly proper),
 *  W_T(s) = (s + ω_T/M_T) / (A_T s + ω_T)  (|T| ≲ M_T at low and A_T at high frequencies),
 *  W_u = w_u (a constant on the control input) */
export const WEIGHT_PARAMS: Param[] = [
  // T: Bandwidth of S
  { key: 'wb', sym: 'ω_B', name: 'Bandwidth of S', def: 5, min: 1e-4, max: 1e5 },
  // T: Slope factor of W_S
  { key: 'M', sym: 'M', name: 'Slope factor of W_S', def: 2, min: 1e-3, max: 1e3 },
  // T: Bound of |S| at low frequencies
  { key: 'A', sym: 'A', name: 'Bound of |S| at low frequencies', def: 0.01, min: 1e-6, max: 1 },
  // T: Bandwidth of T
  { key: 'wt', sym: 'ω_T', name: 'Bandwidth of T', def: 60, min: 1e-4, max: 1e6 },
  // T: Bound of |T| at low frequencies
  { key: 'MT', sym: 'M_T', name: 'Bound of |T| at low frequencies', def: 2, min: 1e-3, max: 1e3 },
  // T: Bound of |T| at high frequencies
  { key: 'AT', sym: 'A_T', name: 'Bound of |T| at high frequencies', def: 0.01, min: 1e-6, max: 1e3 },
  // T: Weight on u
  { key: 'wu', sym: 'w_u', name: 'Weight on u', def: 0.01, min: 1e-9, max: 1e6 },
];
export const weightS = (w: Record<string, number>): SS => tf([w.wb], [w.M, w.A * w.wb]);
export const weightT = (w: Record<string, number>): SS => tf([1, w.wt / w.MT], [w.AT, w.wt]);
export const weightU = (w: Record<string, number>): SS => tf([w.wu], [1]);

/** The default values of a list of parameters */
export const defaults = (ps: Param[]): Record<string, number> => Object.fromEntries(ps.map(p => [p.key, p.def]));
