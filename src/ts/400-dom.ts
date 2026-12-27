// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The page: elements, translation of the page, messages ================= */
import { T } from './020-i18n.ts';
import type { Result } from './090-analysis.ts';

/** An element of the page by its id, in the page or in one of its separate windows (throws if there is none) */
export function $<E extends HTMLElement = HTMLElement>(id: string): E {
  let e = document.getElementById(id);
  for (const d of otherDocs) e ??= d.getElementById(id);
  if (!e) throw new Error(`no element #${id}`);
  return e as E;
}
// the documents of the separate windows that hold parts of the page (494-panel-windows.ts), and what each document
// needs (the observer of the formulas to typeset, for one): set up in the page and in each of them
const otherDocs = new Set<Document>(),
  setups: ((d: Document) => void)[] = [];
/** A document of a separate window joins the page (its ids found by $, its texts translated, its setups made), or
 *  leaves it */
export function addDocument(d: Document, on = true) {
  if (!on) return void otherDocs.delete(d);
  otherDocs.add(d);
  for (const f of setups) f(d);
}
/** The page and the documents of its separate windows */
export const allDocuments = (): Document[] => [document, ...otherDocs];
/** What every document of the page needs: made now in the page, and in each separate window when it opens */
export function eachDocument(f: (d: Document) => void) {
  setups.push(f);
  f(document);
}
/** A new element with a class and text */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}
// the English text of each element translated by data-i18n, kept at its first translation
const ORIGINAL = new WeakMap<Element, string>();
/** Translates the elements marked data-i18n (their text) and data-i18n-title (their title) */
export function translatePage(root: ParentNode = document) {
  // (the page: its separate windows too)
  if (root === document) for (const d of otherDocs) translatePage(d);
  root.querySelectorAll('[data-i18n]').forEach(e => {
    if (!ORIGINAL.has(e)) ORIGINAL.set(e, e.textContent ?? '');
    e.textContent = T(ORIGINAL.get(e)!);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach(e => {
    e.title = T(e.dataset.i18nTitle!);
    // the elements with no text of their own (the handles and buttons of the panels): their label too
    if (!e.textContent?.trim() || e.textContent.trim().length <= 2) e.setAttribute('aria-label', e.title);
  });
}
let toastTimer = 0;
/** A short message in the menu bar */
export function toast(text: string) {
  const t = $('toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.classList.remove('show'), 2500);
}
/** Functions of the later files called by earlier ones (set by those files at load) */
export const hooks = {
  update: (): void => {},
  /** the last results (440-update.ts) */
  result: (): Result | null => null,
  /** keeps the settings in the browser without computing again (440-update.ts) */
  save: (): void => {},
};

/** A number input read as it is typed (0.4 s after the last key) as well as when it changes (Enter, leaving it, its
 *  arrows): a valid number is given to set, then the results updated; an invalid one is marked when the input changes.
 *  The timers are those of the window the input is in (a section of the settings may be in a separate window, the page
 *  behind it hidden and its timers delayed). */
export function liveNumber(inp: HTMLInputElement, valid: (v: number) => boolean, set: (v: number) => void) {
  let timer = 0;
  const win = () => inp.ownerDocument.defaultView ?? window,
    apply = (mark: boolean) => {
      const v = Number(inp.value),
        ok = inp.value.trim() !== '' && Number.isFinite(v) && valid(v);
      if (mark || ok) inp.classList.toggle('bad', !ok);
      // (a value already read as it was typed is not read again when the input changes)
      if (!ok || inp.dataset.read === inp.value) return;
      inp.dataset.read = inp.value;
      set(v);
      hooks.update();
    };
  inp.addEventListener('input', () => {
    win().clearTimeout(timer);
    timer = win().setTimeout(() => apply(false), 400);
  });
  inp.addEventListener('change', () => {
    win().clearTimeout(timer);
    apply(true);
  });
  // a value written by the page (the settings built again) is read again when it is typed back
  inp.addEventListener('focus', () => delete inp.dataset.read);
}
