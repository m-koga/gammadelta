// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= A menu of the toolbar: a list opened under its button =================
   As dropdown() of SigmaOmega, shared by the menus File (450-files.ts), System setup (424-settings-cards.ts) and Plots
   to show (490-panel-layout.ts): the button opens and closes the list; a choice of an item (but in a list that stays
   open while several items are chosen, keepOpen), a click elsewhere or Escape closes it, with the focus back on the
   button; the arrow keys (and Home, End) move between its items. An open list stays inside the window (keepOnScreen,
   as in SigmaOmega): no lower than its bottom (above the bar at the bottom of a phone), the rest scrolling, and moved
   left when it would pass its right edge. The menu bar shows the icons of the menus whenever they fit on its line
   (fitMenubar): else the names without icons, else the short names. */
import { $ } from './400-dom.ts';

/** Makes the element `menu` (its button `btnId` and list `listId`) a menu whose items are items(); focus() is the item
 *  focused when it opens (the first by default); with keepOpen a choice leaves it open. Returns the function that
 *  opens or closes it */
export function dropdown(
  menuId: string,
  btnId: string,
  listId: string,
  items: () => HTMLElement[],
  focus: () => HTMLElement | undefined = () => undefined,
  keepOpen = false,
): (open: boolean) => void {
  const menu = $(menuId),
    btn = $(btnId),
    list = $(listId);
  const setOpen = (open: boolean) => {
    list.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    keepOnScreen(list, open);
    if (open) (focus() ?? items()[0])?.focus();
  };
  btn.addEventListener('click', () => setOpen(list.hidden === true));
  // an item chosen: the menu closes (the item does what it does), the focus back on the button
  list.addEventListener('click', e => {
    if (keepOpen || !items().some(it => it.contains(e.target as Node))) return;
    setOpen(false);
    btn.focus();
  });
  list.addEventListener('keydown', e => {
    const all = items(),
      at = all.indexOf(document.activeElement as HTMLElement),
      to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      all[(to + all.length) % all.length].focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      btn.focus();
    }
  });
  document.addEventListener('click', e => {
    if (!list.hidden && !menu.contains(e.target as Node)) setOpen(false);
  });
  // the window resized (or turned) while the list is open
  window.addEventListener('resize', () => keepOnScreen(list, !list.hidden));
  return setOpen;
}

// the ways the menu bar may be shown, the first that fits on its line chosen: icons and names, names, short names
const FITS = ['', 'mb-noicons', 'mb-noicons mb-shortnames'];
/** Shows the menu bar with the icons of its menus when they fit on its line, else without them, else with the short
 *  names (at start-up, when the window is resized and when the language changes) */
export function fitMenubar() {
  const bar = document.querySelector<HTMLElement>('.toolbar');
  if (!bar) return;
  for (const fit of FITS) {
    bar.classList.remove('mb-noicons', 'mb-shortnames');
    if (fit) bar.classList.add(...fit.split(' '));
    // its items on one line: the right end of the last (Help) within the bar, and none below the first
    const items = [...bar.children] as HTMLElement[],
      top = items[0]?.offsetTop ?? 0;
    if (bar.scrollWidth <= bar.clientWidth && items.every(el => el.offsetTop === top)) return;
  }
}
addEventListener('resize', fitMenubar);

/** Keeps an open list inside the window: its height to the bottom of the window (above the bar at the bottom of a
 *  phone; at least 160 px), the rest scrolling, and moved left by what passes the right edge */
function keepOnScreen(list: HTMLElement, open: boolean) {
  list.style.left = '';
  list.style.maxHeight = '';
  if (!open) return;
  const bar = document.querySelector<HTMLElement>('.phone-bar'),
    barH = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().height : 0,
    room = (window.visualViewport?.height ?? window.innerHeight) - barH - 8 - list.getBoundingClientRect().top;
  list.style.maxHeight = `${Math.max(160, room)}px`;
  const over = list.getBoundingClientRect().right - (document.documentElement.clientWidth - 8);
  if (over > 0) list.style.left = `${list.offsetLeft - over}px`;
}
