// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The block diagram of the system =================
   Drawn (as SVG text, no page) from the parts the settings use, so that it gets shorter without them. The row, left
   to right: r -> [prefilter F] -> summing point -> e -> the controller -> u -> [gain error I + E at the input] -> the
   plant G -> [gain error at the output] -> y, fed back below to the summing point. The controller shows its structure
   in a dashed box named after its kind, with the values of its parameters under it: the PID controller as its
   parallel terms K_P, K_I/s, K_D s/(τs + 1) (those not zero); the decoupler as the PID controller then G(0)⁻¹; the
   compensator of loop shaping as its elements in series (gain, PI, lead or lag, notch, filter: those used); H∞ loop
   shaping as K∞ then the shaping weight W₁ (its elements, and G(0)⁻¹ when aligned); the H∞ mixed-sensitivity
   controller as K(s) with the weights it is designed for, W_S on e, W_u on u and W_T on y, drawn below the row with
   their outputs z₁, z₂, z₃. A digital controller is in a dashed box with a sampler and a zero-order hold. The set of
   plants is drawn as the uncertainty W Δ in a branch above the plant: from u into the input of G (relative error) or
   from u to the output of G (additive error). Each part names the input of the settings it is set by (data-go: its
   id), so that the page can go there (433-block-view.ts). */
import { T } from './020-i18n.ts';
import { MODELS } from './050-models.ts';
import type { CtrlKind, State } from './060-state.ts';

/** The parts of the block diagram the settings use */
export interface DiagramParts {
  ctrl: CtrlKind;
  /** the numbers of outputs and inputs of the plant */
  p: number;
  m: number;
  /** the name of the plant (English) */
  plant: string;
  /** the order of the prefilter (0: none) */
  pre: number;
  /** the set of plants as an uncertainty (single loops only): none, relative or additive */
  unc: 'none' | 'mult' | 'add';
  /** the gain error of the simulation: none, at the input or at the output */
  gerr: 'none' | 'input' | 'output';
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
  const model = MODELS[st.plant],
    G = model.sys(st.p[st.plant]),
    siso = G.m === 1 && G.p === 1,
    vp = model.params.find(q => q.key === st.vary.key);
  return {
    ctrl: st.ctrl,
    p: G.p,
    m: G.m,
    plant: model.name,
    pre: st.pre.wf > 0 ? st.pre.order : 0,
    unc: st.unc.on && siso ? st.unc.mode : 'none',
    gerr: st.gerr.on ? st.gerr.where : 'none',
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

const INK = '#1b1d22',
  GRAY = '#666b75',
  IT = ' font-style="italic"',
  MID = ' text-anchor="middle"',
  SMALL = ' font-size="11" fill="#666b75"',
  BH = 40; // the height of a block
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// the width of a text of the given size (px), roughly: a wide character (Japanese) as wide as the size
export const textW = (t: string, size: number) =>
  [...t].reduce((w, c) => w + (c.charCodeAt(0) > 0x2e80 ? size : 0.6 * size), 0);
// a symbol with a subscript in the text of the SVG
// (the text after it back on the line: a tspan with a zero-width space, as an empty one is not moved)
const sub = (base: string, s: string) =>
  `${base}<tspan font-size="11" dy="4">${s}</tspan><tspan dy="-4">\u200b</tspan>`;
// the factors of a varied parameter, as text
const factorsText = (f: number[]) => f.map(x => String(+x.toPrecision(4))).join(', ');

// the pen: lines (with an arrow by default), shapes, text, the parts that go to their settings, and the SVG of all
function pen() {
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
type Pen = ReturnType<typeof pen>;
// a block on the row y from x, of width w, with its text, a name above it (or none) and the input it goes to
function block(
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
function sumPoint(d: Pen, cx: number, y: number, second: { from: 'below' | 'above'; sign: '+' | '−' }) {
  d.sum(cx, y);
  d.text(cx - 20, y - 6, '+', ' font-size="12"');
  d.text(cx + 5, second.from === 'below' ? y + 28 : y - 17, second.sign, ' font-size="13"');
}

// T: Prefilter
// T: Controller
// T: Plant
// T: Uncertainty
// T: Gain error
// T: Vary a parameter of the plant
// T: Reduction and implementation
// T: PID controller
// T: H∞ mixed sensitivity
// T: Decoupler G(0)⁻¹ with PID
// T: Loop shaping
// T: H∞ loop shaping
// T: Decoupler
// T: Shaping weight W₁
// T: Gain
// T: PI
// T: Lead
// T: Lag
// T: Notch
// T: Filter
// T: Weights of the design
const KIND_NAMES: Record<CtrlKind, string> = {
  pid: 'PID controller',
  mixsyn: 'H∞ mixed sensitivity',
  decouple: 'Decoupler G(0)⁻¹ with PID',
  shape: 'Loop shaping',
  hinfls: 'H∞ loop shaping',
};
// a value of a parameter, as text
const val = (x: number) => String(+x.toPrecision(3));
// a symbol with a superscript
const sup = (base: string, s: string) =>
  `${base}<tspan font-size="11" dy="-7">${s}</tspan><tspan dy="7">\u200b</tspan>`;
// G(0)⁻¹
const G0INV = sup('G(0)', '−1');
// a block of a fraction (numerator over denominator), its width from the longer of the two
function fracBlock(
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
function textBlock(d: Pen, x: number, y: number, text: string, above: string, id: string, name: string) {
  const w = Math.max(52, textW(text.replace(/<[^>]+>/g, ''), 15) + 22, textW(above, 11) + 10);
  return block(d, x, y, w, text, above, id, name);
}
/** An element of a controller drawn in series: a fraction, or one line */
interface Elem {
  num: string;
  den?: string;
  above: string;
}
// the elements of the compensator of loop shaping that are used (a frequency of 0 leaves its element out)
function shapeElems(q: Record<string, number>): { elems: Elem[]; values: string[] } {
  const elems: Elem[] = [{ num: 'k', above: T('Gain') }],
    values = [`k = ${val(q.k)}`];
  if (q.wi > 0) {
    elems.push({ num: `s + ${sub('ω', 'I')}`, den: 's', above: T('PI') });
    values.push(`ω_I = ${val(q.wi)}`);
  }
  if (q.wm > 0 && q.alpha !== 1) {
    elems.push({
      num: `1 + √α s/${sub('ω', 'm')}`,
      den: `1 + s/(√α ${sub('ω', 'm')})`,
      above: T(q.alpha > 1 ? 'Lead' : 'Lag'),
    });
    values.push(`ω_m = ${val(q.wm)}`, `α = ${val(q.alpha)}`);
  }
  if (q.wn > 0) {
    elems.push({
      num: `s² + 2${sub('ζ', 'z')} ${sub('ω', 'n')} s + ${sup(sub('ω', 'n'), '2')}`,
      den: `s² + 2${sub('ζ', 'p')} ${sub('ω', 'n')} s + ${sup(sub('ω', 'n'), '2')}`,
      above: T('Notch'),
    });
    values.push(`ω_n = ${val(q.wn)}`, `ζ_z = ${val(q.zz)}`, `ζ_p = ${val(q.zp)}`);
  }
  if (q.wf > 0) {
    elems.push({ num: '1', den: `s/${sub('ω', 'f')} + 1`, above: T('Filter') });
    values.push(`ω_f = ${val(q.wf)}`);
  }
  return { elems, values };
}
// the terms of the PID controller that are not zero (at least the proportional one)
function pidTerms(q: Record<string, number>): Elem[] {
  const t: Elem[] = [];
  if (q.kp !== 0 || (q.ki === 0 && q.kd === 0)) t.push({ num: sub('K', 'P'), above: '' });
  if (q.ki !== 0) t.push({ num: sub('K', 'I'), den: 's', above: '' });
  if (q.kd !== 0) t.push({ num: `${sub('K', 'D')} s`, den: 'τs + 1', above: '' });
  return t;
}
/** How far the controller reaches above and below the row (px) */
function controllerExtent(p: DiagramParts): { up: number; down: number } {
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
// the controller from x on the row y: its structure in a dashed box named after its kind, the values of its
// parameters under it; returns where u leaves it
function controller(d: Pen, p: DiagramParts, x0: number, y: number) {
  const ext = controllerExtent(p),
    values: string[] = [];
  let x = x0;
  // elements in series from x, each after an arrow
  const series = (elems: Elem[]) =>
    elems.forEach(e => {
      d.line([x, y, x + 20, y]);
      x += 22;
      x = e.den
        ? fracBlock(d, x, y, e.num, e.den, e.above, 'ctrlSel', 'Controller')
        : textBlock(d, x, y, e.num, e.above, 'ctrlSel', 'Controller');
    });
  if (p.ctrl === 'pid' || p.ctrl === 'decouple') {
    // the parallel terms: branched from e, summed into u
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
  } else if (p.ctrl === 'shape') {
    const s = shapeElems(p.shape);
    series(s.elems);
    values.push(...s.values);
  } else if (p.ctrl === 'hinfls') {
    // K∞, then the shaping weight W₁ in a box of its own
    series([{ num: sub('K', '∞') + '(s)', above: '' }]);
    // (the arrow into the first element of W₁: series)
    d.line([x, y, x + 32, y], false);
    x += 32;
    const wl = x - 10,
      s = shapeElems(p.shape);
    series(s.elems);
    if (p.align) {
      d.line([x, y, x + 20, y]);
      x = textBlock(d, x + 22, y, G0INV, '', 'ctrlSel', 'Controller');
    }
    const wt = y - BH / 2 - 26;
    d.dashed(wl, wt, x + 10 - wl, BH + 46);
    d.text(wl + 4, wt - 4, esc(T('Shaping weight W₁')), SMALL);
    x += 10;
    values.push(...s.values);
  } else {
    // the H∞ controller of mixed sensitivity (its weights below the row: diagramOf), in a box wide enough for the
    // weight on e below it
    d.line([x, y, x + 52, y]);
    x = textBlock(d, x + 54, y, 'K(s)', '', 'ctrlSel', 'Controller');
  }
  // the box of the controller, named after its kind, and the values of its parameters under it
  const right = Math.max(x + 12, p.ctrl === 'mixsyn' ? x0 + 170 : 0),
    top = y - ext.up + 16,
    bottom = y + ext.down - (p.red > 0 ? 34 : 18);
  d.dashed(x0, top, right - x0, bottom - top);
  d.text(x0 + 4, top - 5, esc(T(KIND_NAMES[p.ctrl])), SMALL);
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
function weights(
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
      [xe, sub('W', 'S'), `${sub('ω', 'B')}`, `M s + A ${sub('ω', 'B')}`, sub('z', '1')],
      [xu, sub('W', 'u'), sub('w', 'u'), '', sub('z', '2')],
      [
        xy,
        sub('W', 'T'),
        `s + ${sub('ω', 'T')}/${sub('M', 'T')}`,
        `${sub('A', 'T')}s + ${sub('ω', 'T')}`,
        sub('z', '3'),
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
const WS: Elem = { num: sub('ω', 'B'), den: `M s + A ${sub('ω', 'B')}`, above: '' },
  WU: Elem = { num: sub('w', 'u'), above: '' },
  WT: Elem = { num: `s + ${sub('ω', 'T')}/${sub('M', 'T')}`, den: `${sub('A', 'T')}s + ${sub('ω', 'T')}`, above: '' },
  WI: Elem = { num: `τ s + ${sub('r', '0')}`, den: `(τ/${sub('r', '∞')}) s + 1`, above: '' };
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
function plantDiagram(p: DiagramParts): { svg: string; w: number; h: number } {
  return p.ctrl === 'hinfls' ? ncfPlant(p) : mixedPlant(p);
}
function mixedPlant(p: DiagramParts): { svg: string; w: number; h: number } {
  const d = pen(),
    unc = p.unc !== 'none',
    BL = 76,
    T0 = unc ? 118 : 40,
    RD = 46,
    R0 = T0 + 34,
    R1 = unc ? R0 + 58 : T0 + 40,
    R2 = R1 + 78,
    R3 = R2 + 62,
    bottom = R3 + 34,
    RK = bottom + 54,
    SX = BL + 64,
    BE = SX + 46,
    BU = BL + 26,
    pname = T(p.plant),
    gw = Math.max(70, textW(pname, 11) + 12),
    XG = BU + 44,
    GR = XG + gw,
    BG = GR + 24,
    SD = BG + 46,
    BY = unc ? SD + 40 : GR + 32,
    ww = Math.max(...[WS, WU, WT, ...(unc ? [WI] : [])].map(elemW)),
    XW = Math.max(BE + 130, BY + 46),
    WR = XW + ww,
    BR = WR + 34,
    XO = BR + 46,
    yTop = T0 - 20,
    XM = XO + 44;
  // the box of P
  d.dashed(BL, T0, BR - BL, bottom - T0);
  d.text(BL + 6, T0 + 16, esc(T('Generalized plant P')), SMALL);
  // w (the reference) into the summing point of e; e to W_S, z₁
  d.line([BL - 46, R1, SX - 13, R1]);
  d.text(BL - 60, R1 + 5, 'w', IT);
  d.text(BL - 40, R1 + 20, esc(`(= r: ${T('the reference')})`), SMALL);
  sumPoint(d, SX, R1, { from: 'below', sign: '−' });
  d.line([SX + 12, R1, XW - 2, R1]);
  d.text(SX + 18, R1 - 7, 'e', IT);
  d.dot(BE, R1);
  elemAt(d, WS, XW, R1, sub('W', 'S'), 'ctrlSel', 'Controller', ww);
  output(d, WR, R1, XO, sub('z', '1'));
  // u (from K below): to G, to W_u (z₂)
  d.dot(BU, R2);
  d.line([BU, R2, XG - 2, R2]);
  block(d, XG, R2, gw, 'G(s)', pname, 'plantSel', 'Plant');
  d.line([BU, R2, BU, R3, XW - 2, R3]);
  elemAt(d, WU, XW, R3, sub('W', 'u'), 'ctrlSel', 'Controller', ww);
  output(d, WR, R3, XO, sub('z', '2'));
  // G u: (with the uncertainty: its tap to W_I, the summing point of w_Δ) to W_T (z₃) and back to e
  if (unc) {
    d.line([GR, R2, SD - 13, R2]);
    d.dot(BG, R2);
    sumPoint(d, SD, R2, { from: 'above', sign: '+' });
    d.line([SD + 12, R2, BY, R2], false);
  } else d.line([GR, R2, BY, R2], false);
  d.dot(BY, R2);
  d.line([BY, R2, XW - 2, R2]);
  elemAt(d, WT, XW, R2, sub('W', 'T'), 'ctrlSel', 'Controller', ww);
  output(d, WR, R2, XO, sub('z', '3'));
  const mid = (R1 + R2) / 2;
  d.line([BY, R2, BY, mid, SX, mid, SX, R1 + 13]);
  // y = e out of P, to K below; u from K into P
  const kname = T(KIND_NAMES[p.ctrl]),
    kw = Math.max(52, textW('K(s)', 15) + 22, textW(kname, 11) + 10),
    KX = (BL + BR) / 2 - kw / 2;
  d.line([BE, R1, BE, yTop, XM, yTop, XM, RK, KX + kw + 2, RK]);
  d.text(BE + 6, yTop - 6, 'y = e', IT);
  textBlock(d, KX, RK, 'K(s)', kname, 'ctrlSel', 'Controller');
  d.line([KX, RK, BL - 30, RK, BL - 30, R2, BU, R2], false);
  d.text(BL - 24, R2 - 8, 'u', IT);
  let h = RK + BH / 2 + 22;
  // the uncertainty: z_Δ = W_I G u out of P to Δ above it, w_Δ = Δ z_Δ back into P (the lines that cross others
  // drawn over them with a gap)
  if (unc) {
    // Δ right of the summing point of w_Δ: z_Δ into its right side, w_Δ from its left side down to the sum
    const DX = SD + 70;
    elemAt(d, WI, XW, R0, sub('W', 'I'), 'uncOn', 'Uncertainty', ww);
    d.line([WR, R0, XO - 20, R0, XO - 20, RD, DX + 62, RD]);
    d.text(WR + 6, R0 - 6, sub('z', 'Δ'), IT);
    block(d, DX, RD, 60, 'Δ', T('the set of plants'), 'uncOn', 'Uncertainty');
    d.text(DX + 66, RD + 18, esc(T('‖Δ‖∞ ≤ 1')), SMALL);
    bridge(d, [BG, R2, BG, R0, XW - 2, R0]);
    bridge(d, [DX, RD, SD, RD, SD, R2 - 13]);
    d.text(SD + 6, R0 + 30, sub('w', 'Δ'), IT);
  }
  // the problem
  const t =
    p.ctrl === 'mixsyn'
      ? `z = [W_S e; W_u u; W_T G u], y = e: ${T('the controller makes')} ‖F_l(P, K)‖∞ < γ`
      : `z = [W_S e; W_u u; W_T G u], y = e: ‖F_l(P, K)‖∞ ${T('measures the weighted performance of the controller')}`;
  d.text(BL - 60, h, esc(t), SMALL);
  h += 16;
  if (unc) {
    d.text(BL - 60, h, esc(`z_Δ = W_I G u, w_Δ = Δ z_Δ (${T('the uncertainty of the set of plants')})`), SMALL);
    h += 16;
  }
  if (p.p > 1 || p.m > 1) {
    d.text(BL - 60, h, esc(T('r, e, y: {p} signals; u: {m} signals', { p: p.p, m: p.m })), SMALL);
    h += 16;
  }
  return { svg: d.svg(XM + 40, h), w: XM + 40, h };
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
    pname = T(p.plant),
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
  d.text(BL - 64, Rb + 5, sub('w', '2'), IT);
  d.line([BL - 46, Ra, S1, Ra, S1, R1 - 13]);
  d.text(BL - 64, Ra + 5, sub('w', '1'), IT);
  // u_s (from K∞ below): to z₂, into the input of G_s = G W₁
  d.dot(BU, R1);
  d.line([BU, R1, S1 - 13, R1]);
  sumPoint(d, S1, R1, { from: 'above', sign: '+' });
  d.line([S1 + 12, R1, XW1 - 2, R1]);
  block(d, XW1, R1, 70, sub('W', '1') + '(s)', T('Shaping weight W₁'), 'ctrlSel', 'Controller');
  d.line([W1R, R1, XG - 2, R1]);
  block(d, XG, R1, gw, 'G(s)', pname, 'plantSel', 'Plant');
  d.line([GR, R1, S2 - 13, R1]);
  sumPoint(d, S2, R1, { from: 'above', sign: '+' });
  d.line([S2 + 12, R1, BY, R1], false);
  d.dot(BY, R1);
  output(d, BY, R1, XO, `${sub('z', '1')} = ${sub('y', 's')}`);
  d.line([BU, R1, BU, R2, XO, R2]);
  d.text(XO + 6, R2 + 5, `${sub('z', '2')} = ${sub('u', 's')}`, IT);
  // e = −y_s out of P, to K∞ below; u_s from K∞ into P
  const kw = 70,
    KX = (BL + BR) / 2 - kw / 2;
  d.line([BY, R1, BY, yTop, XM + 30, yTop, XM + 30, RK, KX + kw + 2, RK]);
  d.text(BY + 6, yTop - 6, `e = −${sub('y', 's')}`, IT);
  block(d, KX, RK, kw, sub('K', '∞') + '(s)', T('H∞ loop shaping'), 'ctrlSel', 'Controller');
  d.line([KX, RK, BL - 30, RK, BL - 30, R1, BU, R1], false);
  d.text(BL - 24, R1 - 8, sub('u', 's'), IT);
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
  if (dig) {
    // the sampler: a switch on the line of e
    boxL = cur + 30;
    d.line([cur, Y, boxL + 4, Y], false);
    d.line([boxL + 4, Y, boxL + 20, Y - 10], false);
    d.line([boxL + 22, Y, boxL + 42, Y], false);
    cur = boxL + 42;
  } else {
    d.line([cur, Y, cur + 40, Y], false);
    cur += 40;
  }
  const c = controller(d, p, cur, Y);
  cur = c.right;
  if (dig) {
    d.line([cur, Y, cur + 24, Y]);
    cur = block(
      d,
      cur + 26,
      Y,
      Math.max(56, textW(T('ZOH'), 15) + 18),
      esc(T('ZOH')),
      '',
      'discTs',
      'Reduction and implementation',
      '',
    );
    const boxR = cur + 10;
    const top = Y - ext.up - 2,
      t = esc(T('Digital controller (Ts = {T} s)', { T: String(p.Ts) }));
    d.dashed(boxL - 8, top, boxR - boxL + 8, c.bottom + 8 - top);
    d.text(boxL - 4, top - 5, t, SMALL);
    d.go(boxL - 8, top - 18, boxR - boxL + 8, 18, 'discTs', 'Reduction and implementation');
    cur = boxR;
  }
  // u, and the branch of u to the uncertainty
  const uX = cur;
  d.text(cur + 12, Y - 8, 'u', IT);
  let x = cur;
  if (up) {
    x = cur + 34;
    d.line([cur, Y, x, Y], false);
    d.dot(x, Y);
    d.line([x, Y, x, UY, x + 24, UY]);
  }
  // the uncertainty above the row: W then Δ, into a summing point before (relative) or after (additive) the plant
  let wEnd = 0;
  if (up) {
    const wname = p.unc === 'mult' ? sub('W', 'I') : sub('W', 'A');
    let e = block(d, x + 26, UY, 52, wname, '', 'uncOn', 'Uncertainty');
    d.line([e, UY, e + 22, UY]);
    e = block(d, e + 24, UY, 46, 'Δ', '', 'uncOn', 'Uncertainty');
    d.text(e + 6, UY - 24, esc(T('‖Δ‖∞ ≤ 1')), SMALL);
    wEnd = e;
  }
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
  const gerrAbove = T('Gain error'),
    gerrW = Math.max(64, textW(gerrAbove, 11) + 12);
  if (p.gerr === 'input') next(gerrW, 'I + E', gerrAbove, 'gerrOn', 'Gain error');
  if (p.unc === 'mult') uncSum();
  // the plant, with its name and the parameter varied
  const pname = T(p.plant),
    pw = Math.max(84, textW(pname, 11) + 16);
  next(pw, 'G(s)', pname, 'plantSel', 'Plant');
  if (p.vary) {
    const t = `${esc(p.vary.sym)} × ${esc(factorsText(p.vary.factors))}`;
    d.text(x - pw / 2, Y + BH / 2 + 15, t, MID + SMALL);
    d.go(x - pw, Y + BH / 2 + 2, pw, 18, 'varyOn', 'Vary a parameter of the plant');
  }
  if (p.gerr === 'output') next(gerrW, 'I + E', gerrAbove, 'gerrOn', 'Gain error');
  if (p.unc === 'add') uncSum();
  // y, the weights of mixed sensitivity below the row, and the feedback
  const yb = x + 40,
    mix = p.ctrl === 'mixsyn',
    below = Math.max(c.bottom + (dig ? 12 : 4), Y + BH / 2 + (p.vary ? 22 : 4)),
    WY = below + 30,
    FB = mix ? WY + BH / 2 + 34 : below + 22;
  let end = yb + 40;
  d.text(x + 12, Y - 8, 'y', IT);
  if (mix) {
    const wt = weights(d, p, Y, WY, sx + 26, uX + 14, yb);
    d.text(sx, FB + 20, esc(wt.text), SMALL);
    end = Math.max(end, wt.end + 10, sx + textW(wt.text, 11));
  }
  d.line([x, Y, yb + 40, Y]);
  d.dot(yb, Y);
  d.line([yb, Y, yb, FB, sx, FB, sx, Y + 13]);
  // the sizes of the signals of a multivariable plant
  const noteY = FB + (mix ? 40 : 26);
  if (p.p > 1 || p.m > 1) d.text(12, noteY, esc(T('r, e, y: {p} signals; u: {m} signals', { p: p.p, m: p.m })), SMALL);
  const h = p.p > 1 || p.m > 1 ? noteY + 10 : FB + (mix ? 30 : 16);
  return { svg: d.svg(end + 20, h), w: end + 20, h };
}
