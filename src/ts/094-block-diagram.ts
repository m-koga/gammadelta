// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The block diagram of the system =================
   Drawn (as SVG text, no page) from the parts the settings use, so that it gets shorter without them. The row, left
   to right: r -> [prefilter F] -> summing point -> e -> the controller (K, or PID then G(0)⁻¹, or K∞ then W₁; in a
   dashed box with a sampler and a zero-order hold when it is implemented digitally) -> u -> [gain error I + E at the
   input] -> the plant G -> [gain error at the output] -> y, fed back below to the summing point. The set of plants is
   drawn as the uncertainty W Δ in a branch above the plant: from u into the input of G (relative error) or from u to
   the output of G (additive error). Each part names the input of the settings it is set by (data-go: its id), so
   that the page can go there (433-block-view.ts). */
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
const sub = (base: string, s: string) => `${base}<tspan font-size="11" dy="4">${s}</tspan><tspan dy="-4"></tspan>`;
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
// T: PID
// T: H∞ mixed sensitivity
// T: Decoupler
// T: Loop shaping
// T: H∞ loop shaping
// T: Shaping weight
const KIND_NAMES: Record<CtrlKind, string> = {
  pid: 'PID',
  mixsyn: 'H∞ mixed sensitivity',
  decouple: 'PID',
  shape: 'Loop shaping',
  hinfls: 'H∞ loop shaping',
};

// the controller from x on the row y: its blocks, and where u leaves it
function controller(d: Pen, p: DiagramParts, x: number, y: number) {
  const blocks: { text: string; above: string }[] =
    p.ctrl === 'decouple'
      ? [
          { text: sub('K', 'PID') + '(s)', above: T('PID') },
          { text: 'G(0)<tspan font-size="11" dy="-7">−1</tspan><tspan dy="7"></tspan>', above: T('Decoupler') },
        ]
      : p.ctrl === 'hinfls'
        ? [
            { text: sub('K', '∞') + '(s)', above: T('H∞ loop shaping') },
            { text: sub('W', '1') + '(s)', above: T('Shaping weight') },
          ]
        : [{ text: 'K(s)', above: T(KIND_NAMES[p.ctrl]) }];
  let cur = x;
  const left = x;
  blocks.forEach((b, i) => {
    const w = Math.max(64, textW(b.above, 11) + 12);
    if (i > 0) {
      d.line([cur, y, cur + 26, y]);
      cur += 28;
    }
    cur = block(d, cur, y, w, b.text, b.above, 'ctrlSel', 'Controller');
  });
  // the reduced controller (for H∞ loop shaping its K∞)
  if (p.red > 0) {
    const t = esc(T('Reduced to order {n}', { n: p.red }));
    d.text(left + (p.ctrl === 'hinfls' ? 32 : (cur - left) / 2), y + BH / 2 + 15, t, MID + SMALL);
    d.go(left, y + BH / 2 + 2, cur - left, 18, 'redOrder', 'Reduction and implementation');
  }
  return { left, right: cur };
}

/** The block diagram of the parts: its SVG, width and height */
export function diagramOf(p: DiagramParts): { svg: string; w: number; h: number } {
  const d = pen(),
    up = p.unc !== 'none',
    // the row, and the branch of the uncertainty above it
    Y = up ? 128 : 66,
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
  const dig = p.Ts > 0;
  let boxL = 0;
  if (dig) {
    // the sampler: a switch on the line of e
    boxL = cur + 30;
    d.line([cur, Y, boxL + 4, Y], false);
    d.line([boxL + 4, Y, boxL + 20, Y - 10], false);
    d.line([boxL + 22, Y, boxL + 40, Y]);
    cur = boxL + 42;
  } else {
    d.line([cur, Y, cur + 38, Y]);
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
    const top = Y - BH / 2 - 26,
      t = esc(T('Digital controller (Ts = {T} s)', { T: String(p.Ts) }));
    d.dashed(boxL - 8, top, boxR - boxL + 8, BH + 46 + (p.red > 0 ? 12 : 0));
    d.text(boxL - 4, top - 5, t, SMALL);
    d.go(boxL - 8, top - 18, boxR - boxL + 8, 18, 'discTs', 'Reduction and implementation');
    cur = boxR;
  }
  // u, and the branch of u to the uncertainty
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
  // y and the feedback
  const yb = x + 40,
    end = yb + 40,
    FB = Y + BH / 2 + (p.vary || p.red > 0 || dig ? 52 : 34);
  d.text(x + 12, Y - 8, 'y', IT);
  d.line([x, Y, end, Y]);
  d.dot(yb, Y);
  d.line([yb, Y, yb, FB, sx, FB, sx, Y + 13]);
  // the sizes of the signals of a multivariable plant
  if (p.p > 1 || p.m > 1)
    d.text(12, FB + 26, esc(T('r, e, y: {p} signals; u: {m} signals', { p: p.p, m: p.m })), SMALL);
  const h = FB + (p.p > 1 || p.m > 1 ? 36 : 16);
  return { svg: d.svg(end + 20, h), w: end + 20, h };
}
