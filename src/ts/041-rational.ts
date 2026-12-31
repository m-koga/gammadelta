// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Transfer functions written as expressions in s =================
   An entry is an expression in s with numbers, + - * / ^ (an integer power) and parentheses; a product may be written
   without * ("2 s", "(s + 1)(s + 2)", "s(0.5 s + 1)"), and then binds closer than * and /, as in mathematics
   (1/(s + 1)(s + 2) is 1/((s + 1)(s + 2))): 10/(s^2 + 2 s + 10), 12.8/(16.7 s + 1). Its value is a ratio of
   polynomials (coefficients by decreasing powers), brought to its lowest terms: the roots that the numerator and the
   denominator share are cancelled, and the denominator made monic. A matrix of transfer functions is written as one
   of numbers (040-parser.ts), but with its entries separated by commas only (a space belongs to the expression):
   [12.8/(16.7 s + 1), -18.9/(21 s + 1); 6.6/(10.9 s + 1), -19.4/(14.4 s + 1)]. */
import { eig, zeros, type Complex } from './030-matrix.ts';
import { InputError, TextReader } from './040-parser.ts';

/** A ratio of polynomials num(s)/den(s), coefficients by decreasing powers */
export interface Rational {
  num: number[];
  den: number[];
}
// a polynomial without its leading zeros ([0] for zero)
function trim(p: number[]): number[] {
  const i = p.findIndex(c => c !== 0);
  return i < 0 ? [0] : p.slice(i);
}
function mulP(a: number[], b: number[]): number[] {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
  return out;
}
// a + k b, aligned at the constant term
function addP(a: number[], b: number[], k = 1): number[] {
  const n = Math.max(a.length, b.length),
    pa = [...new Array<number>(n - a.length).fill(0), ...a],
    pb = [...new Array<number>(n - b.length).fill(0), ...b];
  return trim(pa.map((x, i) => x + k * pb[i]));
}
const isZero = (p: number[]) => trim(p).every(c => c === 0);
const mul = (x: Rational, y: Rational): Rational => ({ num: mulP(x.num, y.num), den: mulP(x.den, y.den) });
const add = (x: Rational, y: Rational, k = 1): Rational => ({
  num: addP(mulP(x.num, y.den), mulP(y.num, x.den), k),
  den: mulP(x.den, y.den),
});
function div(x: Rational, y: Rational): Rational {
  if (isZero(y.num)) throw new InputError('A division by zero');
  return { num: mulP(x.num, y.den), den: mulP(x.den, y.num) };
}
function pow(x: Rational, k: number): Rational {
  let r: Rational = { num: [1], den: [1] };
  for (let i = 0; i < Math.abs(k); i++) r = mul(r, x);
  return k < 0 ? div({ num: [1], den: [1] }, r) : r;
}
const constant = (c: number): Rational => ({ num: [c], den: [1] });

/** A reader of an expression in s (on the reader of 040-parser.ts), one method for each level of its grammar: a sum of
 *  terms, a term of products joined by * and /, a product of powers written side by side, a power of a primary, and
 *  a primary (a number, s, or an expression in parentheses) */
class RationalReader extends TextReader {
  // a primary may follow another without * (a product)
  private startsPrimary(c: string | undefined) {
    return c !== undefined && /[0-9.(s]/.test(c);
  }
  private primary(): Rational {
    if (this.peek() === '(') {
      this.skip();
      const v = this.expr();
      if (this.peek() !== ')') this.fail();
      this.skip();
      return v;
    }
    const num = this.number();
    if (num !== null) return constant(num);
    const name = this.name();
    if (name === 's') return { num: [1, 0], den: [1] };
    throw new InputError('Unknown name "{name}" (write the transfer function in s)', { name });
  }
  private power(): Rational {
    const b = this.primary();
    if (this.peek() !== '^') return b;
    this.skip();
    const e = this.unary(),
      k = trim(e.num).length === 1 && trim(e.den).length === 1 ? e.num.at(-1)! / e.den.at(-1)! : NaN;
    if (!Number.isInteger(k) || Math.abs(k) > 20) throw new InputError('A power must be an integer from −20 to 20');
    return pow(b, k);
  }
  private unary(): Rational {
    const c = this.peek();
    if (c !== '-' && c !== '+') return this.power();
    this.skip();
    const v = this.unary();
    return c === '-' ? mul(constant(-1), v) : v;
  }
  // a product written without *: it binds closer than * and / (1/(s + 1)(s + 2) is 1/((s + 1)(s + 2)))
  private product(): Rational {
    let v = this.unary();
    while (this.startsPrimary(this.peek())) v = mul(v, this.power());
    return v;
  }
  private term(): Rational {
    let v = this.product();
    for (let c = this.peek(); c === '*' || c === '/'; c = this.peek()) {
      this.skip();
      const w = this.product();
      v = c === '/' ? div(v, w) : mul(v, w);
    }
    return v;
  }
  expr(): Rational {
    let v = this.term();
    for (let c = this.peek(); c === '+' || c === '-'; c = this.peek()) {
      this.skip();
      v = add(v, this.term(), c === '+' ? 1 : -1);
    }
    return v;
  }
}

/** The value of an expression in s, as a ratio of polynomials (not yet in its lowest terms) */
export function evalRational(text: string): Rational {
  const src = text.trim();
  if (!src) throw new InputError('Enter a transfer function');
  const r = new RationalReader(src),
    v = r.expr();
  if (r.peek() !== undefined) r.fail();
  if (![...v.num, ...v.den].every(Number.isFinite)) throw new InputError('"{text}" is not finite', { text: src });
  return v;
}

// the roots of a polynomial (the eigenvalues of its companion matrix)
function roots(p: number[]): Complex[] {
  const q = trim(p),
    n = q.length - 1;
  if (n < 1) return [];
  const A = zeros(n, n);
  for (let j = 0; j < n; j++) A[0][j] = -q[j + 1] / q[0];
  for (let k = 1; k < n; k++) A[k][k - 1] = 1;
  return eig(A);
}
// the quotient of p by the monic factor f (the remainder, zero up to rounding, dropped)
function divP(p: number[], f: number[]): number[] {
  const r = p.slice(),
    q: number[] = [];
  for (let k = 0; k + f.length <= r.length; k++) {
    const c = r[k];
    q.push(c);
    f.forEach((x, j) => (r[k + j] -= c * x));
  }
  return q.length ? q : [0];
}
// a root the numerator and the denominator share (to a relative 1e-6), as its real factor: s − a, or s² − 2a s + |z|²
// for a complex pair; null when there is none
function sharedFactor(num: number[], den: number[]): number[] | null {
  const ps = roots(den);
  for (const z of roots(num)) {
    const big = Math.max(1, Math.hypot(z.re, z.im)),
      p = ps.find(p => Math.hypot(p.re - z.re, p.im - z.im) <= 1e-6 * big);
    if (!p) continue;
    const re = (z.re + p.re) / 2,
      im = Math.abs(z.im + p.im) / 2;
    return im <= 1e-9 * big ? [1, -re] : [1, -2 * re, re * re + im * im];
  }
  return null;
}

/** A ratio in its lowest terms: the roots shared by the numerator and the denominator cancelled (to a relative 1e-6),
 *  the denominator monic */
export function lowestTerms(r: Rational): Rational {
  let num = trim(r.num),
    den = trim(r.den);
  if (isZero(den)) throw new InputError('The denominator is zero');
  if (isZero(num)) return { num: [0], den: [1] };
  for (let f = sharedFactor(num, den); f; f = sharedFactor(num, den)) {
    num = divP(num, f);
    den = divP(den, f);
  }
  // the coefficients left from the rounding of the cancelled roots dropped
  const clean = (p: number[]) => {
    const big = Math.max(...p.map(Math.abs));
    return p.map(c => (Math.abs(c) < 1e-8 * big ? 0 : c / den[0]));
  };
  return { num: clean(num), den: clean(den) };
}

/** The entries of a matrix of transfer functions: rows separated by ';' or a new line, entries by commas */
export function parseTfMatrix(text: string): Rational[][] {
  let t = text.trim();
  if (t.startsWith('[')) {
    if (!t.endsWith(']')) throw new InputError('A "]" is missing');
    t = t.slice(1, -1);
  }
  const lines = t
    .split(/[;\n]/)
    .map(r => r.trim())
    .filter(r => r);
  if (!lines.length) throw new InputError('Enter a transfer function');
  const M = lines.map(r => r.split(',').map(e => lowestTerms(evalRational(e))));
  if (M.some(r => r.length !== M[0].length)) throw new InputError('Every row must have the same number of elements');
  return M;
}
