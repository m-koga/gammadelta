// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The tabs of the card Controller =================
   Each transfer function of the card (K(s), W₁(s) or C(s), the H∞ design, W_S(s), W_T(s), W_u, F(s)) is a box
   .ctrl-box with data-tab (its key) and data-label (the text of its tab). The tabs are the boxes the kind of
   controller uses (those not hidden), in their order on the page; only the box of the chosen tab is shown. A new kind
   of controller shows its first tab (the controller itself); otherwise the tab chosen stays while it is in use. */
import { $, el } from './400-dom.ts';

// the key of the tab chosen, and the kind of controller it was chosen for
let chosen = '',
  chosenFor = '';
const WEIGHTS = ['ws', 'wt', 'wu'];

/** The tabs of the boxes in use for the kind of controller `kind`, and the box of the chosen tab shown (after the
 *  boxes are hidden or shown for the kind); `key` chooses a tab */
export function buildCtrlTabs(kind = chosenFor, key = kind === chosenFor ? chosen : '') {
  const boxes = [...$('ctrlCard').querySelectorAll<HTMLElement>('.ctrl-box')].filter(b => !b.hidden);
  chosen = boxes.some(b => b.dataset.tab === key) ? key : (boxes[0]?.dataset.tab ?? '');
  chosenFor = kind;
  const bar = $('ctrlTabs');
  bar.replaceChildren(
    ...boxes.map(b => {
      const on = b.dataset.tab === chosen,
        t = el('button', 'ctrl-tab', b.dataset.label ?? '');
      t.type = 'button';
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      t.dataset.tab = b.dataset.tab;
      t.title = b.querySelector('h4')?.textContent ?? '';
      t.addEventListener('click', () => {
        buildCtrlTabs(kind, b.dataset.tab);
        focusChosen();
      });
      return t;
    }),
  );
  for (const b of boxes) b.classList.toggle('tab-off', b.dataset.tab !== chosen);
  // the note on the weights goes with the tabs of the weights
  $('pidWeightNote').classList.toggle('tab-off', !WEIGHTS.includes(chosen));
}

/** The arrow keys, Home and End move between the tabs (once, at the start) */
export function initCtrlTabs() {
  $('ctrlTabs').addEventListener('keydown', e => {
    const tabs = [...$('ctrlTabs').querySelectorAll<HTMLButtonElement>('.ctrl-tab')],
      i = tabs.findIndex(t => t.dataset.tab === chosen),
      j =
        e.key === 'ArrowRight'
          ? (i + 1) % tabs.length
          : e.key === 'ArrowLeft'
            ? (i - 1 + tabs.length) % tabs.length
            : e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? tabs.length - 1
                : -1;
    if (j < 0 || !tabs.length) return;
    e.preventDefault();
    buildCtrlTabs(chosenFor, tabs[j].dataset.tab);
    focusChosen();
  });
}
// the tab chosen takes the focus (the tabs are made again when one is chosen)
const focusChosen = () => $('ctrlTabs').querySelector<HTMLButtonElement>('.ctrl-tab[aria-selected="true"]')?.focus();
