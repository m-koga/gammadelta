// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Where a dragged panel goes =================
   While the handle ⠿ of a panel is dragged (490-panel-layout.ts), the place it would go: in the views, into a row
   before a panel or into a new row between two (dropAt), or under the settings panel, before a panel there (dropUnder);
   and the mark of that place on the page, a line (showMark, showUnderMark). Each reads the layout it is given and the
   page, and changes neither: 490 makes the new layout (058-layout.ts) at the end of the drag. With them, the panels of
   the page as elements. */
import { PANEL_IDS, type PanelId } from './057-panels.ts';
import { canLeaveViews, type Layout } from './058-layout.ts';
import { $ } from './400-dom.ts';
import { inWindow } from './406-windows.ts';

/** The section of a panel */
export const panelEl = (id: PanelId) => $(`panel-${id}`);
/** The panel of an element of the page (its id panel-<id>) */
export const idOf = (el: Element) => el.id.slice(6) as PanelId;
/** The views: the rows of the panels */
export const viewsEl = () => $('panels');
/** A panel on the page: shown in the menu Plots to show, and used by the settings */
export const isShown = (el: HTMLElement) => !el.hidden && !el.classList.contains('off');
/** The panels on the page (in the views or under the settings; not those in separate windows) */
export const visible = () => PANEL_IDS.filter(id => isShown(panelEl(id)) && !inWindow(id));

/** Where a panel dragged to (x, y) goes in the layout: into a row before a panel (or at its end), or into a new row
 *  between two */
export function dropAt(layout: Layout, x: number, y: number): { row: number; at?: number; newRow?: boolean } {
  const rows = [...viewsEl().children] as HTMLElement[];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i].getBoundingClientRect();
    if (r.height === 0) continue;
    if (y < r.top) return { row: i, newRow: true };
    if (y > r.bottom) continue;
    const edge = Math.min(24, r.height / 4);
    if (y < r.top + edge) return { row: i, newRow: true };
    if (y > r.bottom - edge) return { row: i + 1, newRow: true };
    const shown = ([...rows[i].children] as HTMLElement[]).filter(isShown),
      before = shown.find(c => x < c.getBoundingClientRect().left + c.getBoundingClientRect().width / 2);
    return { row: i, at: before ? layout.rows[i].indexOf(idOf(before)) : layout.rows[i].length };
  }
  return { row: rows.length, newRow: true };
}
// the mark of the place a panel would go (one for the views and for the settings)
let mark: HTMLElement | null = null;
/** The mark of the place a panel would go in the views: a line between rows, or before a panel in a row */
export function showMark(layout: Layout, to: ReturnType<typeof dropAt>) {
  mark ??= Object.assign(document.createElement('div'), { className: 'dropmark' });
  if (!mark.isConnected) document.body.append(mark);
  const rows = [...viewsEl().children] as HTMLElement[],
    v = viewsEl().getBoundingClientRect();
  let box: { left: number; top: number; width: number; height: number };
  if (to.newRow) {
    const shown = rows.filter(r => r.getBoundingClientRect().height > 0),
      next = rows[to.row],
      y =
        next && next.getBoundingClientRect().height > 0
          ? next.getBoundingClientRect().top - 7
          : (shown.at(-1)?.getBoundingClientRect().bottom ?? v.top) + 7;
    box = { left: v.left, top: y - 2, width: v.width, height: 4 };
  } else {
    const row = rows[to.row].getBoundingClientRect(),
      id = layout.rows[to.row][to.at!],
      at = id && isShown(panelEl(id)) ? panelEl(id).getBoundingClientRect().left - 7 : row.right + 7;
    box = { left: at - 2, top: row.top, width: 4, height: row.height };
  }
  Object.assign(mark.style, {
    left: `${box.left + scrollX}px`,
    top: `${box.top + scrollY}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
  });
}
/** The mark taken away (at the end of a drag) */
export const hideMark = () => mark?.remove();
/** Where under the settings a panel dragged to (x, y) goes: before the index-th panel shown there (others than it);
 *  null outside the settings, when they are folded, or when the panel is the last one in the views */
export function dropUnder(layout: Layout, id: PanelId, x: number, y: number): number | null {
  const r = $('settings').getBoundingClientRect();
  if (layout.folded || x < r.left || x > r.right || !canLeaveViews(layout, id, visible())) return null;
  return underShown(id).filter(c => {
    const cr = c.getBoundingClientRect();
    return cr.top + cr.height / 2 < y;
  }).length;
}
// the panels shown under the settings, but the one moved
const underShown = (id: PanelId) =>
  ([...$('underSettings').children] as HTMLElement[]).filter(c => isShown(c) && idOf(c) !== id);
/** The mark of the place under the settings: a line above the index-th panel there, or below the last (or the
 *  settings) */
export function showUnderMark(id: PanelId, index: number) {
  mark ??= Object.assign(document.createElement('div'), { className: 'dropmark' });
  if (!mark.isConnected) document.body.append(mark);
  const on = underShown(id),
    s = $('settings').getBoundingClientRect(),
    y =
      index < on.length
        ? on[index].getBoundingClientRect().top - 7
        : (on.at(-1) ?? $('settings')).getBoundingClientRect().bottom + 7;
  Object.assign(mark.style, {
    left: `${s.left + scrollX}px`,
    top: `${y - 2 + scrollY}px`,
    width: `${s.width}px`,
    height: '4px',
  });
}
