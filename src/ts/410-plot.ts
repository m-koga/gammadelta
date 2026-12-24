// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Plots on a canvas =================
   drawPlot draws lines over a linear or logarithmic x axis, with a grid, ticks, axis labels and a legend. Points that
   are not finite are left out (the line breaks there). */
import { LANGUAGES } from './015-languages.ts';
import { LANG } from './020-i18n.ts';

export interface Series {
  x: number[];
  y: number[];
  color: string;
  label: string;
  dash?: number[];
  width?: number;
  /** draw a dot at each point (no line) */
  dots?: boolean;
}
export interface PlotOptions {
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

/** Draws a plot on a canvas (sized to its box, for the device's pixel ratio) */
export function drawPlot(cv: HTMLCanvasElement, o: PlotOptions) {
  const dpr = window.devicePixelRatio || 1,
    W = cv.clientWidth || 600,
    H = cv.clientHeight || 300;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  const g = cv.getContext('2d')!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  const font = LANGUAGES[LANG].font,
    L = 58,
    R = 12,
    Tp = 10,
    B = 40,
    pw = W - L - R,
    ph = H - Tp - B;
  const fx = (x: number) => (o.xlog ? Math.log10(x) : x);
  const xs = o.series.flatMap(s => s.x.filter(v => Number.isFinite(fx(v))).map(fx)),
    ys = o.series.flatMap(s => s.y.filter(Number.isFinite));
  if (!xs.length || !ys.length) return;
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
  const px = (x: number) => L + ((fx(x) - x0) / (x1 - x0)) * pw,
    py = (y: number) => Tp + ((y1 - y) / (y1 - y0)) * ph;
  // grid and ticks
  g.font = `12px ${font}`;
  g.strokeStyle = '#e6e1ef';
  g.fillStyle = '#6b6478';
  g.lineWidth = 1;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  if (o.xlog)
    for (let d = Math.ceil(x0); d <= Math.floor(x1); d++) {
      const X = L + ((d - x0) / (x1 - x0)) * pw;
      g.beginPath();
      g.moveTo(X, Tp);
      g.lineTo(X, Tp + ph);
      g.stroke();
      g.fillText(`10${d < 0 ? '⁻' : ''}${String(Math.abs(d)).replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c])}`, X, Tp + ph + 4);
    }
  else {
    const st = nice(x1 - x0);
    for (let v = Math.ceil(x0 / st) * st; v <= x1 + 1e-9 * st; v += st) {
      const X = px(v);
      g.beginPath();
      g.moveTo(X, Tp);
      g.lineTo(X, Tp + ph);
      g.stroke();
      g.fillText(fmt(v), X, Tp + ph + 4);
    }
  }
  const sy = nice(y1 - y0);
  g.textAlign = 'right';
  g.textBaseline = 'middle';
  for (let v = Math.ceil(y0 / sy) * sy; v <= y1 + 1e-9 * sy; v += sy) {
    const Y = py(v);
    g.beginPath();
    g.moveTo(L, Y);
    g.lineTo(L + pw, Y);
    g.stroke();
    g.fillText(fmt(v), L - 4, Y);
  }
  g.strokeStyle = '#8a829a';
  g.strokeRect(L, Tp, pw, ph);
  // labels
  g.fillStyle = '#1f1a2b';
  g.textAlign = 'center';
  g.textBaseline = 'bottom';
  g.fillText(o.xlabel, L + pw / 2, H - 2);
  g.save();
  g.translate(12, Tp + ph / 2);
  g.rotate(-Math.PI / 2);
  g.textBaseline = 'middle';
  g.fillText(o.ylabel, 0, 0);
  g.restore();
  // lines, clipped to the plot area
  g.save();
  g.beginPath();
  g.rect(L, Tp, pw, ph);
  g.clip();
  for (const s of o.series) {
    g.strokeStyle = s.color;
    g.lineWidth = s.width ?? 2;
    g.setLineDash(s.dash ?? []);
    if (s.dots) {
      g.fillStyle = s.color;
      s.x.forEach((x, i) => {
        if (!Number.isFinite(s.y[i])) return;
        g.beginPath();
        g.arc(px(x), py(s.y[i]), 3.5, 0, 2 * Math.PI);
        g.fill();
      });
      continue;
    }
    g.beginPath();
    let pen = false;
    s.x.forEach((x, i) => {
      const y = s.y[i];
      if (!Number.isFinite(y) || !Number.isFinite(fx(x))) {
        pen = false;
        return;
      }
      if (pen) g.lineTo(px(x), py(y));
      else g.moveTo(px(x), py(y));
      pen = true;
    });
    g.stroke();
  }
  g.restore();
  g.setLineDash([]);
  // legend
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  let lx = L + 8;
  const ly = Tp + 12;
  for (const s of o.series) {
    if (!s.label) continue;
    const tw = g.measureText(s.label).width;
    if (lx + 28 + tw > L + pw) break;
    g.strokeStyle = s.color;
    g.lineWidth = s.width ?? 2;
    g.setLineDash(s.dash ?? []);
    g.beginPath();
    g.moveTo(lx, ly);
    g.lineTo(lx + 20, ly);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#1f1a2b';
    g.fillText(s.label, lx + 24, ly);
    lx += 34 + tw;
  }
}
