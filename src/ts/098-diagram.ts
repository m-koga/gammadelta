// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The block diagram of the control system =================
   diagramOf draws the block diagram of the parts (or, in the mode Generalized plant, 097-diagram-plant.ts), shorter
   without the parts the settings do not use. The row, left to right: r -> [prefilter F] -> summing point -> e -> the
   controller (096-diagram-controller.ts; a digital controller in a dashed box with a sampler and a zero-order hold)
   -> [the saturation of the input] -> u -> [gain error I + E at the input] -> the plant G (named only "Plant") -> [gain error at the output] -> y, fed
   back below to the summing point; a disturbance d is added at the input or at the output of the plant, the
   measurement noise n to y on its way back. The set of plants is drawn as the uncertainty W Δ in a branch above the plant: from
   u into the input of G (relative error) or from u to the output of G (additive error). */
import { T } from './020-i18n.ts';
import {
  BH,
  block,
  esc,
  factorsText,
  IT,
  MID,
  pen,
  SMALL,
  subText,
  sumPoint,
  textW,
  type DiagramParts,
  type Pen,
} from './094-block-diagram.ts';
import { controller, controllerExtent, weights } from './096-diagram-controller.ts';
import { plantDiagram } from './097-diagram-plant.ts';

// the sampler of a digital controller: a switch on the line of e from x; returns where it ends and the left of the
// box of the digital controller
function sampler(d: Pen, x: number, Y: number): { x: number; boxL: number } {
  const boxL = x + 30;
  d.line([x, Y, boxL + 4, Y], false);
  d.line([boxL + 4, Y, boxL + 20, Y - 10], false);
  d.line([boxL + 22, Y, boxL + 42, Y], false);
  return { x: boxL + 42, boxL };
}
// the zero-order hold after the controller from x, and the dashed box of the digital controller around the sampler,
// the controller and the hold; returns the right of the box
function holdAndBox(d: Pen, p: DiagramParts, x: number, Y: number, boxL: number, top: number, bottom: number) {
  d.line([x, Y, x + 24, Y]);
  x = block(
    d,
    x + 26,
    Y,
    Math.max(56, textW(T('ZOH'), 15) + 18),
    esc(T('ZOH')),
    '',
    'discTs',
    'Reduction and implementation',
    '',
  );
  const boxR = x + 10,
    t = esc(T('Digital controller (Ts = {T} s)', { T: String(p.Ts) }));
  d.dashed(boxL - 8, top, boxR - boxL + 8, bottom + 8 - top);
  d.text(boxL - 4, top - 5, t, SMALL);
  d.go(boxL - 8, top - 18, boxR - boxL + 8, 18, 'discTs', 'Reduction and implementation');
  return boxR;
}
// the block of the saturation of the input after x on the row Y; returns its right end
function saturation(d: Pen, x: number, Y: number): number {
  const sl = x + 26;
  d.line([x, Y, sl - 2, Y]);
  d.rect(sl, Y - 20, 56, 40);
  d.line([sl + 9, Y + 11, sl + 20, Y + 11, sl + 36, Y - 11, sl + 47, Y - 11], false, ' stroke-width="1.4"');
  d.text(sl + 28, Y - 27, esc(T('Saturation')), MID + SMALL);
  d.go(sl, Y - 20, 56, 40, 'satOn', 'Actuator saturation');
  return sl + 56;
}
// the uncertainty above the row from the branch of u at x: W then Δ; returns the right end of Δ
function uncertaintyBranch(d: Pen, p: DiagramParts, x: number, UY: number): number {
  const wname = p.unc === 'mult' ? subText('W', 'I') : subText('W', 'A');
  let e = block(d, x + 26, UY, 52, wname, '', 'uncOn', 'Uncertainty of the plant');
  d.line([e, UY, e + 22, UY]);
  e = block(d, e + 24, UY, 46, 'Δ', '', 'uncOn', 'Uncertainty of the plant');
  d.text(e + 6, UY - 24, esc(T('‖Δ‖∞ ≤ 1')), SMALL);
  return e;
}
// the plant on the row from x, with the gain errors and the summing point of the uncertainty (after wEnd, the end of
// its branch, at the height UY) before (relative) or after (additive) it; returns the right end
function plantRow(d: Pen, p: DiagramParts, x: number, Y: number, UY: number, wEnd: number): number {
  // a block of the row after a line from x
  const next = (w: number, text: string, above: string, id: string, name: string) => {
    d.line([x, Y, x + 30, Y]);
    x = block(d, x + 32, Y, w, text, above, id, name);
  };
  // the summing point of the uncertainty, after x and below the end of its branch
  const uncSum = () => {
    const cx = Math.max(x + 40, wEnd + 24);
    d.line([x, Y, cx - 13, Y]);
    d.line([wEnd, UY, cx, UY, cx, Y - 13]);
    sumPoint(d, cx, Y, { from: 'above', sign: '+' });
    x = cx + 12;
  };
  // the summing point of the disturbance d, from above
  const distSum = () => {
    const cx = x + 50;
    d.line([x, Y, cx - 13, Y]);
    d.line([cx, Y - 44, cx, Y - 13]);
    sumPoint(d, cx, Y, { from: 'above', sign: '+' });
    d.text(cx + 7, Y - 34, 'd', IT);
    d.go(cx - 10, Y - 50, 30, 26, 'distKind', 'Disturbance');
    x = cx + 12;
  };
  const gerrAbove = T('Gain error'),
    gerrW = Math.max(64, textW(gerrAbove, 11) + 12);
  if (p.dist === 'input') distSum();
  if (p.gerr === 'input') next(gerrW, 'I + E', gerrAbove, 'gerrOn', 'Gain error');
  if (p.unc === 'mult') uncSum();
  // the plant, named only "Plant" (not its example), with the parameter varied
  const pname = T('Plant'),
    pw = Math.max(84, textW(pname, 11) + 16);
  next(pw, 'G(s)', pname, 'plantSel', 'Plant');
  if (p.vary) {
    const t = `${esc(p.vary.sym)} × ${esc(factorsText(p.vary.factors))}`;
    d.text(x - pw / 2, Y + BH / 2 + 15, t, MID + SMALL);
    d.go(x - pw, Y + BH / 2 + 2, pw, 18, 'varyOn', 'Vary a parameter of the plant');
  }
  if (p.gerr === 'output') next(gerrW, 'I + E', gerrAbove, 'gerrOn', 'Gain error');
  if (p.unc === 'add') uncSum();
  if (p.dist === 'output') distSum();
  return x;
}
// the feedback from the branch of y at yb with the measurement noise n added from below on its way back (y + n) to the
// summing point of the error at sx (the signal goes from right to left)
function noiseSum(d: Pen, yb: number, Y: number, FB: number, sx: number) {
  const cx = yb - 44;
  d.line([yb, Y, yb, FB, cx + 13, FB]);
  d.sum(cx, FB);
  d.text(cx + 15, FB - 6, '+', ' font-size="12"');
  d.text(cx + 5, FB + 28, '+', ' font-size="13"');
  d.line([cx, FB + 42, cx, FB + 13]);
  d.text(cx + 8, FB + 40, 'n', IT);
  d.go(cx - 10, FB + 22, 30, 26, 'noiseSd', 'Measurement noise');
  d.line([cx - 13, FB, sx, FB, sx, Y + 13]);
}
// y from x, the weights of mixed sensitivity below the row, the feedback to the summing point at sx, and the sizes of
// the signals; returns the width and height of the drawing
function feedback(d: Pen, p: DiagramParts, x: number, Y: number, sx: number, uX: number, below: number) {
  const yb = x + 40,
    mix = p.ctrl === 'mixsyn',
    WY = below + 30,
    FB = mix ? WY + BH / 2 + 34 : below + 22,
    // the room of the noise below the feedback
    nn = p.noise ? 40 : 0;
  let end = yb + 40;
  d.text(x + 12, Y - 8, 'y', IT);
  if (mix) {
    const wt = weights(d, p, Y, WY, sx + 26, uX + 14, yb);
    d.text(sx, FB + 20 + nn, esc(wt.text), SMALL);
    end = Math.max(end, wt.end + 10, sx + textW(wt.text, 11));
  }
  d.line([x, Y, yb + 40, Y]);
  d.dot(yb, Y);
  if (p.noise) noiseSum(d, yb, Y, FB, sx);
  else d.line([yb, Y, yb, FB, sx, FB, sx, Y + 13]);
  // the sizes of the signals of a multivariable plant
  const noteY = FB + (mix ? 40 : 26) + nn;
  if (p.p > 1 || p.m > 1) d.text(12, noteY, esc(T('r, e, y: {p} signals; u: {m} signals', { p: p.p, m: p.m })), SMALL);
  return { w: end + 20, h: p.p > 1 || p.m > 1 ? noteY + 10 : FB + (mix ? 30 : 16) + nn };
}

/** The block diagram of the parts: its SVG, width and height */
export function diagramOf(p: DiagramParts): { svg: string; w: number; h: number } {
  if (p.mode === 'plant') return plantDiagram(p);
  const d = pen(),
    up = p.unc !== 'none',
    ext = controllerExtent(p),
    dig = p.Ts > 0,
    // the row (below the controller and its box, and the branch of the uncertainty above it)
    Y = Math.max(up ? 128 : 66, ext.up + (dig ? 34 : 14)),
    UY = 44;
  let cur = 24;
  d.text(12, Y - 8, 'r', IT);
  // the reference: to its section of the settings
  d.go(4, Y - 26, 26, 30, 'refKind', 'Reference');
  // the prefilter
  if (p.pre > 0) {
    d.line([cur, Y, cur + 28, Y]);
    const above = T('Prefilter');
    cur = block(d, cur + 30, Y, Math.max(60, textW(above, 11) + 12), 'F(s)', above, 'preWf', 'Prefilter');
  }
  // the summing point of the error
  const sx = cur + 40;
  d.line([cur, Y, sx - 13, Y]);
  sumPoint(d, sx, Y, { from: 'below', sign: '−' });
  cur = sx + 12;
  d.text(cur + 10, Y - 8, 'e', IT);
  // the controller, in the box of the digital controller with a sampler and a zero-order hold
  let boxL = 0;
  if (dig) ({ x: cur, boxL } = sampler(d, cur, Y));
  else {
    d.line([cur, Y, cur + 40, Y], false);
    cur += 40;
  }
  const c = controller(d, p, cur, Y);
  cur = c.right;
  if (dig) cur = holdAndBox(d, p, cur, Y, boxL, Y - ext.up - 2, c.bottom);
  // the saturation of the input: its block with the curve of a limit, named above it (as LambdaPhi)
  if (p.sat) cur = saturation(d, cur, Y);
  // u, and the branch of u to the uncertainty
  const uX = cur;
  d.text(cur + 12, Y - 8, 'u', IT);
  let x = cur,
    wEnd = 0;
  if (up) {
    x = cur + 34;
    d.line([cur, Y, x, Y], false);
    d.dot(x, Y);
    d.line([x, Y, x, UY, x + 24, UY]);
    wEnd = uncertaintyBranch(d, p, x, UY);
  }
  x = plantRow(d, p, x, Y, UY, wEnd);
  const below = Math.max(c.bottom + (dig ? 12 : 4), Y + BH / 2 + (p.vary ? 22 : 4)),
    f = feedback(d, p, x, Y, sx, uX, below);
  return { svg: d.svg(f.w, f.h), w: f.w, h: f.h };
}
