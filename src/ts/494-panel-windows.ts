// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Panels and sections of the settings in separate windows (as in SigmaOmega) =================
   ⧉ in the title of a panel, or at the top right of a section of the settings panel (Plant, Controller, …), moves it
   into a new window of the browser: the same part of the same page, kept up to date (its ids found and its texts
   translated with those of the page: addDocument of 400-dom.ts). ↩ in the window, or closing it, brings it back to its place;
   so does hiding a panel (the menu Plots to show, or the settings no longer using it). The views keep one panel. A
   section leaves a note in the settings panel, shown when the section is chosen there (System setup), with buttons to
   show its window or bring it back. The user manual goes into a window too (⧉ in the bar of its dialog). The windows
   close with the page; the places of those open when it is left are
   kept in the browser, and View settings › Reopen the separate windows opens them again. As LambdaPhi. */
import { T } from './020-i18n.ts';
import { PANEL_IDS, type PanelId } from './057-panels.ts';
import { $, addDocument, toast, translatePage as applyI18n } from './400-dom.ts';
import { emit } from './401-hooks.ts';
import { inWindow, openWindows, setWindow, windowOf } from './406-windows.ts';
import { CARD_NAMES } from './059-kinds.ts';
import { showCard } from './424-settings-cards.ts';
import { manualBody } from './480-manual.ts';
import { mayLeave, relayout } from './490-panel-layout.ts';

const KEY = 'gammadelta-windows-v1';
/** The place of a window on the screen, kept to open it again; id: a panel, or card-<key> for a section */
interface Place {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}
// the views drawn again (the hook viewsChanged)
const draw = () => emit('viewsChanged');
// the page is being left: its windows close, their places kept
let leaving = false;

// the sections of the settings by their parts in windows (card-plant, …), found once: out of the page, $ cannot
const cards = new Map<string, HTMLElement>();
// the user manual: its body (480-manual.ts), found once
const MANUAL = 'manual';
let manual: HTMLElement | null = null;
// the parts that can be in a window: the panels, the sections of the settings and the manual
const isPart = (id: unknown): id is string =>
  typeof id === 'string' && (PANEL_IDS.includes(id as PanelId) || cards.has(id) || id === MANUAL);
const isCard = (id: string) => cards.has(id);
const elOf = (id: string) => cards.get(id) ?? (id === MANUAL ? manual! : $(`panel-${id}`));
// a part that may go into a window: a panel shown, and not the last one in the views; any section; the manual
const mayOpen = (id: string) => isCard(id) || id === MANUAL || (isShown(elOf(id)) && mayLeave(id as PanelId));

// the places kept: known parts, finite numbers, each part once
function places(): Place[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(v)) return [];
    return (v as Partial<Place>[]).filter(
      (p, i, a) =>
        isPart(p?.id) &&
        [p.x, p.y, p.w, p.h].every(n => typeof n === 'number' && Number.isFinite(n)) &&
        a.findIndex(o => o?.id === p.id) === i,
    ) as Place[];
  } catch {
    return [];
  }
}
function keep(list: Place[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // the browser keeps nothing: the windows are not opened again
  }
}
const remember = (id: string, w: Window) =>
  keep([...places().filter(p => p.id !== id), { id, x: w.screenX, y: w.screenY, w: w.innerWidth, h: w.innerHeight }]);
const forget = (id: string) => keep(places().filter(p => p.id !== id));
// a panel on the page: chosen to be shown, and used by the settings
const isShown = (el: HTMLElement) => !el.hidden && !el.classList.contains('off');

// a new window with the styles of the page, at the size of the part (or at a kept place); null when the browser
// does not open it
function newWindow(el: HTMLElement, at?: Place): Window | null {
  const r = el.getBoundingClientRect(),
    where = at
      ? `left=${at.x},top=${at.y},width=${at.w},height=${at.h}`
      : `width=${Math.round(Math.max(r.width, 360) + 48)},height=${Math.round(Math.max(r.height, 240) + 48)}`,
    // a new window each time (a named one may still be closing)
    w = window.open('', '_blank', `popup,${where}`);
  if (!w) return null;
  const d = w.document;
  d.title = `${el === manual ? T('User manual') : (el.querySelector('h2, h3')?.textContent?.trim() ?? '')} — GammaDelta`;
  d.documentElement.lang = document.documentElement.lang;
  document.querySelectorAll('style, link[rel="stylesheet"]').forEach(s => d.head.append(s.cloneNode(true)));
  d.body.className = `${document.body.className} popwin`;
  return w;
}

// T: This section is shown in a separate window.
// T: Show the window
const NOTE = { text: 'This section is shown in a separate window.', show: 'Show the window' };
// the note a section leaves in the settings panel: its title, and buttons to show its window or bring it back
function cardNote(id: string): HTMLElement {
  const el = elOf(id),
    note = document.createElement('div'),
    h = document.createElement('h2'),
    p = document.createElement('p');
  note.className = 'scard pop-note';
  note.dataset.card = el.dataset.card;
  note.hidden = el.hidden;
  h.textContent = el.querySelector('h2')?.textContent ?? '';
  p.className = 'note';
  p.dataset.i18n = '';
  p.textContent = NOTE.text;
  note.append(h, p);
  for (const [text, act] of [
    [NOTE.show, () => windowOf(id)?.focus()],
    [WIN.back, () => returnPart(id)],
  ] as const) {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: text });
    b.dataset.i18n = '';
    b.addEventListener('click', act);
    note.append(b);
  }
  applyI18n(note);
  return note;
}
// a part moved into the body of its window: a section inside a settings card, for the styles of the settings; the
// manual under a bar with its title and ↩ (its dialog closed)
function moveIn(id: string, d: Document) {
  const el = elOf(id);
  el.classList.add('popped');
  if (id === MANUAL) return moveManual(d);
  if (!isCard(id)) return void d.body.append(el);
  el.before(cardNote(id));
  const box = d.createElement('section');
  box.className = 'card settings';
  box.append(el);
  el.hidden = false;
  d.body.append(box);
}
function moveManual(d: Document) {
  manualBody.take();
  const bar = d.createElement('div'),
    title = d.createElement('span'),
    back = d.createElement('button');
  bar.className = 'manual-bar';
  title.dataset.i18n = '';
  title.textContent = 'User manual';
  back.type = 'button';
  back.className = 'manual-back';
  back.textContent = '↩';
  back.dataset.i18nTitle = WIN.back;
  back.addEventListener('click', () => returnPart(MANUAL));
  bar.append(title, back);
  d.body.classList.add('popwin-manual');
  d.body.append(bar, manual!);
}
// a part back in the page: a panel put in its place by the layout, a section in place of its note, the manual into
// its dialog (closed)
function moveBack(id: string, el: HTMLElement) {
  el.classList.remove('popped');
  document.adoptNode(el);
  if (id === MANUAL) manualBody.put(el);
  else if (isCard(id)) {
    document.querySelector(`#settings .pop-note[data-card="${el.dataset.card}"]`)?.replaceWith(el);
    showCard();
  } else $('panels').append(el);
}

// a panel in its window as tall as the window: the height of its drawings (--ph, as the bottom edge sets it in the
// page) chosen so that the panel fills the window; measured at two heights, since a panel may have several drawings
// of that height (or a square one), and its other contents keep their heights; true when the height changed
function fitHeight(el: HTMLElement, w: Window): boolean {
  if (!el.classList.contains('panel')) return false;
  const was = el.style.getPropertyValue('--ph'),
    avail = w.innerHeight - 24,
    at = (h: number) => {
      el.style.setProperty('--ph', `${h}px`);
      return el.offsetHeight;
    };
  el.classList.add('sized');
  const h0 = 200,
    H0 = at(h0),
    k = (at(h0 + 100) - H0) / 100;
  at(k > 0.01 ? Math.max(80, Math.round(h0 + (avail - H0) / k)) : h0);
  return el.style.getPropertyValue('--ph') !== was;
}
/** Opens a part in a new window (at a kept place), or brings its window to the front; false when the browser did not
 *  open it */
function openPart(id: string, at?: Place): boolean {
  const open = windowOf(id);
  if (open && !open.closed) {
    open.focus();
    return true;
  }
  if (!mayOpen(id)) return true;
  const w = newWindow(elOf(id), at);
  if (!w) return false;
  setWindow(id, w);
  moveIn(id, w.document);
  addDocument(w.document);
  applyI18n(w.document);
  fitHeight(elOf(id), w);
  // the timers of the window itself: the page behind it may be hidden, and the browser then delays its timers
  let timer = 0;
  w.addEventListener('resize', () => {
    w.clearTimeout(timer);
    timer = w.setTimeout(() => {
      fitHeight(elOf(id), w);
      draw();
      remember(id, w);
    }, 100);
  });
  // its contents changed (a plot more or less): fitted again
  new (w as Window & typeof globalThis).ResizeObserver(() => {
    w.clearTimeout(timer);
    timer = w.setTimeout(() => {
      if (inWindow(id) && fitHeight(elOf(id), w)) draw();
    }, 100);
  }).observe(elOf(id));
  w.addEventListener('pagehide', () => returnPart(id));
  remember(id, w);
  markReopen();
  relayout();
  return true;
}
// opens a part from its button: a message when the browser blocks the window
function openFromButton(id: string) {
  if (!openPart(id)) toast(T('The browser did not open a new window (pop-up windows are blocked here).'));
}
/** Brings a part back from its window to its place in the page, and closes the window (its place kept to open it
 *  again when the page itself is being left) */
function returnPart(id: string) {
  const w = windowOf(id);
  if (!w) return;
  // (found before its window leaves the page)
  const el = elOf(id);
  setWindow(id, null);
  if (!leaving) forget(id);
  addDocument(w.document, false);
  moveBack(id, el);
  if (!w.closed) w.close();
  markReopen();
  relayout();
}

// T: Open in a separate window
// T: Return to the page
const WIN = { out: 'Open in a separate window', back: 'Return to the page' };
// the buttons ⧉ (in the page: a new window) and ↩ (in the window: back to the page) of a part; a panel back when it
// is hidden in its window
function addButtons(id: string) {
  const el = elOf(id);
  for (const [cls, sign, title, act] of [
    ['pwin-out', '⧉', WIN.out, () => openFromButton(id)],
    ['pwin-in', '↩', WIN.back, () => returnPart(id)],
  ] as const) {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: `pside ${cls}` });
    b.textContent = sign;
    b.dataset.i18nTitle = title;
    b.addEventListener('click', act);
    el.append(b);
  }
  if (isCard(id)) return;
  new MutationObserver(() => {
    if (inWindow(id) && !isShown(el)) returnPart(id);
  }).observe(el, { attributes: true, attributeFilter: ['hidden', 'class'] });
}

// the windows open when the page was left, not open now
const pending = () => places().filter(p => !inWindow(p.id));
// the item of the menu shown while there are some
const markReopen = () => ($('reopenWindows').hidden = !pending().length);
// opens them again (a browser may open only one window per click: the rest wait for the next)
function reopen() {
  for (const p of pending().filter(q => mayOpen(q.id)))
    if (!openPart(p.id, p)) {
      toast(T('The browser did not open a new window (pop-up windows are blocked here).'));
      break;
    }
  markReopen();
}

/** Sets up the separate windows (once, at start-up, after the menus of the panels): the buttons of the panels and of
 *  the sections of the settings, the item of the menu View settings, and the windows closed with the page */
export function initPanelWindows() {
  for (const key of Object.keys(CARD_NAMES)) {
    const c = document.querySelector<HTMLElement>(`#settings .scard[data-card="${key}"]`);
    if (c) cards.set(`card-${key}`, c);
  }
  for (const id of [...PANEL_IDS, ...cards.keys()]) addButtons(id);
  manual = manualBody.take();
  $('manualOut').addEventListener('click', () => openFromButton(MANUAL));
  applyI18n();
  $('reopenWindows').addEventListener('click', reopen);
  markReopen();
  // the buttons ⧉ disabled for the last panel in the views
  relayout(false);
  addEventListener('pagehide', () => {
    leaving = true;
    for (const [id, w] of openWindows()) {
      if (!w.closed) remember(id, w);
      w.close();
    }
  });
}
