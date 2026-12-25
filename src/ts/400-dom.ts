// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The page: elements, translation of the page, messages ================= */
import { T } from './020-i18n.ts';
import type { Result } from './090-analysis.ts';

/** An element of the page by its id */
export function $<E extends HTMLElement = HTMLElement>(id: string): E {
  const e = document.getElementById(id);
  if (!e) throw new Error(`no element #${id}`);
  return e as E;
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
  root.querySelectorAll('[data-i18n]').forEach(e => {
    if (!ORIGINAL.has(e)) ORIGINAL.set(e, e.textContent ?? '');
    e.textContent = T(ORIGINAL.get(e)!);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach(e => {
    e.title = T(e.dataset.i18nTitle!);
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
};
