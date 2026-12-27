// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The format and the TeX of numbers and polynomials =================
   A number as the panels write it (fmtNum), and in TeX; a polynomial (coefficients from the constant upwards, as
   091-tf.ts gives them) and a fraction of two in TeX. The page typesets them with MathJax (407-tex.ts); in the
   computing layer, so that the textbook's Web edition can write the same formulas. */

/** A number as the panels write it: 4 significant digits, an exponent below 10⁻³ and from 10⁵ */
export const fmtNum = (x: number, digits = 4): string =>
  !Number.isFinite(x)
    ? '∞'
    : Math.abs(x) >= 1e5 || (x !== 0 && Math.abs(x) < 1e-3)
      ? x.toExponential(digits - 1)
      : String(+x.toPrecision(digits));

/** A number in TeX: as fmtNum writes it, with 1.2 × 10^{-5} for an exponent */
export function texNum(x: number, digits = 4): string {
  if (Number.isNaN(x)) return '\\text{NaN}';
  if (!Number.isFinite(x)) return x < 0 ? '-\\infty' : '\\infty';
  const s = fmtNum(x, digits),
    m = s.match(/^(-?[\d.]+)e([+-]?\d+)$/);
  return m ? `${m[1]}\\times 10^{${Number(m[2])}}` : s;
}

/** A polynomial in v in TeX, the highest power first; a: the coefficients from the constant upwards */
export function texPoly(a: number[], v = 's'): string {
  const ts = a
    .map((c, k) => ({ c, k }))
    .filter(t => t.c !== 0)
    .reverse();
  if (!ts.length) return '0';
  return ts
    .map((t, i) => {
      const m = Math.abs(t.c),
        sign = t.c < 0 ? (i ? ' - ' : '-') : i ? ' + ' : '',
        pow = t.k === 0 ? '' : t.k === 1 ? v : `${v}^{${t.k}}`,
        coef = t.k > 0 && Math.abs(m - 1) < 1e-12 ? '' : texNum(m);
      return sign + coef + pow;
    })
    .join('');
}

/** A ratio of two polynomials in v in TeX (the numerator alone when the denominator is a constant) */
export const texFrac = (num: number[], den: number[], v = 's'): string =>
  den.length === 1
    ? texPoly(
        num.map(x => x / den[0]),
        v,
      )
    : `\\dfrac{${texPoly(num, v)}}{${texPoly(den, v)}}`;
