// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Plots on a canvas =================
   drawPlot draws lines over a linear or logarithmic x axis, with a grid, ticks, axis labels and a legend. Points that
   are not finite are left out (the line breaks there). */
import { LANGUAGES } from './015-languages.ts';
import { LANG } from './020-i18n.ts';

interface Series {
  x: number[];
  y: number[];
  color: string;
  label: string;
  dash?: number[];
  width?: number;
  /** draw a dot at each point (no line) */
  dots?: boolean;
  /** the radius of the dots (3.5 px) */
  dotRadius?: number;
}
interface PlotOptions {
  series: Series[];
  xlog?: boolean;
  xlabel: string;
  ylabel: string;
  /** the x and y ranges; otherwise from the data */
  xlim?: [number, number];
  ylim?: [number, number];
}

const nice = (span: number) => {
  const p = 10 ** Math.floor(Math.log10(span / 5)),
    f = span / 5 / p;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
};
const fmt = (v: number) =>
  Math.abs(v) < 1e-12 ? '0' : Math.abs(v) >= 1e4 || Math.abs(v) < 1e-3 ? v.toExponential(0) : String(+v.toPrecision(4));

// the frame of a plot: the box of the plot area (left, top, width, height), the ranges of x (in log10 for a log axis)
// and y, and the maps to the canvas; null without finite data
function frameOf(o: PlotOptions, W: number, H: number) {
  const L = 58,
    Tp = 10,
    pw = W - L - 12,
    ph = H - Tp - 40,
    fx = (x: number) => (o.xlog ? Math.log10(x) : x),
    xs = o.series.flatMap(s => s.x.filter(v => Number.isFinite(fx(v))).map(fx)),
    ys = o.series.flatMap(s => s.y.filter(Number.isFinite));
  if (!xs.length || !ys.length) return null;
  let [x0, x1] = o.xlim ? [fx(o.xlim[0]), fx(o.xlim[1])] : [Math.min(...xs), Math.max(...xs)],
    [y0, y1] = o.ylim ?? [Math.min(...ys), Math.max(...ys)];
  if (x1 === x0) x1 = x0 + 1;
  if (y1 - y0 < 1e-9 * Math.max(1, Math.abs(y0))) {
    y0 -= 1;
    y1 += 1;
  }
  const pad = (y1 - y0) * 0.06;
  if (!o.ylim) {
    y0 -= pad;
    y1 += pad;
  }
  return {
    L,
    Tp,
    pw,
    ph,
    x0,
    x1,
    y0,
    y1,
    fx,
    px: (x: number) => L + ((fx(x) - x0) / (x1 - x0)) * pw,
    py: (y: number) => Tp + ((y1 - y) / (y1 - y0)) * ph,
  };
}
type Frame = NonNullable<ReturnType<typeof frameOf>>;
// a line of the grid from (xa, ya) to (xb, yb)
function gridLine(g: CanvasRenderingContext2D, xa: number, ya: number, xb: number, yb: number) {
  g.beginPath();
  g.moveTo(xa, ya);
  g.lineTo(xb, yb);
  g.stroke();
}
// the grid and the ticks of both axes, and the box of the plot area
function grid(g: CanvasRenderingContext2D, o: PlotOptions, f: Frame, font: string) {
  const { L, Tp, pw, ph, x0, x1, y0, y1 } = f;
  g.font = `12px ${font}`;
  g.strokeStyle = '#e6e1ef';
  g.fillStyle = '#6b6478';
  g.lineWidth = 1;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  if (o.xlog)
    for (let d = Math.ceil(x0); d <= Math.floor(x1); d++) {
      const X = L + ((d - x0) / (x1 - x0)) * pw;
      gridLine(g, X, Tp, X, Tp + ph);
      g.fillText(`10${d < 0 ? '⁻' : ''}${String(Math.abs(d)).replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c])}`, X, Tp + ph + 4);
    }
  else {
    const st = nice(x1 - x0);
    for (let v = Math.ceil(x0 / st) * st; v <= x1 + 1e-9 * st; v += st) {
      const X = f.px(v);
      gridLine(g, X, Tp, X, Tp + ph);
      g.fillText(fmt(v), X, Tp + ph + 4);
    }
  }
  const sy = nice(y1 - y0);
  g.textAlign = 'right';
  g.textBaseline = 'middle';
  for (let v = Math.ceil(y0 / sy) * sy; v <= y1 + 1e-9 * sy; v += sy) {
    const Y = f.py(v);
    gridLine(g, L, Y, L + pw, Y);
    g.fillText(fmt(v), L - 4, Y);
  }
  g.strokeStyle = '#8a829a';
  g.strokeRect(L, Tp, pw, ph);
}
// the labels of the axes
function labels(g: CanvasRenderingContext2D, o: PlotOptions, f: Frame, H: number) {
  g.fillStyle = '#1f1a2b';
  g.textAlign = 'center';
  g.textBaseline = 'bottom';
  g.fillText(o.xlabel, f.L + f.pw / 2, H - 2);
  g.save();
  g.translate(12, f.Tp + f.ph / 2);
  g.rotate(-Math.PI / 2);
  g.textBaseline = 'middle';
  g.fillText(o.ylabel, 0, 0);
  g.restore();
}
// a series: its line (broken at the points that are not finite) or its dots
function seriesLine(g: CanvasRenderingContext2D, s: Series, f: Frame) {
  g.strokeStyle = s.color;
  g.lineWidth = s.width ?? 2;
  g.setLineDash(s.dash ?? []);
  if (s.dots) {
    g.fillStyle = s.color;
    s.x.forEach((x, i) => {
      if (!Number.isFinite(s.y[i])) return;
      g.beginPath();
      g.arc(f.px(x), f.py(s.y[i]), s.dotRadius ?? 3.5, 0, 2 * Math.PI);
      g.fill();
    });
    return;
  }
  g.beginPath();
  let pen = false;
  s.x.forEach((x, i) => {
    const y = s.y[i];
    if (!Number.isFinite(y) || !Number.isFinite(f.fx(x))) {
      pen = false;
      return;
    }
    if (pen) g.lineTo(f.px(x), f.py(y));
    else g.moveTo(f.px(x), f.py(y));
    pen = true;
  });
  g.stroke();
}
// the legend at the top of the plot area, as many labels as fit
function legend(g: CanvasRenderingContext2D, o: PlotOptions, f: Frame) {
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  let lx = f.L + 8;
  const ly = f.Tp + 12;
  for (const s of o.series) {
    if (!s.label) continue;
    const tw = g.measureText(s.label).width;
    if (lx + 28 + tw > f.L + f.pw) break;
    if (s.dots) {
      // a dot for a series of dots
      g.fillStyle = s.color;
      g.beginPath();
      g.arc(lx + 10, ly, s.dotRadius ?? 3.5, 0, 2 * Math.PI);
      g.fill();
    } else {
      g.strokeStyle = s.color;
      g.lineWidth = s.width ?? 2;
      g.setLineDash(s.dash ?? []);
      gridLine(g, lx, ly, lx + 20, ly);
      g.setLineDash([]);
    }
    g.fillStyle = '#1f1a2b';
    g.fillText(s.label, lx + 24, ly);
    lx += 34 + tw;
  }
}

/** Sizes a canvas to its box for the device's pixel ratio: its context, drawing in CSS pixels, and its size */
export function fitCanvas(cv: HTMLCanvasElement) {
  const dpr = window.devicePixelRatio || 1,
    W = cv.clientWidth || 600,
    H = cv.clientHeight || 300;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  const g = cv.getContext('2d');
  if (!g) return null;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { g, W, H };
}

/** Draws a plot on a canvas (sized to its box, for the device's pixel ratio) */
export function drawPlot(cv: HTMLCanvasElement, o: PlotOptions) {
  const fit = fitCanvas(cv);
  if (!fit) return;
  const { g, W, H } = fit;
  g.clearRect(0, 0, W, H);
  const f = frameOf(o, W, H);
  if (!f) return;
  grid(g, o, f, LANGUAGES[LANG].font);
  labels(g, o, f, H);
  // the lines, clipped to the plot area
  g.save();
  g.beginPath();
  g.rect(f.L, f.Tp, f.pw, f.ph);
  g.clip();
  for (const s of o.series) seriesLine(g, s, f);
  g.restore();
  g.setLineDash([]);
  legend(g, o, f);
}

/** The points of a curve of μ at the frequencies added around its peaks (045-mu.ts, refine), as small dots */
export const addedDots = (w: number[], y: number[], added: boolean[], color: string, label: string) => ({
  x: w.filter((_, i) => added[i]),
  y: y.filter((_, i) => added[i]),
  color,
  label,
  dots: true,
  dotRadius: 2.2,
});
