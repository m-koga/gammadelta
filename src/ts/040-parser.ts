// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Parser: numbers, expressions with parameters, and matrices =================
   An expression is a number, a parameter (its symbol), a constant (pi) or a function (sqrt, exp, log, sin, cos,
   tan, abs) combined with + - * / ^ and parentheses: m*g*l/(M + m), -b/J, sqrt(k/m).
   A matrix is written as in MATLAB: [0 1; -2 -3]. The rows are separated by ';' or a new line, the elements by spaces
   or commas; the brackets may be left out. As in MATLAB, a space separates two elements except next to a binary
   operator written with spaces on both sides: "1 -2" is two elements, "1 - 2" and "1-2" are one. */
import type { Mat } from './030-matrix.ts';

/** An error of the text the user wrote: message is English (translated with T()), with {name} filled from vars */
export class InputError extends Error {
  vars: Record<string, string | number>;
  constructor(message: string, vars: Record<string, string | number> = {}) {
    super(message);
    this.vars = vars;
  }
}
/** An error caught while reading a text, as an InputError (an unexpected one keeps its message) */
export const asError = (e: unknown): InputError => (e instanceof InputError ? e : new InputError(String(e)));

const FUNCS: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt,
  exp: Math.exp,
  log: Math.log,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  abs: Math.abs,
};
const CONSTS: Record<string, number> = { pi: Math.PI };

/** A reader of a text from its start, on which the readers of expressions are made (here and in the files that read
 *  other kinds of expressions): the next character after spaces, a number, a name */
export class TextReader {
  private i = 0;
  readonly src: string;
  constructor(src: string) {
    this.src = src;
  }
  /** The next character after spaces and tabs (undefined at the end) */
  peek(): string | undefined {
    while (this.src[this.i] === ' ' || this.src[this.i] === '\t') this.i++;
    return this.src[this.i];
  }
  /** Takes the next character */
  skip() {
    this.i++;
  }
  /** Fails: the text cannot be read */
  fail(): never {
    throw new InputError('Cannot read "{text}"', { text: this.src });
  }
  /** The number written next (taken), or null */
  number(): number | null {
    this.peek();
    const m = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(this.src.slice(this.i));
    if (!m) return null;
    this.i += m[0].length;
    return Number(m[0]);
  }
  /** The name written next (taken); fails when there is none */
  name(): string {
    this.peek();
    const n = /^[A-Za-z_]\w*/.exec(this.src.slice(this.i))?.[0] ?? this.fail();
    this.i += n.length;
    return n;
  }
}

// a reader of an expression of numbers, one method for each level of its grammar: a sum of terms, a term of factors
// joined by * and /, a factor with its sign, a power, and a primary (a number, a name, a function of a primary, or an
// expression in parentheses)
class ExprReader extends TextReader {
  private readonly vars: Record<string, number>;
  constructor(src: string, vars: Record<string, number>) {
    super(src);
    this.vars = vars;
  }
  private primary(): number {
    if (this.peek() === '(') {
      this.skip();
      const v = this.expr();
      if (this.peek() !== ')') this.fail();
      this.skip();
      return v;
    }
    const num = this.number();
    if (num !== null) return num;
    const n = this.name();
    if (n in FUNCS) {
      if (this.peek() !== '(') this.fail();
      return FUNCS[n](this.primary());
    }
    if (Object.prototype.hasOwnProperty.call(this.vars, n)) return this.vars[n];
    if (n in CONSTS) return CONSTS[n];
    throw new InputError('Unknown name "{name}"', { name: n });
  }
  private power(): number {
    const b = this.primary();
    if (this.peek() !== '^') return b;
    this.skip();
    return b ** this.unary();
  }
  private unary(): number {
    const c = this.peek();
    if (c !== '-' && c !== '+') return this.power();
    this.skip();
    const v = this.unary();
    return c === '-' ? -v : v;
  }
  private term(): number {
    let v = this.unary();
    for (let c = this.peek(); c === '*' || c === '/'; c = this.peek()) {
      this.skip();
      const w = this.unary();
      v = c === '*' ? v * w : v / w;
    }
    return v;
  }
  expr(): number {
    let v = this.term();
    for (let c = this.peek(); c === '+' || c === '-'; c = this.peek()) {
      this.skip();
      const w = this.term();
      v = c === '+' ? v + w : v - w;
    }
    return v;
  }
}

/** The value of an expression; vars gives the values of the parameters */
export function evalExpr(text: string, vars: Record<string, number> = {}): number {
  const src = text.trim();
  if (!src) throw new InputError('Enter a value');
  const r = new ExprReader(src, vars),
    v = r.expr();
  if (r.peek() !== undefined) r.fail();
  if (!Number.isFinite(v)) throw new InputError('"{text}" is not a finite number', { text: src });
  return v;
}

// the elements of one row of a matrix, split as MATLAB does
function splitRow(row: string): string[] {
  const out: string[] = [];
  let cur = '',
    depth = 0;
  const isOp = (c: string | undefined) => c !== undefined && '+-*/^'.includes(c);
  for (let i = 0; i < row.length; i++) {
    const c = row[i];
    if (c === '(') depth++;
    if (c === ')') depth--;
    if (depth === 0 && c === ',') {
      out.push(cur);
      cur = '';
      continue;
    }
    if (depth === 0 && (c === ' ' || c === '\t')) {
      let j = i;
      while (row[j] === ' ' || row[j] === '\t') j++;
      const next = row[j],
        last = cur.trimEnd().slice(-1);
      // a space is part of the element after an operator or before a binary operator ("a * b", "a - b")
      const joins =
        !cur.trim() ||
        isOp(last) ||
        last === '(' ||
        next === undefined ||
        next === ',' ||
        '*/^'.includes(next) ||
        ((next === '+' || next === '-') && (row[j + 1] === ' ' || row[j + 1] === '\t'));
      if (!joins) {
        out.push(cur);
        cur = '';
      }
      i = j - 1;
      continue;
    }
    cur += c;
  }
  if (cur.trim()) out.push(cur);
  return out.map(s => s.trim());
}

/** The rows of the text of a matrix (the brackets, if any, taken off; rows separated by ';' or a new line; empty rows
 *  left out): also for matrices of other entries, as transfer functions */
export function matrixRows(text: string): string[] {
  let t = text.trim();
  if (t.startsWith('[')) {
    if (!t.endsWith(']')) throw new InputError('A "]" is missing');
    t = t.slice(1, -1);
  }
  return t
    .split(/[;\n]/)
    .map(r => r.trim())
    .filter(r => r);
}

/** A matrix from its text; vars gives the values of the parameters. An empty text (or []) is a matrix with no
 *  elements, given the size rows × cols when they are given */
export function parseMatrix(text: string, vars: Record<string, number> = {}): Mat {
  const M = matrixRows(text).map(r => splitRow(r).map(e => evalExpr(e, vars)));
  if (M.some(r => r.length !== M[0].length)) throw new InputError('Every row must have the same number of elements');
  return M;
}

/** The text of a matrix, as parseMatrix reads it */
export const matrixText = (M: Mat, fmt: (x: number) => string = x => String(x)): string =>
  '[' + M.map(r => r.map(fmt).join(' ')).join('; ') + ']';
