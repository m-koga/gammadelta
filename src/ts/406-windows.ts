// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The separate windows open now: which panel each holds =================
   A panel moved into a separate window of the browser (494-panel-windows.ts) is not in the layout of the page
   (490-panel-layout.ts) while its window is open. */
const windows = new Map<string, Window>();

/** Whether a panel is in a separate window */
export const inWindow = (id: string) => windows.has(id);
/** The window of a panel (undefined: in the page) */
export const windowOf = (id: string) => windows.get(id);
/** Records the window of a panel, or (null) that it is back in the page */
export function setWindow(id: string, w: Window | null) {
  if (w) windows.set(id, w);
  else windows.delete(id);
}
/** The windows open now, with their panels */
export const openWindows = () => [...windows];
