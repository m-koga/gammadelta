// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The block diagrams: their parts and the drawing toolkit =================
   The parts of the settings a block diagram draws (partsOf), and what the drawings of 096-098 share: the pen that
   collects the SVG (lines with arrows, blocks, dashed boxes, summing points, text, and the parts that go to the input
   of the settings they are set by: data-go, its id, so that the page can go there, 433-block-view.ts), blocks of one
   line or of a fraction, symbols with subscripts and superscripts, and the names of the kinds of controller. The
   drawings are SVG text, with no page. */
import { T } from './020-i18n.ts';
import { plantParams, plantSys } from './051-entered-plant.ts';
import type { CtrlKind } from './059-kinds.ts';
import type { State } from './060-state.ts';

/** The parts of the block diagram the settings use */
export interface DiagramParts {
  ctrl: CtrlKind;
  /** the numbers of outputs and inputs of the plant */
  p: number;
  m: number;
  /** the order of the prefilter (0: none) */
  pre: number;
  /** the set of plants as an uncertainty (single loops only): none, relative or additive */
  unc: 'none' | 'mult' | 'add';
  /** the gain error of the simulation: none, at the input or at the output */
  gerr: 'none' | 'input' | 'output';
  /** the disturbance: none, at the input or at the output of the plant; the measurement noise added to y */
  dist: 'none' | 'input' | 'output';
  noise: boolean;
  /** the saturation of the input */
  sat: boolean;
  /** the parameter varied (its symbol) and its factors, or null */
  vary: { sym: string; factors: number[] } | null;
  /** the order of the reduced controller (0: full) */
  red: number;
  /** the sampling period of the digital controller (0: continuous) */
  Ts: number;
  /** the parameters of the PID controller, of the compensator of loop shaping (or the shaping weight), and of the
   *  weights of mixed sensitivity; the shaping weight aligned by G(0)⁻¹; the bandwidth of the prefilter */
  pid: Record<string, number>;
  shape: Record<string, number>;
  w: Record<string, number>;
  align: boolean;
  wf: number;
  /** what is drawn: the control system, or the generalized plant P with the controller */
  mode: 'loop' | 'plant';
}

/** The parts of the block diagram of the state st */
export function partsOf(st: State): DiagramParts {
  const G = plantSys(st),
    siso = G.m === 1 && G.p === 1,
    vp = plantParams(st.plant).find(q => q.key === st.vary.key);
  return {
    ctrl: st.ctrl,
    p: G.p,
    m: G.m,
    pre: st.pre.wf > 0 ? st.pre.order : 0,
    unc: st.unc.on && siso ? st.unc.mode : 'none',
    gerr: st.gerr.on ? st.gerr.where : 'none',
    // (a disturbance of amplitude 0 and a noise of standard deviation 0 are none)
    dist: st.dist.kind === 'none' || st.dist.amp === 0 ? 'none' : st.dist.where,
    noise: st.noise > 0,
    sat: st.sat.on,
    vary: st.vary.on && vp && st.vary.factors.length ? { sym: vp.sym, factors: st.vary.factors } : null,
    red: st.red.order,
    Ts: st.disc.Ts,
    pid: { ...st.pid },
    shape: { ...st.shape },
    w: { ...st.w },
    align: st.align && G.m > 1,
    wf: st.pre.wf,
    mode: st.block.mode,
  };
}

// the colours of the lines and of the notes, the attributes of italic, centred and small grey text, and the height of
// a block
const INK = '#1b1d22',
  GRAY = '#666b75';
export const IT = ' font-style="italic"',
  MID = ' text-anchor="middle"',
  SMALL = ' font-size="11" fill="#666b75"',
  BH = 40;
export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// the width of a text of the given size (px), roughly: a wide character (Japanese) as wide as the size
export const textW = (t: string, size: number) =>
  [...t].reduce((w, c) => w + (c.charCodeAt(0) > 0x2e80 ? size : 0.6 * size), 0);
// a symbol with a subscript in the text of the SVG
// (the text after it back on the line: a tspan with a zero-width space, as an empty one is not moved)
export const subText = (base: string, s: string) =>
  `${base}<tspan font-size="11" dy="4">${s}</tspan><tspan dy="-4">\u200b</tspan>`;
// the factors of a varied parameter, as text
export const factorsText = (f: number[]) => f.map(x => String(+x.toPrecision(4))).join(', ');

// the pen: lines (with an arrow by default), shapes, text, the parts that go to their settings, and the SVG of all
export function pen() {
  const L: string[] = [],
    X: string[] = [],
    G: string[] = [],
    D: string[] = [];
  return {
    line: (pts: number[], arrow = true, attrs = '') =>
      L.push(`<polyline points="${pts.join(',')}"${arrow ? ' marker-end="url(#ar)"' : ''}${attrs}/>`),
    rect: (x: number, y: number, w: number, h: number) =>
      L.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>`),
    dashed: (x: number, y: number, w: number, h: number) =>
      L.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" stroke="${GRAY}" stroke-dasharray="6 4"/>`),
    sum: (cx: number, cy: number) => L.push(`<circle cx="${cx}" cy="${cy}" r="12"/>`),
    dot: (cx: number, cy: number) => D.push(`<circle cx="${cx}" cy="${cy}" r="3" fill="${INK}"/>`),
    text: (x: number, y: number, t: string, attrs = '') => X.push(`<text x="${x}" y="${y}"${attrs}>${t}</text>`),
    // a part that goes to the input `id` of the settings, named `name`
    go: (x: number, y: number, w: number, h: number, id: string, name: string) => {
      const t = esc(T('Show the settings of {c}', { c: T(name) }));
      G.push(
        `<rect class="dg-go" data-go="${id}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="transparent" stroke="none" tabindex="0" role="button" aria-label="${t}"><title>${t}</title></rect>`,
      );
    },
    svg: (w: number, h: number) =>
      `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" font-family="Noto Sans JP, sans-serif">` +
      '<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
      `<path d="M0,0 L10,5 L0,10 z" fill="${INK}"/></marker></defs>` +
      `<g stroke="${INK}" stroke-width="1.6" fill="none">${L.join('')}</g>${D.join('')}` +
      `<g font-size="15" fill="${INK}">${X.join('')}</g>${G.join('')}</svg>`,
  };
}
export type Pen = ReturnType<typeof pen>;
// a block on the row y from x, of width w, with its text, a name above it (or none) and the input it goes to
export function block(
  d: Pen,
  x: number,
  y: number,
  w: number,
  text: string,
  above: string,
  id: string,
  name: string,
  attrs = IT,
) {
  d.rect(x, y - BH / 2, w, BH);
  d.text(x + w / 2, y + 6, text, MID + attrs);
  if (above) d.text(x + w / 2, y - BH / 2 - 6, esc(above), MID + SMALL);
  d.go(x, y - BH / 2, w, BH, id, name);
  return x + w;
}
// a summing point at cx on the row y: + from the left, and the sign of the second input from below or above
export function sumPoint(d: Pen, cx: number, y: number, second: { from: 'below' | 'above'; sign: '+' | '−' }) {
  d.sum(cx, y);
  d.text(cx - 20, y - 6, '+', ' font-size="12"');
  d.text(cx + 5, second.from === 'below' ? y + 28 : y - 17, second.sign, ' font-size="13"');
}

// T: Prefilter
// T: Controller
// T: Plant
// T: Uncertainty of the plant
// T: Gain error
// T: Vary a parameter of the plant
// T: Model reduction
// T: Digital control
// T: Reference
// T: Disturbance
// T: Measurement noise
// T: Actuator saturation
// T: Saturation
// T: Decoupler
// T: Shaping weight W₁
// T: Gain
// T: PI
// T: Lead
// T: Lag
// T: Notch
// T: Filter
// T: Weights of the design
// a value of a parameter, as text
export const val = (x: number) => String(+x.toPrecision(3));
// a symbol with a superscript
export const supText = (base: string, s: string) =>
  `${base}<tspan font-size="11" dy="-7">${s}</tspan><tspan dy="7">\u200b</tspan>`;
// G(0)⁻¹
export const G0INV = supText('G(0)', '−1');
// a block of a fraction (numerator over denominator), its width from the longer of the two
export function fracBlock(
  d: Pen,
  x: number,
  y: number,
  num: string,
  den: string,
  above: string,
  id: string,
  name: string,
  w0 = 0,
) {
  const plain = (t: string) => t.replace(/<[^>]+>/g, ''),
    w = Math.max(w0, 52, textW(plain(num), 13) + 18, textW(plain(den), 13) + 18, textW(above, 11) + 10);
  d.rect(x, y - BH / 2, w, BH);
  d.text(x + w / 2, y - 4, num, MID + IT + ' font-size="13"');
  d.line([x + 8, y, x + w - 8, y], false);
  d.text(x + w / 2, y + 15, den, MID + IT + ' font-size="13"');
  if (above) d.text(x + w / 2, y - BH / 2 - 6, esc(above), MID + SMALL);
  d.go(x, y - BH / 2, w, BH, id, name);
  return x + w;
}
// a block of a single line, its width from its text
export function textBlock(d: Pen, x: number, y: number, text: string, above: string, id: string, name: string) {
  const w = Math.max(52, textW(text.replace(/<[^>]+>/g, ''), 15) + 22, textW(above, 11) + 10);
  return block(d, x, y, w, text, above, id, name);
}
/** An element of a controller drawn in series: a fraction, or one line */
export interface Elem {
  num: string;
  den?: string;
  above: string;
}
