// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The bar at the bottom of a smartphone: the settings or the views =================
   On a narrow screen (the style shows the bar #phoneBar) the page shows either the settings or the views, chosen by
   the two buttons of the bar (as in SigmaOmega). Choosing a section of the settings shows the settings
   (490-panel-layout.ts), choosing a panel to show shows the views (492-panel-menus.ts). Wider, the bar is hidden and
   both are shown, whatever was chosen. */
import { $ } from './400-dom.ts';
import { emit } from './401-hooks.ts';

type Side = 'set' | 'plot';
let shown: Side = 'plot',
  unfold = () => {};

/** Whether the page is on a smartphone (the bar shown) */
const onPhone = () => getComputedStyle($('phoneBar')).display !== 'none';

// the settings or the views shown, its button marked
function show(v: Side) {
  shown = v;
  document.body.classList.toggle('m-set', v === 'set');
  document.body.classList.toggle('m-plot', v === 'plot');
  for (const b of $('phoneBar').querySelectorAll<HTMLElement>('button[data-m]')) {
    b.classList.toggle('on', b.dataset.m === v);
    b.setAttribute('aria-pressed', String(b.dataset.m === v));
  }
  // the drawings of the views were hidden: drawn again at their sizes
  if (v === 'plot') requestAnimationFrame(() => emit('viewsChanged'));
  // a folded settings panel opened: on a smartphone it is the whole page
  else unfold();
}

/** On a smartphone, the settings shown (a section of them was chosen) */
export function settingsOnPhone() {
  if (onPhone() && shown !== 'set') show('set');
}
/** On a smartphone, the views shown (a panel was chosen) */
export function viewsOnPhone() {
  if (onPhone() && shown !== 'plot') {
    show('plot');
    scrollTo(0, 0);
  }
}

/** Connects the buttons of the bar (once, at start-up); open: what unfolds the settings panel */
export function initPhoneBar(open: () => void) {
  unfold = open;
  for (const b of $('phoneBar').querySelectorAll<HTMLElement>('button[data-m]'))
    b.addEventListener('click', () => {
      if (b.dataset.m === shown) return;
      show(b.dataset.m === 'set' ? 'set' : 'plot');
      scrollTo(0, 0);
    });
  show('plot');
}
