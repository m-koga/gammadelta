// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= A plant entered by the user, and the plant of the settings =================
   Besides the example plants (050), the plant may be entered as a state-space model (the matrices A, B, C, D, written
   as in MATLAB: 040-parser.ts) or as a matrix of transfer functions in s (041-rational.ts), each entry realized in the
   controllable canonical form and the entries put together (034: tfMatrix). The plant has as many inputs as outputs
   (the controllers of the app close one loop per channel), at most MAX_CHANNELS, and at most MAX_STATES states.
   plantSys() is the plant of the settings, whichever it is. An entered plant has no parameters: the set of plants
   then has only its dead time, and no parameter can be varied. */
import type { Mat } from './030-matrix.ts';
import { rows, cols, zeros } from './030-matrix.ts';
import { ss, tfMatrix, type SS } from './034-ss.ts';
import { asError, InputError, parseMatrix } from './040-parser.ts';
import { parseTfMatrix } from './041-rational.ts';
import { isModel, MODELS, type ModelKey, type Param } from './050-models.ts';

// T: State-space model (entered)
// T: Transfer function (entered)
/** The plants entered by the user, by the name of their item in the menu of the plant */
export const ENTERED = { ss: 'State-space model (entered)', tf: 'Transfer function (entered)' } as const;
type EnteredKind = keyof typeof ENTERED;
/** A plant of the settings: an example or an entered one */
export type PlantKey = ModelKey | EnteredKind;
export const isPlant = (x: unknown): x is PlantKey => isModel(x) || x === 'ss' || x === 'tf';
/** The texts of the entered plants: the matrices of the state-space model, and the transfer functions */
export interface EnteredTexts {
  A: string;
  B: string;
  C: string;
  D: string;
  G: string;
}
/** The entered plants at first: the same system, 10/(s² + 2 s + 10), in both forms */
export const ENTERED_DEFAULTS: EnteredTexts = {
  A: '[0 1; -10 -2]',
  B: '[0; 10]',
  C: '[1 0]',
  D: '0',
  G: '10/(s^2 + 2 s + 10)',
};
/** The most states and the most inputs (= outputs) of an entered plant */
export const MAX_STATES = 20;
export const MAX_CHANNELS = 4;

type Errors = Partial<Record<keyof EnteredTexts, InputError>>;
// the matrices A, B, C, D (an empty D is zero)
function fromMatrices(t: EnteredTexts): { G: SS | null; errors: Errors } {
  const errors: Errors = {},
    read = (f: 'A' | 'B' | 'C' | 'D'): Mat | null => {
      try {
        return parseMatrix(t[f]);
      } catch (e) {
        errors[f] = asError(e);
        return null;
      }
    };
  const A = read('A'),
    B = read('B'),
    C = read('C'),
    D0 = read('D');
  if (!A || !B || !C || !D0) return { G: null, errors };
  const n = rows(A);
  if (!n || cols(A) !== n) errors.A = new InputError('A must be a square matrix');
  else if (n > MAX_STATES) errors.A = new InputError('At most {max} states', { max: MAX_STATES });
  else if (rows(B) !== n) errors.B = new InputError('B must have {n} rows (the number of states)', { n });
  else if (cols(C) !== n) errors.C = new InputError('C must have {n} columns (the number of states)', { n });
  if (Object.keys(errors).length) return { G: null, errors };
  const m = cols(B),
    p = rows(C),
    D = rows(D0) && !(rows(D0) === 1 && cols(D0) === 1 && D0[0][0] === 0) ? D0 : zeros(p, m);
  if (rows(D) !== p || cols(D) !== m) errors.D = new InputError('D must be {p} × {m} (outputs × inputs)', { p, m });
  else if (m !== p) errors.C = new InputError('The plant must have as many outputs as inputs ({m})', { m });
  else if (m > MAX_CHANNELS) errors.B = new InputError('At most {max} inputs and outputs', { max: MAX_CHANNELS });
  return Object.keys(errors).length ? { G: null, errors } : { G: ss(A, B, C, D), errors };
}
// the matrix of transfer functions
function fromTf(t: EnteredTexts): { G: SS | null; errors: Errors } {
  try {
    const M = parseTfMatrix(t.G),
      p = M.length,
      m = M[0].length;
    if (m !== p) throw new InputError('The plant must have as many outputs as inputs ({m})', { m });
    if (m > MAX_CHANNELS) throw new InputError('At most {max} inputs and outputs', { max: MAX_CHANNELS });
    if (M.flat().some(e => e.num.length > e.den.length))
      throw new InputError('Each entry must be proper (the numerator of no higher degree than the denominator)');
    const G = tfMatrix(M.map(r => r.map(e => [e.num, e.den] as [number[], number[]])));
    if (G.n > MAX_STATES) throw new InputError('At most {max} states', { max: MAX_STATES });
    return { G, errors: {} };
  } catch (e) {
    return { G: null, errors: { G: asError(e) } };
  }
}

/** An entered plant from its texts, or the errors of the texts, by field */
export const enteredPlant = (kind: EnteredKind, t: EnteredTexts): { G: SS | null; errors: Errors } =>
  kind === 'ss' ? fromMatrices(t) : fromTf(t);

/** The parameters of a plant (none for an entered one) */
export const plantParams = (k: PlantKey): Param[] => (isModel(k) ? MODELS[k].params : []);

/** The plant of the settings: an example with its parameters (those of the settings, or params), or the entered one.
 *  The texts of an entered plant in the settings are valid (the settings keep only valid ones: 060-state.ts). */
export function plantSys(
  st: { plant: PlantKey; p: Record<string, Record<string, number>>; entered: EnteredTexts },
  params?: Record<string, number>,
): SS {
  if (isModel(st.plant)) return MODELS[st.plant].sys(params ?? st.p[st.plant]);
  const { G, errors } = enteredPlant(st.plant, st.entered);
  if (!G) throw new Error(`the entered plant has errors: ${Object.keys(errors).join(', ')}`);
  return G;
}
