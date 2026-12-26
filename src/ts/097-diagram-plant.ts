// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The block diagram of the generalized plant =================
   The generalized plant P of the settings with its controller below it (the standard problem F_l(P, K)): for H∞ loop
   shaping the plant of the robust stabilization of the normalized coprime factors of G_s = G W₁ (w₁ at the input of
   G_s, w₂ at its output, z = [y_s; u_s], the controller K∞); for the other controllers the plant of mixed sensitivity
   (w = r, z = [W_S e; W_u u; W_T G u], y = e), with the uncertainty of the set of plants (z_Δ = W_I G u, G u + w_Δ,
   Δ above P) for a single loop. The same plant as 093-genplant.ts computes. */
import { ctrlDef } from './059-kinds.ts';
import { T } from './020-i18n.ts';
import {
  BH,
  block,
  esc,
  fracBlock,
  IT,
  pen,
  SMALL,
  subText,
  sumPoint,
  textBlock,
  textW,
  type DiagramParts,
  type Elem,
  type Pen,
} from './094-block-diagram.ts';

// T: Generalized plant P
// T: the reference
// T: the set of plants
// a line drawn over the lines it crosses, with a gap in them (a white line under it)
function bridge(d: Pen, pts: number[], arrow = true) {
  d.line(pts, false, ' stroke="#fff" stroke-width="7"');
  d.line(pts, arrow);
}
// the output of P on the row y from x to the right edge xr of the drawing, with its name
function output(d: Pen, x: number, y: number, xr: number, name: string) {
  d.line([x, y, xr, y]);
  d.text(xr + 6, y + 5, name, IT);
}
// the weights of the mixed-sensitivity problem (W_S, W_u, W_T) and the weight of the set of plants
const WS: Elem = { num: subText('ω', 'B'), den: `M s + A ${subText('ω', 'B')}`, above: '' },
  WU: Elem = { num: subText('w', 'u'), above: '' },
  WT: Elem = {
    num: `s + ${subText('ω', 'T')}/${subText('M', 'T')}`,
    den: `${subText('A', 'T')}s + ${subText('ω', 'T')}`,
    above: '',
  },
  WI: Elem = { num: `τ s + ${subText('r', '0')}`, den: `(τ/${subText('r', '∞')}) s + 1`, above: '' };
// the width of the block of an element
const elemW = (e: Elem) => {
  const plain = (t: string) => t.replace(/<[^>]+>/g, '');
  return e.den
    ? Math.max(52, textW(plain(e.num), 13) + 18, textW(plain(e.den), 13) + 18)
    : Math.max(52, textW(plain(e.num), 15) + 22);
};
// an element as a block at x on the row y, its name above it; returns its right edge
const elemAt = (d: Pen, e: Elem, x: number, y: number, name: string, id: string, title: string, w = elemW(e)) => {
  const r = e.den ? fracBlock(d, x, y, e.num, e.den, '', id, title, w) : block(d, x, y, w, e.num, '', id, title);
  d.text(x + 4, y - BH / 2 - 5, name, IT + ' font-size="12"');
  return r;
};

/** The generalized plant P of the settings with its controller below it (the standard problem F_l(P, K)): for H∞
 *  loop shaping the plant of the robust stabilization of the normalized coprime factors of G_s = G W₁ (w₁ at the
 *  input of G_s, w₂ at its output, z = [y_s; u_s], the controller K∞); for the other controllers the plant of mixed
 *  sensitivity (w = r, z = [W_S e; W_u u; W_T G u], y = e), with the uncertainty of the set of plants
 *  (z_Δ = W_I G u, G u + w_Δ, Δ above P) for a single loop */
export function plantDiagram(p: DiagramParts): { svg: string; w: number; h: number } {
  return p.ctrl === 'hinfls' ? ncfPlant(p) : mixedPlant(p);
}
// the places of the drawing of the plant of mixed sensitivity: the left and right of the box of P, its top and
// bottom, the rows (Δ, W_I, e, G u, u, K), the summing points, the branches, the blocks and the outputs
function mixedLayout(p: DiagramParts) {
  const unc = p.unc !== 'none',
    BL = 76,
    T0 = unc ? 118 : 40,
    R0 = T0 + 34,
    R1 = unc ? R0 + 58 : T0 + 40,
    R2 = R1 + 78,
    R3 = R2 + 62,
    bottom = R3 + 34,
    SX = BL + 64,
    BU = BL + 26,
    pname = T('Plant'),
    gw = Math.max(70, textW(pname, 11) + 12),
    XG = BU + 44,
    GR = XG + gw,
    BG = GR + 24,
    SD = BG + 46,
    BY = unc ? SD + 40 : GR + 32,
    ww = Math.max(...[WS, WU, WT, ...(unc ? [WI] : [])].map(elemW)),
    XW = Math.max(SX + 46 + 130, BY + 46),
    WR = XW + ww,
    BR = WR + 34,
    XO = BR + 46;
  return {
    unc,
    BL,
    T0,
    RD: 46,
    R0,
    R1,
    R2,
    R3,
    bottom,
    RK: bottom + 54,
    SX,
    BE: SX + 46,
    BU,
    pname,
    gw,
    XG,
    GR,
    BG,
    SD,
    BY,
    ww,
    XW,
    WR,
    BR,
    XO,
    yTop: T0 - 20,
    XM: XO + 44,
  };
}
type MixedLayout = ReturnType<typeof mixedLayout>;
// the uncertainty: z_Δ = W_I G u out of P to Δ above it, w_Δ = Δ z_Δ back into P (the lines that cross others drawn
// over them with a gap); Δ right of the summing point of w_Δ: z_Δ into its right side, w_Δ from its left side down
// to the sum
function uncertaintyChannel(d: Pen, c: MixedLayout) {
  const DX = c.SD + 70;
  elemAt(d, WI, c.XW, c.R0, subText('W', 'I'), 'uncOn', 'Uncertainty of the plant', c.ww);
  d.line([c.WR, c.R0, c.XO - 20, c.R0, c.XO - 20, c.RD, DX + 62, c.RD]);
  d.text(c.WR + 6, c.R0 - 6, subText('z', 'Δ'), IT);
  block(d, DX, c.RD, 60, 'Δ', T('the set of plants'), 'uncOn', 'Uncertainty of the plant');
  d.text(DX + 66, c.RD + 18, esc(T('‖Δ‖∞ ≤ 1')), SMALL);
  bridge(d, [c.BG, c.R2, c.BG, c.R0, c.XW - 2, c.R0]);
  bridge(d, [DX, c.RD, c.SD, c.RD, c.SD, c.R2 - 13]);
  d.text(c.SD + 6, c.R0 + 30, subText('w', 'Δ'), IT);
}
// the notes under the drawing from the height h (the problem, the uncertainty, the sizes of the signals); returns the
// height under them
function mixedNotes(d: Pen, p: DiagramParts, c: MixedLayout, h: number): number {
  const t =
    p.ctrl === 'mixsyn'
      ? `z = [W_S e; W_u u; W_T G u], y = e: ${T('the controller makes')} ‖F_l(P, K)‖∞ < γ`
      : `z = [W_S e; W_u u; W_T G u], y = e: ‖F_l(P, K)‖∞ ${T('measures the weighted performance of the controller')}`;
  d.text(c.BL - 60, h, esc(t), SMALL);
  h += 16;
  if (c.unc) {
    d.text(c.BL - 60, h, esc(`z_Δ = W_I G u, w_Δ = Δ z_Δ (${T('the uncertainty of the set of plants')})`), SMALL);
    h += 16;
  }
  if (p.p > 1 || p.m > 1) {
    d.text(c.BL - 60, h, esc(T('r, e, y: {p} signals; u: {m} signals', { p: p.p, m: p.m })), SMALL);
    h += 16;
  }
  return h;
}
// the plant of mixed sensitivity, with the uncertainty of the set of plants for a single loop
function mixedPlant(p: DiagramParts): { svg: string; w: number; h: number } {
  const d = pen(),
    c = mixedLayout(p),
    { BL, T0, R1, R2, R3, SX, BE, BU, XG, GR, BG, SD, BY, XW, WR, BR, XO, ww } = c;
  // the box of P
  d.dashed(BL, T0, BR - BL, c.bottom - T0);
  d.text(BL + 6, T0 + 16, esc(T('Generalized plant P')), SMALL);
  // w (the reference) into the summing point of e; e to W_S, z₁
  d.line([BL - 46, R1, SX - 13, R1]);
  d.text(BL - 60, R1 + 5, 'w', IT);
  d.text(BL - 40, R1 + 20, esc(`(= r: ${T('the reference')})`), SMALL);
  sumPoint(d, SX, R1, { from: 'below', sign: '−' });
  d.line([SX + 12, R1, XW - 2, R1]);
  d.text(SX + 18, R1 - 7, 'e', IT);
  d.dot(BE, R1);
  elemAt(d, WS, XW, R1, subText('W', 'S'), 'ctrlSel', 'Controller', ww);
  output(d, WR, R1, XO, subText('z', '1'));
  // u (from K below): to G, to W_u (z₂)
  d.dot(BU, R2);
  d.line([BU, R2, XG - 2, R2]);
  block(d, XG, R2, c.gw, 'G(s)', c.pname, 'plantSel', 'Plant');
  d.line([BU, R2, BU, R3, XW - 2, R3]);
  elemAt(d, WU, XW, R3, subText('W', 'u'), 'ctrlSel', 'Controller', ww);
  output(d, WR, R3, XO, subText('z', '2'));
  // G u: (with the uncertainty: its tap to W_I, the summing point of w_Δ) to W_T (z₃) and back to e
  if (c.unc) {
    d.line([GR, R2, SD - 13, R2]);
    d.dot(BG, R2);
    sumPoint(d, SD, R2, { from: 'above', sign: '+' });
    d.line([SD + 12, R2, BY, R2], false);
  } else d.line([GR, R2, BY, R2], false);
  d.dot(BY, R2);
  d.line([BY, R2, XW - 2, R2]);
  elemAt(d, WT, XW, R2, subText('W', 'T'), 'ctrlSel', 'Controller', ww);
  output(d, WR, R2, XO, subText('z', '3'));
  const mid = (R1 + R2) / 2;
  d.line([BY, R2, BY, mid, SX, mid, SX, R1 + 13]);
  // y = e out of P, to K below; u from K into P
  const kname = T(ctrlDef(p.ctrl).short),
    kw = Math.max(52, textW('K(s)', 15) + 22, textW(kname, 11) + 10),
    KX = (BL + BR) / 2 - kw / 2;
  d.line([BE, R1, BE, c.yTop, c.XM, c.yTop, c.XM, c.RK, KX + kw + 2, c.RK]);
  d.text(BE + 6, c.yTop - 6, 'y = e', IT);
  textBlock(d, KX, c.RK, 'K(s)', kname, 'ctrlSel', 'Controller');
  d.line([KX, c.RK, BL - 30, c.RK, BL - 30, R2, BU, R2], false);
  d.text(BL - 24, R2 - 8, 'u', IT);
  if (c.unc) uncertaintyChannel(d, c);
  const h = mixedNotes(d, p, c, c.RK + BH / 2 + 22);
  return { svg: d.svg(c.XM + 40, h), w: c.XM + 40, h };
}
function ncfPlant(p: DiagramParts): { svg: string; w: number; h: number } {
  const d = pen(),
    BL = 76,
    T0 = 70,
    Rb = T0 + 34,
    Ra = Rb + 34,
    R1 = Ra + 60,
    R2 = R1 + 62,
    bottom = R2 + 32,
    RK = bottom + 54,
    BU = BL + 26,
    S1 = BU + 46,
    pname = T('Plant'),
    gw = Math.max(70, textW(pname, 11) + 12),
    XW1 = S1 + 34,
    W1R = XW1 + 70,
    XG = W1R + 30,
    GR = XG + gw,
    S2 = GR + 40,
    BY = S2 + 40,
    BR = BY + 60,
    XO = BR + 40,
    yTop = T0 - 26,
    XM = XO + 50;
  d.dashed(BL, T0, BR - BL, bottom - T0);
  d.text(BL + 6, T0 + 16, esc(T('Generalized plant P')), SMALL);
  // w₂ and w₁ from the left, into the output and the input of G_s
  d.line([BL - 46, Rb, S2, Rb, S2, R1 - 13]);
  d.text(BL - 64, Rb + 5, subText('w', '2'), IT);
  d.line([BL - 46, Ra, S1, Ra, S1, R1 - 13]);
  d.text(BL - 64, Ra + 5, subText('w', '1'), IT);
  // u_s (from K∞ below): to z₂, into the input of G_s = G W₁
  d.dot(BU, R1);
  d.line([BU, R1, S1 - 13, R1]);
  sumPoint(d, S1, R1, { from: 'above', sign: '+' });
  d.line([S1 + 12, R1, XW1 - 2, R1]);
  block(d, XW1, R1, 70, subText('W', '1') + '(s)', T('Shaping weight W₁'), 'ctrlSel', 'Controller');
  d.line([W1R, R1, XG - 2, R1]);
  block(d, XG, R1, gw, 'G(s)', pname, 'plantSel', 'Plant');
  d.line([GR, R1, S2 - 13, R1]);
  sumPoint(d, S2, R1, { from: 'above', sign: '+' });
  d.line([S2 + 12, R1, BY, R1], false);
  d.dot(BY, R1);
  output(d, BY, R1, XO, `${subText('z', '1')} = ${subText('y', 's')}`);
  d.line([BU, R1, BU, R2, XO, R2]);
  d.text(XO + 6, R2 + 5, `${subText('z', '2')} = ${subText('u', 's')}`, IT);
  // e = −y_s out of P, to K∞ below; u_s from K∞ into P
  const kw = 70,
    KX = (BL + BR) / 2 - kw / 2;
  d.line([BY, R1, BY, yTop, XM + 30, yTop, XM + 30, RK, KX + kw + 2, RK]);
  d.text(BY + 6, yTop - 6, `e = −${subText('y', 's')}`, IT);
  block(d, KX, RK, kw, subText('K', '∞') + '(s)', T('H∞ loop shaping'), 'ctrlSel', 'Controller');
  d.line([KX, RK, BL - 30, RK, BL - 30, R1, BU, R1], false);
  d.text(BL - 24, R1 - 8, subText('u', 's'), IT);
  let h = RK + BH / 2 + 22;
  const t = `z = [y_s; u_s], w = [w₂; w₁]: ‖F_l(P, K∞)‖∞ = ‖[I; K∞](I + G_s K∞)⁻¹[I  G_s]‖∞ < γ (G_s = G W₁, K = W₁ K∞)`;
  d.text(BL - 64, h, esc(t), SMALL);
  h += 16;
  if (p.p > 1 || p.m > 1) {
    d.text(BL - 64, h, esc(T('r, e, y: {p} signals; u: {m} signals', { p: p.p, m: p.m })), SMALL);
    h += 16;
  }
  const w = Math.max(XM + 70, BL - 64 + textW(t, 11) + 10);
  return { svg: d.svg(w, h), w, h };
}
