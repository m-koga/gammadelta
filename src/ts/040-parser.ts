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

/** The value of an expression; vars gives the values of the parameters */
export function evalExpr(text: string, vars: Record<string, number> = {}): number {
  const src = text.trim();
  let i = 0;
  const peek = () => {
    while (src[i] === ' ' || src[i] === '\t') i++;
    return src[i];
  };
  const fail = (): never => {
    throw new InputError('Cannot read "{text}"', { text: src });
  };
  function primary(): number {
    const c = peek();
    if (c === '(') {
      i++;
      const v = expr();
      if (peek() !== ')') fail();
      i++;
      return v;
    }
    const num = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(src.slice(i));
    if (num) {
      i += num[0].length;
      return Number(num[0]);
    }
    const name = /^[A-Za-z_]\w*/.exec(src.slice(i));
    if (!name) fail();
    const n = name![0];
    i += n.length;
    if (n in FUNCS) {
      if (peek() !== '(') fail();
      return FUNCS[n](primary());
    }
    if (Object.prototype.hasOwnProperty.call(vars, n)) return vars[n];
    if (n in CONSTS) return CONSTS[n];
    throw new InputError('Unknown name "{name}"', { name: n });
  }
  function power(): number {
    const b = primary();
    if (peek() === '^') {
      i++;
      return b ** unary();
    }
    return b;
  }
  function unary(): number {
    const c = peek();
    if (c === '-' || c === '+') {
      i++;
      const v = unary();
      return c === '-' ? -v : v;
    }
    return power();
  }
  function term(): number {
    let v = unary();
    for (let c = peek(); c === '*' || c === '/'; c = peek()) {
      i++;
      const w = unary();
      v = c === '*' ? v * w : v / w;
    }
    return v;
  }
  function expr(): number {
    let v = term();
    for (let c = peek(); c === '+' || c === '-'; c = peek()) {
      i++;
      const w = term();
      v = c === '+' ? v + w : v - w;
    }
    return v;
  }
  if (!src) throw new InputError('Enter a value');
  const v = expr();
  if (peek() !== undefined) fail();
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

/** A matrix from its text; vars gives the values of the parameters. An empty text (or []) is a matrix with no
 *  elements, given the size rows × cols when they are given */
export function parseMatrix(text: string, vars: Record<string, number> = {}): Mat {
  let t = text.trim();
  if (t.startsWith('[')) {
    if (!t.endsWith(']')) throw new InputError('A "]" is missing');
    t = t.slice(1, -1);
  }
  const lines = t
    .split(/[;\n]/)
    .map(r => r.trim())
    .filter(r => r);
  const M = lines.map(r => splitRow(r).map(e => evalExpr(e, vars)));
  if (M.some(r => r.length !== M[0].length)) throw new InputError('Every row must have the same number of elements');
  return M;
}

/** The text of a matrix, as parseMatrix reads it */
export const matrixText = (M: Mat, fmt: (x: number) => string = x => String(x)): string =>
  '[' + M.map(r => r.map(fmt).join(' ')).join('; ') + ']';
