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
  /** γ of an H∞ controller as a multiple of γ_opt or γ_min */
  gammaFactor: number;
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
    gammaFactor: st.gammaFactor,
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
    line: (pts: number[], arrow = true) =>
      L.push(`<polyline points="${pts.join(',')}"${arrow ? ' marker-end="url(#ar)"' : ''}/>`),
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
// T: Observer of the state x̂ of G_s
// T: State feedback
// T: the solutions of the Riccati equations
// the observer of the state x̂ of the shaped plant in K∞ (its input e, and u_s from below): its two lines of equation
function observerBlock(d: Pen, x: number, y: number) {
  const l1 = `dx̂/dt = A x̂ + B ${sub('u', 's')}`,
    l2 = '+ H(−e − C x̂)',
    above = T('Observer of the state x̂ of G_s'),
    plain = (t: string) => t.replace(/<[^>]+>/g, ''),
    w = Math.max(textW(plain(l1), 13), textW(l2, 13), textW(above, 11)) + 20;
  d.rect(x, y - BH / 2, w, BH);
  d.text(x + w / 2, y - 4, l1, MID + IT + ' font-size="13"');
  d.text(x + w / 2, y + 14, l2, MID + IT + ' font-size="13"');
  d.text(x + w / 2, y - BH / 2 - 6, esc(above), MID + SMALL);
  d.go(x, y - BH / 2, w, BH, 'ctrlSel', 'Controller');
  return x + w;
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
  const nested = p.ctrl === 'hinfls' ? 18 : 0,
    // K∞ of full order as its observer and state feedback: u_s fed back below, and the line of its formulas
    observer = p.ctrl === 'hinfls' && p.red === 0 ? 18 + 16 : 0;
  return { up: BH / 2 + 16 + box + nested, down: BH / 2 + 10 + nested + observer + vals };
}
// the controller from x on the row y: its structure in a dashed box named after its kind, the values of its
// parameters under it; returns where u leaves it
function controller(d: Pen, p: DiagramParts, x0: number, y: number) {
  const ext = controllerExtent(p),
    values: string[] = [],
    // lines under the values (the formulas of K∞)
    extra: string[] = [];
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
    // K∞ (of full order: as the observer of the state x̂ of G_s and the state feedback F; reduced: one block), then
    // the shaping weight W₁ in a box of its own
    if (p.red > 0) series([{ num: sub('K', '∞') + '(s)', above: '' }]);
    else {
      const kl = x + 10;
      d.line([x, y, x + 30, y]);
      x = observerBlock(d, x + 32, y);
      d.text(x + 12, y - 6, 'x̂', IT);
      d.line([x, y, x + 34, y]);
      x = textBlock(d, x + 36, y, 'F', T('State feedback'), 'ctrlSel', 'Controller');
      // u_s, back into the observer below it
      const ub = x + 22,
        fy = y + BH / 2 + 14;
      d.line([x, y, ub, y], false);
      d.dot(ub, y);
      d.text(ub + 5, y - 6, sub('u', 's'), IT);
      d.line([ub, y, ub, fy, kl + 52, fy, kl + 52, y + BH / 2 + 1]);
      const kt = y - BH / 2 - 26;
      d.dashed(kl, kt, ub + 12 - kl, fy + 8 - kt);
      d.text(kl + 4, kt - 4, sub('K', '∞') + '(s)', SMALL);
      x = ub;
      extra.push(
        `F = −BᵀX, H = γ²((γ² − 1)I − ZX)⁻¹ZCᵀ (A, B, C: G_s = G W₁; X, Z: ${T('the solutions of the Riccati equations')}; γ = ${val(p.gammaFactor)} γ_min)`,
      );
    }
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
  const lines = [...(values.length ? [values.join(', ')] : []), ...extra];
  lines.forEach((t, i) => d.text(x0 + 4, bottom + 14 + 16 * i, esc(t), SMALL));
  // the reduced controller (for H∞ loop shaping its K∞)
  if (p.red > 0) {
    const t = esc(T('Reduced to order {n}', { n: p.red })),
      ty = bottom + 14 + 16 * lines.length;
    d.text(x0 + 4, ty, t, SMALL);
    d.go(x0, ty - 12, right - x0, 16, 'redOrder', 'Reduction and implementation');
  }
  d.line([x, y, right, y], false);
  return { left: x0, right, bottom: bottom + 16 * lines.length + (lines.length ? 2 : 0) + (p.red > 0 ? 16 : 0) };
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

/** The block diagram of the parts: its SVG, width and height */
export function diagramOf(p: DiagramParts): { svg: string; w: number; h: number } {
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
