// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Internationalization: the dictionary and T() =================
   UI strings are written in English and translated through the dictionary I18N (keys are the English strings).
   T(english, {vars}) returns the string in the current language; a string missing from the dictionary stays in
   English. */
import { LANGUAGES } from './015-languages.ts';

/** Display language */
export type Lang = keyof typeof LANGUAGES;
/** The dictionary: English text → { language: text } */
type I18nDict = Record<string, Partial<Record<Lang, string>>>;
// prettier-ignore
export const I18N = '@@I18N@@' as unknown as I18nDict; // the build puts the dictionary (src/i18n.json) here
export const isLang = (x: unknown): x is Lang =>
  typeof x === 'string' && Object.prototype.hasOwnProperty.call(LANGUAGES, x);
/** The key under which the page keeps the chosen language */
export const LANG_KEY = 'gammadelta-lang';
// the saved choice, else the browser's language (English if not supported)
function detectLang(): Lang {
  try {
    const sv = globalThis.localStorage?.getItem(LANG_KEY);
    if (isLang(sv)) return sv;
  } catch (e) {}
  const nav = globalThis.navigator,
    list = nav ? (nav.languages?.length ? nav.languages : [nav.language || 'en']) : ['en'];
  for (const x of list) {
    const p = String(x).toLowerCase().split('-')[0];
    if (isLang(p)) return p;
  }
  return 'en';
}
export let LANG: Lang = detectLang();
/** Changes the display language (the page follows in 460-language.ts) */
export function setLangCode(l: Lang) {
  LANG = l;
}
/** The text in the current language, with {name} filled from vars */
export function T(k: string, vars?: Record<string, string | number>): string {
  let s = k;
  if (LANG !== 'en') {
    const t = typeof I18N === 'object' ? I18N[k]?.[LANG] : undefined;
    if (t) s = t;
  }
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, n) => (n in vars ? String(vars[n]) : m));
  return s;
}
