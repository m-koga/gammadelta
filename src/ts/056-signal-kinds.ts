// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The kinds of the reference, of the disturbance and of the noise =================
   The tables the settings choose the signals of the time response from (their names on the page), and the signals
   themselves; 072-signals.ts makes them and the responses to them. */
// T: Step signal
// T: Ramp signal
// T: Sine wave
// T: None (zero-input response)
/** The kinds of reference r₁, as the page names them (none: r = 0, the response from the initial state alone) */
export const REF_NAMES = {
  step: 'Step signal',
  ramp: 'Ramp signal',
  sine: 'Sine wave',
  none: 'None (zero-input response)',
};
export type RefKind = keyof typeof REF_NAMES;
// T: None
/** The kinds of disturbance, as the page names them */
export const DIST_NAMES = { none: 'None', step: 'Step signal', sine: 'Sine wave' };
export type DistKind = keyof typeof DIST_NAMES;
// T: At the input of the plant (u + d)
// T: At the output of the plant (y + d)
/** Where the disturbance enters, as the page names it */
export const DIST_PLACES = { input: 'At the input of the plant (u + d)', output: 'At the output of the plant (y + d)' };
type DistPlace = keyof typeof DIST_PLACES;

/** The signals of a simulation: the reference r₁, the disturbance (on one channel, from t₀) and the standard deviation
 *  of the measurement noise (0: none), and the saturation of the input */
export interface Signals {
  ref: { kind: RefKind; amp: number; freq: number };
  dist: { kind: DistKind; where: DistPlace; ch: number; amp: number; t0: number; freq: number };
  noise: number;
  /** the largest |u| of every input of the plant (the saturation of the actuators; 0: none) */
  sat: number;
  /** the initial state of the plant (none: 0; the controller and the prefilter start at 0) */
  x0?: number[];
}
