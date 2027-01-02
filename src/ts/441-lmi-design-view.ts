// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel Design with LMIs =================
   The second textbook, chapter 8 (101-lmi-design.ts): the state feedback u = Kx of the H2 or H∞ objective with an LMI
   region of the closed-loop poles (decay rate and damping), on the plant or on every vertex of the box of the uncertain
   parameters; its poles with the region, the responses of y to a unit step of the input disturbance, and a table of K,
   the bound of the LMIs, the actual norms and the poles; and the H∞ output feedback of the mixed-sensitivity weights by
   the Riccati equations and by LMIs. Computed after the page is drawn, and kept while its inputs stay the same. */
import { T } from './020-i18n.ts';
import { S, type State } from './060-state.ts';
import type { Result } from './090-analysis.ts';
import { type lmiDesign, lmiDesignSteps, type ofbCompare } from './101-lmi-design.ts';
import { $ } from './400-dom.ts';
import { table, yesNo, type Row } from './402-tables.ts';
import { addView } from './408-panel-views.ts';
import { drawPlot } from './410-plot.ts';
import { work } from './411-worker.ts';
import { clearPlot, num, VARY_COLORS } from './412-view-kit.ts';
import { busyLine, later, stoppedLine } from './413-later.ts';
import { fieldCheck, fieldNumber, fieldOptions, fieldSelect } from './419-setting-inputs.ts';

type Design = NonNullable<ReturnType<typeof lmiDesign>>;
// the comparison of the H∞ output feedback, kept by the plant and the weights (it takes some seconds)
let ofb: { key: string; v: ReturnType<typeof ofbCompare> } | null = null;
const keyOf = (r: Result, st: State) =>
  JSON.stringify([r.G, st.plant, st.p[st.plant], st.upar.pct[st.plant], st.w, st.lmides]);
// the design for the inputs of the page (null for a plant that is not a single loop), computed after the page is drawn
const result = later<Design | null>('lmides', keyOf);

// T: Computing the LMIs…
// T: For a single loop only (one input and one output)
/** The panel Design with LMIs */
function drawLmides(r: Result, st: State) {
  if (!st.panels.includes('lmides')) return;
  const d = result.get(r, st);
  if (d !== undefined) return show(d);
  const stopped = result.stopped(r, st);
  clearPlot($<HTMLCanvasElement>('ldPoles'), stopped ? T('Stopped') : T('Computing the LMIs…'));
  clearPlot($<HTMLCanvasElement>('ldStep'), '');
  if (stopped) return $('ldInfo').replaceChildren(stoppedLine(() => result.again()));
  $('ldInfo').replaceChildren(busyLine('', () => result.stop()));
  result.run(
    r,
    st,
    async () => {
      const okey = JSON.stringify([r.G, st.w]);
      if (ofb?.key !== okey) ofb = { key: okey, v: await work('lmides', 'ofbCompare', r.G, st.w) };
      return work('lmides', 'lmiDesign', st, r.G);
    },
    show,
  );
}

// T: The LMIs could not be solved (no K meets them, or the solver failed)
// T: nominal
// T: vertices of the box
// T: boundary of the region
// T: Output y for a unit step of the input disturbance
/** Draws a design (null: the note that the design needs a single loop) */
function show(d: Design | null) {
  const cp = $<HTMLCanvasElement>('ldPoles'),
    cs = $<HTMLCanvasElement>('ldStep');
  if (!d) {
    clearPlot(cp, T('For a single loop only (one input and one output)'));
    clearPlot(cs, '');
    $('ldInfo').replaceChildren();
    return;
  }
  if (!d.design || !d.nominal) {
    clearPlot(cp, T('The LMIs could not be solved (no K meets them, or the solver failed)'));
    clearPlot(cs, '');
    $('ldInfo').replaceChildren(table(ofbRows()));
    return;
  }
  const all = [d.nominal, ...d.vertices];
  drawPoles(cp, d, all);
  drawSteps(cs, lmiDesignSteps(d.nominal, d.vertices));
  $('ldInfo').replaceChildren(table([...designRows(d), ...ofbRows()]));
}

type Loop = NonNullable<Design['nominal']>;
// the poles of the nominal loop and of those at the vertices of the box, with the boundary of the region
function drawPoles(cp: HTMLCanvasElement, d: Design, all: Loop[]) {
  const re = all.flatMap(c => c.poles.map(z => z.re)),
    im = all.flatMap(c => c.poles.map(z => Math.abs(z.im))),
    top = Math.max(1, ...im) * 1.15,
    // the plot shows the poles near the axes and the region; a much faster real pole is left out (the table gives
    // its count)
    far = Math.max(3 * top, 1.5 * d.spec.alpha, 3 * Math.max(...re.map(Math.abs).filter(v => v < 10 * top), 1)),
    xr = -Math.min(far, Math.abs(Math.min(...re, -d.spec.alpha)) * 1.15),
    th = Math.acos(Math.min(1, Math.max(0, d.spec.zeta))),
    region = [
      ...(d.spec.alpha > 0 ? [{ x: [-d.spec.alpha, -d.spec.alpha], y: [-top, top] }] : []),
      ...(d.spec.zeta > 0 ? [1, -1].map(sg => ({ x: [0, xr], y: [0, sg * Math.abs(xr) * Math.tan(th)] })) : []),
    ],
    dots = (cs: Loop[], color: string, label: string) => ({
      x: cs.flatMap(c => c.poles.map(z => z.re)),
      y: cs.flatMap(c => c.poles.map(z => z.im)),
      color,
      label,
      dots: true,
    });
  drawPlot(cp, {
    xlabel: 'Re s',
    ylabel: 'Im s',
    xlim: [xr, Math.max(0.05 * Math.abs(xr), 0.1)],
    ylim: [-top, top],
    series: [
      ...region.map((g, i) => ({
        ...g,
        color: '#d9452b',
        label: i ? '' : T('boundary of the region'),
        dash: [6, 4],
        width: 1.4,
      })),
      ...(d.vertices.length ? [dots(d.vertices, '#9aa4b5', T('vertices of the box'))] : []),
      dots([d.nominal!], '#1f1a2b', T('nominal')),
    ],
  });
}

// the responses of y to a unit step of w (the first output of the closed loop, from its input)
function drawSteps(cs: HTMLCanvasElement, resp: ReturnType<typeof lmiDesignSteps>) {
  drawPlot(cs, {
    xlabel: T('Time t (s)'),
    ylabel: T('Output y for a unit step of the input disturbance'),
    series: resp.map((s, i) => ({
      x: s.t,
      y: s.y,
      color: i ? VARY_COLORS[(i - 1) % VARY_COLORS.length] : '#1f1a2b',
      label: i ? (i === 1 ? T('vertices of the box') : '') : T('nominal'),
      width: i ? 1 : 2.2,
    })),
  });
}

// T: State feedback K
// T: Bound of the LMIs (γ or √tr W)
// T: Norm with K (nominal)
// T: Largest norm at the vertices of the box
// T: Largest real part of the poles
// T: Least damping of the poles
// T: Real part of the fastest pole
// T: Poles in the region (nominal and vertices)
/** The rows of the state feedback */
function designRows(d: Design): Row[] {
  const s = d.design!,
    nom = d.nominal!,
    all = [nom, ...d.vertices],
    inRegion = all.every(c => c.abscissa < -d.spec.alpha + 1e-9 && c.damping >= d.spec.zeta - 1e-9);
  return [
    [T('State feedback K'), `[${s.K[0].map(v => num(v)).join(', ')}]`],
    [T('Bound of the LMIs (γ or √tr W)'), num(s.bound)],
    [T('Norm with K (nominal)'), num(nom.norm)],
    ...(d.vertices.length
      ? [[T('Largest norm at the vertices of the box'), num(Math.max(...d.vertices.map(c => c.norm)))] as Row]
      : []),
    [T('Largest real part of the poles'), num(Math.max(...all.map(c => c.abscissa)))],
    [T('Least damping of the poles'), num(Math.min(...all.map(c => c.damping)))],
    [T('Real part of the fastest pole'), num(Math.min(...all.flatMap(c => c.poles.map(z => z.re))))],
    [T('Poles in the region (nominal and vertices)'), ...yesNo(inRegion)],
  ];
}

// T: H∞ output feedback of the mixed-sensitivity weights: γ_opt by the Riccati equations
// T: H∞ output feedback: γ_opt by LMIs
// T: LMI controller for 1.1 γ_opt: ‖F_l(P, K)‖∞ (order)
/** The rows of the H∞ output feedback by the two methods */
function ofbRows(): Row[] {
  const v = ofb?.v;
  if (!v) return [];
  return [
    [T('H∞ output feedback of the mixed-sensitivity weights: γ_opt by the Riccati equations'), num(v.riccati)],
    [T('H∞ output feedback: γ_opt by LMIs'), num(v.lmi)],
    [T('LMI controller for 1.1 γ_opt: ‖F_l(P, K)‖∞ (order)'), `${num(v.achieved)} (${v.order})`],
  ];
}

addView('lmides', {
  draw: drawLmides,
  build: () => {
    const d = S.lmides;
    fieldOptions('ldObj', 'lmides.obj');
    $<HTMLInputElement>('ldRho').value = String(d.rho);
    $<HTMLInputElement>('ldAlpha').value = String(d.alpha);
    $<HTMLInputElement>('ldZeta').value = String(d.zeta);
    $<HTMLInputElement>('ldRobust').checked = d.robust;
  },
  init: () => {
    fieldSelect('ldObj', 'lmides.obj');
    fieldNumber('ldRho', 'lmides.rho');
    fieldNumber('ldAlpha', 'lmides.alpha');
    fieldNumber('ldZeta', 'lmides.zeta');
    fieldCheck('ldRobust', 'lmides.robust');
  },
});
