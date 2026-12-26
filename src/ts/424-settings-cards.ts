// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The menu "System setup": the sections of the settings, one shown at a time =================
   As LambdaPhi: the menu lists the sections of the settings (the cards of the settings panel); only the one chosen
   (S.card, kept in links and files) is shown. */
import { CARD_KEYS, type CardKey } from './059-kinds.ts';
import { S } from './060-state.ts';
import { $, hooks, translatePage } from './400-dom.ts';
import { dropdown } from './405-menu.ts';

// T: Plant
// T: Controller
// T: Reference
// T: Disturbance
// T: Measurement noise
// T: Actuator saturation
// T: Uncertainty of the plant
// T: Design specifications
// T: Interval polynomial
// T: Variations of the plant (simulation)
export const CARD_NAMES: Record<CardKey, string> = {
  plant: 'Plant',
  controller: 'Controller',
  reference: 'Reference',
  disturbance: 'Disturbance',
  noise: 'Measurement noise',
  saturation: 'Actuator saturation',
  uncertainty: 'Uncertainty of the plant',
  spec: 'Design specifications',
  interval: 'Interval polynomial',
  simulation: 'Variations of the plant (simulation)',
};
// what to do when a section is chosen: the settings panel shown when it is folded (490-panel-layout.ts)
let reveal = () => {};
const cards = () => [...document.querySelectorAll<HTMLElement>('#settings .scard')],
  items = () => [...$('sysMenuList').querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')];

/** Shows the section of the settings chosen in S.card (and checks it in the menu) */
export function showCard() {
  for (const c of cards()) c.hidden = c.dataset.card !== S.card;
  for (const b of items()) b.setAttribute('aria-checked', String(b.dataset.card === S.card));
}
/** Shows the section `key` of the settings */
function openCard(key: CardKey) {
  if (S.card !== key) {
    S.card = key;
    showCard();
    hooks.save();
  }
  reveal();
}
/** Shows the section of the settings an element is in (as a part of the block diagram does) */
export function openCardOf(el: Element) {
  const c = el.closest<HTMLElement>('.scard');
  if (c?.dataset.card && (CARD_KEYS as readonly string[]).includes(c.dataset.card)) openCard(c.dataset.card as CardKey);
}

/** Builds the menu "System setup" from the sections (once, at start-up) and shows the section of S.card; show: what
 *  shows the settings panel when it is folded */
export function initCards(show: () => void) {
  reveal = show;
  const list = $('sysMenuList');
  for (const key of CARD_KEYS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitemradio');
    b.dataset.card = key;
    b.dataset.i18n = '';
    b.textContent = CARD_NAMES[key];
    b.addEventListener('click', () => openCard(key));
    list.append(b);
  }
  translatePage(list);
  dropdown('sysMenu', 'sysMenuBtn', 'sysMenuList', items, () => items().find(b => b.dataset.card === S.card));
  showCard();
}
