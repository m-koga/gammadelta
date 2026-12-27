// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The sketch of the plant in the card Plant =================
   Each example plant (MODELS of 050-models.ts) has a schematic drawing in SVG shown under the choice of the model:
   the machine or the process with the symbols of its parameters, its input u and its output y. A new example is an
   entry of SKETCHES (tests/kinds.test.ts checks that every example has one). The plants entered by the user have
   none. The words are English keys of the dictionary (T). */
import { T } from './020-i18n.ts';

// a symbol with a subscript, as SVG text: J_M → J with a subscript M
function sym(s: string): string {
  const [base, sub] = s.split('_');
  return sub ? `${base}<tspan class="sub" dy="3">${sub}</tspan><tspan dy="-3"> </tspan>` : base;
}
// a text at (x, y): a label (class) and its anchor
const text = (x: number, y: number, t: string, cls = '', anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${t}</text>`;
// an arrow from (x1, y1) to (x2, y2)
const arrow = (x1: number, y1: number, x2: number, y2: number, cls = '') =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="ar ${cls}" marker-end="url(#psArrow)"/>`;
// a coil spring from x1 to x2 at height y
function spring(x1: number, x2: number, y: number, turns = 6): string {
  const d = (x2 - x1) / (turns * 2 + 2);
  let p = `M${x1},${y} l${d},0`;
  for (let i = 0; i < turns * 2; i++) p += ` l${d},${i % 2 ? 7 : -7}`;
  return `<path d="${p} L${x2},${y}" class="ln"/>`;
}
// a dashpot (damper) from x1 to x2 at height y
const damper = (x1: number, x2: number, y: number) => {
  const m = (x1 + x2) / 2;
  return `<path d="M${x1},${y} H${m - 6} M${m - 12},${y - 7} H${m + 4} V${y + 7} H${m - 12} M${m - 2},${y - 5} V${y + 5} M${m - 2},${y} H${x2}" class="ln"/>`;
};
// a small step response: a curve of points (x from 0 to 1, y from 0 to 1) in the box (x, y, w, h)
function response(x: number, y: number, w: number, h: number, f: (t: number) => number, label: string): string {
  const pts = Array.from({ length: 41 }, (_, i) => i / 40)
    .map(
      t =>
        `${(x + t * w).toFixed(1)},${(y + h - Math.max(-0.3, Math.min(1.3, f(t))) * h * 0.75 - h * 0.15).toFixed(1)}`,
    )
    .join(' ');
  return (
    `<path d="M${x},${y} V${y + h} H${x + w}" class="axis"/>` +
    `<polyline points="${pts}" class="out"/>` +
    text(x + w / 2, y + h + 12, label, 'small')
  );
}
// a block with a text
const block = (x: number, y: number, w: number, h: number, t: string, cls = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" class="blk ${cls}"/>` + text(x + w / 2, y + h / 2 + 4, t);

// T: Motor
// T: Shaft
// T: Load
// T: torque
// T: force
// T: position
// T: Actuator
// T: step response
// T: reflux
// T: boilup
// T: top composition
// T: bottom composition
// T: Pump 1
// T: Pump 2
// T: level
// two inertias: the motor, the shaft and the load; the speed measured at the motor or at the load
function twoInertia(at: 'motor' | 'load'): string {
  const out = at === 'motor' ? [52, 'ω_M'] : [232, 'ω_L'];
  return (
    arrow(4, 55, 24, 55, 'in') +
    text(13, 48, 'u', 'in') +
    text(2, 104, `u: ${T('torque')}`, 'small in', 'start') +
    block(24, 33, 58, 44, T('Motor'), 'b1') +
    text(53, 90, sym('J_M')) +
    spring(82, 160, 55, 5) +
    text(119, 40, `${T('Shaft')} ${sym('k')}, ${sym('c')}`) +
    `<ellipse cx="190" cy="55" rx="30" ry="34" class="blk b2"/>` +
    text(190, 59, T('Load')) +
    text(190, 102, sym('J_L')) +
    `<path d="M${(out[0] as number) - 14},20 a16,10 0 0 1 28,0" class="ar out" marker-end="url(#psArrow)"/>` +
    text((out[0] as number) + 18, 16, `${sym(out[1] as string)} = y`, 'out', 'start') +
    text(250, 104, `${sym('d_M')}, ${sym('d_L')}`, 'small', 'start')
  );
}

/** The sketch of each example plant: the inside of its SVG (viewBox 0 0 320 115) */
const SKETCHES: Record<string, () => string> = {
  twoMotor: () => twoInertia('motor'),
  twoLoad: () => twoInertia('load'),
  lag: () =>
    arrow(6, 45, 40, 45, 'in') +
    text(20, 38, 'u', 'in') +
    block(40, 27, 92, 36, `K/(${sym('T')}s + 1)`, 'b1') +
    arrow(132, 45, 166, 45, 'out') +
    text(150, 38, 'y', 'out') +
    response(190, 15, 110, 70, t => 1 - Math.exp(-5 * t), T('step response')),
  msd: () =>
    `<path d="M14,15 V95" class="wall"/>` +
    spring(14, 92, 38, 5) +
    text(53, 28, sym('k')) +
    damper(14, 92, 74) +
    text(53, 96, sym('c')) +
    block(92, 22, 64, 66, sym('m'), 'b2') +
    arrow(156, 55, 200, 55, 'in') +
    text(160, 44, `u (${T('force')})`, 'in', 'start') +
    `<path d="M124,100 H200" class="ar out" marker-end="url(#psArrow)"/>` +
    text(206, 104, `y (${T('position')})`, 'out', 'start'),
  nmp: () =>
    arrow(6, 45, 32, 45, 'in') +
    text(18, 38, 'u', 'in') +
    block(32, 25, 118, 40, `K(1 − s/${sym('z')})/(${sym('T')}s + 1)`, 'b1') +
    arrow(150, 45, 178, 45, 'out') +
    text(164, 38, 'y', 'out') +
    response(198, 15, 106, 70, t => 1 - Math.exp(-5 * t) - 1.6 * 5 * t * Math.exp(-12 * t) * 1.1, T('step response')),
  upole: () =>
    arrow(4, 45, 24, 45, 'in') +
    text(13, 38, 'u', 'in') +
    block(24, 27, 78, 36, `1/(${sym('T')}s + 1)`, 'b1') +
    text(63, 78, T('Actuator'), 'small') +
    arrow(102, 45, 122, 45) +
    block(122, 27, 70, 36, `K/(s − ${sym('p')})`, 'b2') +
    arrow(192, 45, 212, 45, 'out') +
    text(202, 38, 'y', 'out') +
    response(226, 15, 82, 70, t => 0.15 * (Math.exp(2.2 * t) - 1), T('step response')),
  distill: () =>
    `<rect x="96" y="10" width="40" height="96" rx="8" class="blk b2"/>` +
    [28, 44, 60, 76, 92].map(y => `<line x1="100" y1="${y}" x2="132" y2="${y}" class="tray"/>`).join('') +
    arrow(56, 30, 96, 30, 'in') +
    text(2, 20, `${sym('u_1')}: ${T('reflux')} L`, 'in', 'start') +
    arrow(56, 88, 96, 88, 'in') +
    text(2, 104, `${sym('u_2')}: ${T('boilup')} V`, 'in', 'start') +
    arrow(136, 22, 160, 22, 'out') +
    text(163, 26, `${sym('y_1')}: ${T('top composition')}`, 'out', 'start') +
    arrow(136, 96, 160, 96, 'out') +
    text(163, 100, `${sym('y_2')}: ${T('bottom composition')}`, 'out', 'start') +
    text(116, 64, sym('τ'), 'small'),
  fourtank: () => {
    const tank = (x: number, y: number, n: number, lvl: number) =>
      `<rect x="${x}" y="${y}" width="34" height="30" class="blk"/>` +
      `<rect x="${x + 1}" y="${y + 30 - lvl}" width="32" height="${lvl - 1}" class="water"/>` +
      text(x + 17, y + 20, String(n), 'small');
    return (
      tank(100, 12, 3, 16) +
      tank(186, 12, 4, 12) +
      tank(100, 68, 1, 20) +
      tank(186, 68, 2, 18) +
      // the outlets: 3 into 1, 4 into 2
      `<path d="M117,42 V66 M203,42 V66" class="ln dash"/>` +
      // pump 1: γ₁ to tank 1, 1 − γ₁ to tank 4; pump 2: γ₂ to tank 2, 1 − γ₂ to tank 3
      block(8, 70, 50, 22, T('Pump 1'), 'b1') +
      block(262, 70, 50, 22, T('Pump 2'), 'b1') +
      `<path d="M58,80 H90 V64 M90,64 H107" class="ln in"/>` +
      `<path d="M58,80 H72 V6 H210 V10" class="ln in"/>` +
      `<path d="M262,80 H240 V64 M240,64 H210" class="ln in2"/>` +
      `<path d="M262,80 H250 V2 H120 V10" class="ln in2"/>` +
      text(33, 64, `${sym('u_1')} (${sym('γ_1')})`, 'in small') +
      text(287, 64, `${sym('u_2')} (${sym('γ_2')})`, 'in2 small') +
      text(150, 110, `${sym('y_1')}, ${sym('y_2')}: ${T('level')} 1, 2`, 'out small')
    );
  },
};

/** The SVG of the sketch of a plant ('' for a plant entered by the user) */
export function plantSketch(plant: string): string {
  const draw = SKETCHES[plant];
  if (!draw) return '';
  return (
    `<svg viewBox="0 0 320 115" xmlns="http://www.w3.org/2000/svg" class="plant-sketch-svg" role="img">` +
    `<defs><marker id="psArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"/></marker></defs>` +
    draw() +
    `</svg>`
  );
}
