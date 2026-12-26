// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The layout of the panels: rows of panels, their widths and heights, the width of the settings =================
   As the arrangement "Rows" of SigmaOmega: the panels of the views are in rows, each of 1 to MAX_IN_ROW panels side by
   side; a panel is moved to another row or to a new row (movePanel, or one step with the arrow keys, stepPanel), the
   border between two panels of a row shares their widths (resizeBorder), the bottom edge of a panel sets the height of
   its drawing (setHeight), and the right edge of the settings sets their width (setSide). Every function returns a new
   layout; layoutOf takes a saved one, keeping what is valid (the page keeps it in the browser, 490-panel-layout.ts).
   The first layout: the block diagram at the top, then one panel a row. Panels can also be placed under the settings
   panel, at its width (moveUnder; 121-layout-under.ts of LambdaPhi). As layout of LambdaPhi (115-layout.ts). */
import { firstRows, PANEL_IDS, type PanelId, renamedPanels } from './057-panels.ts';

/** The most panels side by side in a row */
const MAX_IN_ROW = 4;
/** The limits of the height of a drawing, of the width of the settings (px), and of the width of a panel in its row */
const HEIGHT = { min: 120, max: 1200 };
const SIDE = { min: 260, max: 900, first: 340 };
const WEIGHT = { min: 0.01, max: 6 };

/** A layout: the rows of panels, the share of each panel in the width of its row (relative), the heights of the
 *  drawings set by hand (px), and the width of the settings set by hand (0: the first width) */
export interface Layout {
  rows: PanelId[][];
  weights: Partial<Record<PanelId, number>>;
  heights: Partial<Record<PanelId, number>>;
  side: number;
  /** The settings panel folded into a narrow button (as in SigmaOmega) */
  folded: boolean;
  /** The panels placed under the settings panel, at its width, in their order (490-panel-layout.ts); each keeps its
   *  place in the rows, where it goes back */
  under: PanelId[];
}

/** The first layout: one panel a row, the block diagram at the top */
export function defaultLayout(): Layout {
  return {
    rows: firstRows(),
    weights: {},
    heights: {},
    side: 0,
    folded: false,
    under: [],
  };
}
/** The share of a panel in the width of its row */
export const weightOf = (l: Layout, id: PanelId) => l.weights[id] ?? 1;
const copy = (l: Layout): Layout => ({
  rows: l.rows.map(r => [...r]),
  weights: { ...l.weights },
  heights: { ...l.heights },
  side: l.side,
  folded: l.folded,
  under: [...l.under],
});
const isPanel = (x: unknown): x is PanelId => (PANEL_IDS as readonly unknown[]).includes(x);
const within = (x: unknown, lim: { min: number; max: number }) =>
  typeof x === 'number' && Number.isFinite(x) && x >= lim.min && x <= lim.max;

/** A layout from a saved one (or anything): its rows of known panels, each once and at most MAX_IN_ROW in a row, the
 *  panels it lacks in rows of their own at the end, and the widths, heights and width of the settings within their
 *  limits; the rest from the first layout */
export function layoutOf(saved: unknown): Layout {
  const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>,
    l = defaultLayout();
  if (!Array.isArray(o.rows)) return l;
  const seen = new Set<PanelId>(),
    rows: PanelId[][] = [];
  for (const r of o.rows) {
    if (!Array.isArray(r)) continue;
    const row: PanelId[] = [];
    for (const id of renamedPanels(r))
      if (isPanel(id) && !seen.has(id) && row.length < MAX_IN_ROW) {
        row.push(id);
        seen.add(id);
      }
    if (row.length) rows.push(row);
  }
  for (const id of PANEL_IDS) if (!seen.has(id)) rows.push([id]);
  l.rows = rows;
  for (const [f, lim] of [
    ['weights', WEIGHT],
    ['heights', HEIGHT],
  ] as const) {
    const v = o[f];
    if (v && typeof v === 'object')
      for (const [old, x] of Object.entries(v))
        for (const id of renamedPanels([old])) if (isPanel(id) && within(x, lim)) l[f][id] = x as number;
  }
  if (within(o.side, SIDE)) l.side = o.side as number;
  l.folded = o.folded === true;
  if (Array.isArray(o.under))
    l.under = renamedPanels(o.under).filter((id, i, a): id is PanelId => isPanel(id) && a.indexOf(id) === i);
  return l;
}

// the row and the place in it of a panel
const placeOf = (l: Layout, id: PanelId) => {
  const row = l.rows.findIndex(r => r.includes(id));
  return { row, at: row < 0 ? -1 : l.rows[row].indexOf(id) };
};
/** Moves a panel into the row `row` before the panel at `at` (at the end when `at` is past it), or, with newRow, into a
 *  new row put before the row `row` (row = the number of rows: at the end); in another row it takes an equal share.
 *  A row that is full refuses the panel (the layout is returned unchanged); a row left empty is removed. A panel
 *  under the settings panel comes back into the views. */
export function movePanel(l: Layout, id: PanelId, to: { row: number; at?: number; newRow?: boolean }): Layout {
  const from = placeOf(l, id);
  if (from.row < 0 || to.row < 0 || to.row > l.rows.length) return l;
  const target = to.newRow ? null : l.rows[to.row];
  if (!to.newRow && (!target || (to.row !== from.row && target.length >= MAX_IN_ROW))) return l;
  const n = copy(l),
    marker = n.rows[to.row];
  n.rows[from.row].splice(from.at, 1);
  // in another row the panel takes an equal share again
  if (to.newRow || to.row !== from.row) delete n.weights[id];
  if (to.newRow) n.rows.splice(to.row, 0, [id]);
  else {
    // `at` counts the panels of the row before the move: past the panel moved, one less after it is taken out
    const at = to.at === undefined ? marker.length : to.row === from.row && to.at > from.at ? to.at - 1 : to.at;
    marker.splice(Math.min(at, marker.length), 0, id);
  }
  n.rows = n.rows.filter(r => r.length);
  n.under = n.under.filter(p => p !== id);
  return n;
}
/** Moves a panel one step (the arrow keys): left or right within its row; up or down into the row above or below (at
 *  its end), or into a new row there when that row is full or the panel is alone at the edge of the rows */
export function stepPanel(l: Layout, id: PanelId, dir: 'left' | 'right' | 'up' | 'down'): Layout {
  const { row, at } = placeOf(l, id);
  if (row < 0) return l;
  if (dir === 'left' || dir === 'right') {
    const to = at + (dir === 'left' ? -1 : 2);
    return to < 0 || to > l.rows[row].length ? l : movePanel(l, id, { row, at: to });
  }
  const alone = l.rows[row].length === 1,
    other = row + (dir === 'up' ? -1 : 1);
  if (other < 0 || other >= l.rows.length)
    return alone ? l : movePanel(l, id, { row: dir === 'up' ? row : row + 1, newRow: true });
  if (l.rows[other].length >= MAX_IN_ROW)
    return movePanel(l, id, { row: dir === 'up' ? other : other + 1, newRow: true });
  return movePanel(l, id, { row: other });
}
/** Shares the width of two panels side by side between them: the first gets the fraction f (0–1) of their width,
 *  within lo–hi (the smallest widths of the two panels as fractions of their width; when they do not fit, the
 *  fraction their smallest widths share) */
export function resizeBorder(l: Layout, a: PanelId, b: PanelId, f: number, lo = 0, hi = 1): Layout {
  const sum = weightOf(l, a) + weightOf(l, b),
    g = lo <= hi ? Math.min(Math.max(f, lo), hi) : lo / (lo + 1 - hi),
    wa = Math.min(Math.max(g * sum, WEIGHT.min), sum - WEIGHT.min),
    n = copy(l);
  n.weights[a] = wa;
  n.weights[b] = sum - wa;
  return n;
}
/** The widths of two panels side by side back to their first shares */
export function resetBorder(l: Layout, a: PanelId, b: PanelId): Layout {
  const first = defaultLayout().weights,
    n = copy(l);
  for (const id of [a, b]) {
    if (first[id]) n.weights[id] = first[id];
    else delete n.weights[id];
  }
  return n;
}
/** Sets the height of the drawing of a panel (null: back to its first height), within HEIGHT */
export function setHeight(l: Layout, id: PanelId, h: number | null): Layout {
  const n = copy(l);
  if (h === null) delete n.heights[id];
  else n.heights[id] = Math.round(Math.min(Math.max(h, HEIGHT.min), HEIGHT.max));
  return n;
}
/** The presets of the menu View settings (the page passes the panels shown in the views: those under the settings
 *  panel stay there): one panel a row, two side by side, or all side by side (rows of MAX_IN_ROW) */
export type Preset = '1' | '2' | 'row';
/** The panels shown arranged by a preset, in the order they have now: the block diagram (when shown) alone at the
 *  top, then the others n by n with equal widths; the panels not shown after them, one a row. The heights are kept. */
export function presetLayout(l: Layout, preset: Preset, shown: readonly PanelId[]): Layout {
  const n = copy(l),
    order = l.rows.flat(),
    on = order.filter(id => shown.includes(id)),
    top = on.filter(id => id === 'block'),
    rest = on.filter(id => id !== 'block'),
    k = preset === '1' ? 1 : preset === '2' ? 2 : MAX_IN_ROW;
  n.rows = top.length ? [top] : [];
  for (let i = 0; i < rest.length; i += k) n.rows.push(rest.slice(i, i + k));
  for (const id of order) if (!shown.includes(id)) n.rows.push([id]);
  n.weights = {};
  return n;
}
/** Folds the settings panel into a narrow button, or unfolds it */
export function setFolded(l: Layout, on: boolean): Layout {
  if (l.folded === on) return l;
  const n = copy(l);
  n.folded = on;
  return n;
}
/** The width of the widened settings panel: half the window (at least 480 px), leaving `room` px for the views */
export const wideSide = (win: number, room: number) =>
  Math.round(Math.max(SIDE.min, Math.min(win - room, SIDE.max, Math.max(480, win / 2))));
/** Sets the width of the settings (0: back to the first width), within SIDE and leaving `room` px for the views */
export function setSide(l: Layout, w: number, room = Infinity): Layout {
  const n = copy(l);
  n.side = w === 0 ? 0 : Math.round(Math.max(SIDE.min, Math.min(w, SIDE.max, room)));
  return n;
}

// ---- panels under the settings panel (121-layout-under.ts of LambdaPhi)
/** Whether a panel may be placed under the settings panel: one of the panels shown (`shown`) stays in the views */
export const canLeaveViews = (l: Layout, id: PanelId, shown: readonly PanelId[]) =>
  l.under.includes(id) || shown.some(p => p !== id && !l.under.includes(p));
/** Places a panel under the settings panel before the index-th one shown there (at the end when index is past them),
 *  or (index null) back into the views; refused (the layout returned unchanged) when it would leave the views empty */
export function moveUnder(l: Layout, id: PanelId, index: number | null, shown: readonly PanelId[]): Layout {
  const under = l.under.filter(p => p !== id);
  if (index !== null) {
    if (!canLeaveViews(l, id, shown)) return l;
    const on = under.filter(p => shown.includes(p));
    under.splice(index >= on.length ? under.length : under.indexOf(on[index]), 0, id);
  } else if (under.length === l.under.length) return l;
  return { ...l, under };
}
/** Moves a panel under the settings panel one step up or down among those shown there (the arrow keys) */
export function stepUnder(l: Layout, id: PanelId, dir: 'up' | 'down', shown: readonly PanelId[]): Layout {
  const on = l.under.filter(p => p === id || shown.includes(p)),
    at = on.indexOf(id) + (dir === 'up' ? -1 : 1);
  return at < 0 || at >= on.length ? l : moveUnder(l, id, at, shown);
}
