// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The block diagram of the controller =================
   The controller on the row of the block diagram, its structure in a dashed box named after its kind with the values
   of its parameters under it: the PID controller as its parallel terms K_P, K_I/s, K_D s/(τs + 1) (those not zero);
   the decoupler as the PID controller then G(0)⁻¹; the compensator of loop shaping as its elements in series (gain,
   PI, lead or lag, notch, filter: those used); H∞ loop shaping as K∞ then the shaping weight W₁ (its elements, and
   G(0)⁻¹ when aligned); the H∞ mixed-sensitivity controller as K(s), with the weights it is designed for, W_S on e,
   W_u on u and W_T on y, drawn below the row with their outputs z₁, z₂, z₃. */
import { ctrlDef } from './059-kinds.ts';
import { T } from './020-i18n.ts';
import {
  BH,
  block,
  esc,
  fracBlock,
  G0INV,
  IT,
  SMALL,
  subText,
  supText,
  textBlock,
  val,
  type DiagramParts,
  type Elem,
  type Pen,
} from './094-block-diagram.ts';

// the elements of the compensator of loop shaping that are used (a frequency of 0 leaves its element out)
function shapeElems(q: Record<string, number>): { elems: Elem[]; values: string[] } {
  const elems: Elem[] = [{ num: 'k', above: T('Gain') }],
    values = [`k = ${val(q.k)}`];
  if (q.wi > 0) {
    elems.push({ num: `s + ${subText('ω', 'I')}`, den: 's', above: T('PI') });
    values.push(`ω_I = ${val(q.wi)}`);
  }
  if (q.wm > 0 && q.alpha !== 1) {
    elems.push({
      num: `1 + √α s/${subText('ω', 'm')}`,
      den: `1 + s/(√α ${subText('ω', 'm')})`,
      above: T(q.alpha > 1 ? 'Lead' : 'Lag'),
    });
    values.push(`ω_m = ${val(q.wm)}`, `α = ${val(q.alpha)}`);
  }
  if (q.wn > 0) {
    elems.push({
      num: `s² + 2${subText('ζ', 'z')} ${subText('ω', 'n')} s + ${supText(subText('ω', 'n'), '2')}`,
      den: `s² + 2${subText('ζ', 'p')} ${subText('ω', 'n')} s + ${supText(subText('ω', 'n'), '2')}`,
      above: T('Notch'),
    });
    values.push(`ω_n = ${val(q.wn)}`, `ζ_z = ${val(q.zz)}`, `ζ_p = ${val(q.zp)}`);
  }
  if (q.wf > 0) {
    elems.push({ num: '1', den: `s/${subText('ω', 'f')} + 1`, above: T('Filter') });
    values.push(`ω_f = ${val(q.wf)}`);
  }
  return { elems, values };
}
// the terms of the PID controller that are not zero (at least the proportional one)
function pidTerms(q: Record<string, number>): Elem[] {
  const t: Elem[] = [];
  if (q.kp !== 0 || (q.ki === 0 && q.kd === 0)) t.push({ num: subText('K', 'P'), above: '' });
  if (q.ki !== 0) t.push({ num: subText('K', 'I'), den: 's', above: '' });
  if (q.kd !== 0) t.push({ num: `${subText('K', 'D')} s`, den: 'τs + 1', above: '' });
  return t;
}
/** How far the controller reaches above and below the row (px) */
export function controllerExtent(p: DiagramParts): { up: number; down: number } {
  // the name of its box and the line of its values
  const box = 30,
    vals = 18 + (p.red > 0 ? 16 : 0);
  if (p.ctrl === 'pid' || p.ctrl === 'decouple') {
    const half = (pidTerms(p.pid).length - 1) * 26 + BH / 2;
    return { up: half + box, down: half + 10 + vals };
  }
  const nested = p.ctrl === 'hinfls' ? 18 : 0;
  return { up: BH / 2 + 16 + box + nested, down: BH / 2 + 10 + nested + vals };
}
// elements in series from x on the row y, each after an arrow; returns the right end of the last
function inSeries(d: Pen, elems: Elem[], x: number, y: number): number {
  for (const e of elems) {
    d.line([x, y, x + 20, y]);
    x += 22;
    x = e.den
      ? fracBlock(d, x, y, e.num, e.den, e.above, 'ctrlSel', 'Controller')
      : textBlock(d, x, y, e.num, e.above, 'ctrlSel', 'Controller');
  }
  return x;
}
// the PID controller from x (and the decoupler G(0)⁻¹ after it): its parallel terms branched from e and summed into
// u; the values of its parameters added to values; returns the right end
function pidParallel(d: Pen, p: DiagramParts, x: number, y: number, values: string[]): number {
  const terms = pidTerms(p.pid),
    n = terms.length,
    bx = x + 16,
    ys = terms.map((_, i) => y + (i - (n - 1) / 2) * 52),
    w = Math.max(...terms.map(t => (t.den ? 70 : 52)));
  if (n > 1) {
    d.dot(bx, y);
    d.line([x, y, bx, y], false);
  }
  const sxs = bx + 24 + w + 30;
  terms.forEach((t, i) => {
    const yi = ys[i];
    d.line([bx, y, bx, yi, bx + 22, yi]);
    if (t.den) fracBlock(d, bx + 24, yi, t.num, t.den, '', 'ctrlSel', 'Controller', w);
    else block(d, bx + 24, yi, w, t.num, '', 'ctrlSel', 'Controller');
    if (n > 1)
      d.line(yi === y ? [bx + 24 + w, y, sxs - 12, y] : [bx + 24 + w, yi, sxs, yi, sxs, yi < y ? y - 12 : y + 12]);
  });
  if (n > 1) {
    d.sum(sxs, y);
    x = sxs + 12;
  } else x = bx + 24 + w;
  values.push(`K_P = ${val(p.pid.kp)}`, `K_I = ${val(p.pid.ki)}`);
  if (p.pid.kd !== 0) values.push(`K_D = ${val(p.pid.kd)}`, `τ = ${val(p.pid.tau)}`);
  if (p.ctrl === 'decouple') {
    d.line([x, y, x + 22, y]);
    x = textBlock(d, x + 24, y, G0INV, T('Decoupler'), 'ctrlSel', 'Controller');
  }
  return x;
}
// H∞ loop shaping from x: K∞, then the shaping weight W₁ in a box of its own; returns the right end
function loopShaping(d: Pen, p: DiagramParts, x: number, y: number, values: string[]): number {
  x = inSeries(d, [{ num: subText('K', '∞') + '(s)', above: '' }], x, y);
  // (the arrow into the first element of W₁: inSeries)
  d.line([x, y, x + 32, y], false);
  x += 32;
  const wl = x - 10,
    s = shapeElems(p.shape);
  x = inSeries(d, s.elems, x, y);
  if (p.align) {
    d.line([x, y, x + 20, y]);
    x = textBlock(d, x + 22, y, G0INV, '', 'ctrlSel', 'Controller');
  }
  const wt = y - BH / 2 - 26;
  d.dashed(wl, wt, x + 10 - wl, BH + 46);
  d.text(wl + 4, wt - 4, esc(T('Shaping weight W₁')), SMALL);
  values.push(...s.values);
  return x + 10;
}
// the structure of the controller of the parts from x on the row y; returns its right end
function structure(d: Pen, p: DiagramParts, x: number, y: number, values: string[]): number {
  if (p.ctrl === 'pid' || p.ctrl === 'decouple') return pidParallel(d, p, x, y, values);
  if (p.ctrl === 'shape') {
    const s = shapeElems(p.shape);
    values.push(...s.values);
    return inSeries(d, s.elems, x, y);
  }
  if (p.ctrl === 'hinfls') return loopShaping(d, p, x, y, values);
  // the H∞ controller of mixed sensitivity (its weights below the row: weights), in a box wide enough for the weight
  // on e below it
  d.line([x, y, x + 52, y]);
  return textBlock(d, x + 54, y, 'K(s)', '', 'ctrlSel', 'Controller');
}
// the controller from x on the row y: its structure in a dashed box named after its kind, the values of its
// parameters under it; returns where u leaves it
export function controller(d: Pen, p: DiagramParts, x0: number, y: number) {
  const ext = controllerExtent(p),
    values: string[] = [],
    x = structure(d, p, x0, y, values);
  // the box of the controller, named after its kind, and the values of its parameters under it
  const right = Math.max(x + 12, p.ctrl === 'mixsyn' ? x0 + 170 : 0),
    top = y - ext.up + 16,
    bottom = y + ext.down - (p.red > 0 ? 34 : 18);
  d.dashed(x0, top, right - x0, bottom - top);
  d.text(x0 + 4, top - 5, esc(T(ctrlDef(p.ctrl).short)), SMALL);
  d.go(x0, top - 18, right - x0, 18, 'ctrlSel', 'Controller');
  if (values.length) d.text(x0 + 4, bottom + 14, esc(values.join(', ')), SMALL);
  // the reduced controller (for H∞ loop shaping its K∞)
  if (p.red > 0) {
    const t = esc(T('Reduced to order {n}', { n: p.red }));
    d.text(x0 + 4, bottom + 30, t, SMALL);
    d.go(x0, bottom + 18, right - x0, 16, 'redOrder', 'Reduction and implementation');
  }
  d.line([x, y, right, y], false);
  return { left: x0, right, bottom: bottom + (values.length ? 18 : 0) + (p.red > 0 ? 16 : 0) };
}

// the weights of mixed sensitivity on e, u and y, on the row wy below the main row y (taps at xe, xu, xy); returns
// the right end of the drawing and the text of the design and of the values of the weights (written under the feedback)
export function weights(
  d: Pen,
  p: DiagramParts,
  y: number,
  wy: number,
  xe: number,
  xu: number,
  xy: number,
): { end: number; text: string } {
  const q = p.w,
    items: [number, string, string, string, string][] = [
      [xe, subText('W', 'S'), `${subText('ω', 'B')}`, `M s + A ${subText('ω', 'B')}`, subText('z', '1')],
      [xu, subText('W', 'u'), subText('w', 'u'), '', subText('z', '2')],
      [
        xy,
        subText('W', 'T'),
        `s + ${subText('ω', 'T')}/${subText('M', 'T')}`,
        `${subText('A', 'T')}s + ${subText('ω', 'T')}`,
        subText('z', '3'),
      ],
    ];
  let end = 0;
  for (const [tx, name, num, den, z] of items) {
    // (y: its branch from the feedback, which goes down from the same point)
    if (tx === xy) d.dot(tx, wy);
    else {
      d.dot(tx, y);
      d.line([tx, y, tx, wy], false);
    }
    d.line([tx, wy, tx + 20, wy]);
    const r = den
      ? fracBlock(d, tx + 22, wy, num, den, '', 'ctrlSel', 'Controller')
      : textBlock(d, tx + 22, wy, num, '', 'ctrlSel', 'Controller');
    d.text(tx + 26, wy - BH / 2 - 5, name, IT + ' font-size="12"');
    d.line([r, wy, r + 26, wy]);
    d.text(r + 30, wy + 5, z, IT);
    end = Math.max(end, r + 48);
  }
  const t = `${esc(T('Weights of the design'))}: ‖[W_S S; W_u KS; W_T T]‖∞ < γ  (ω_B = ${val(q.wb)}, M = ${val(q.M)}, A = ${val(q.A)}, w_u = ${val(q.wu)}, ω_T = ${val(q.wt)}, M_T = ${val(q.MT)}, A_T = ${val(q.AT)})`;
  return { end, text: t };
}
