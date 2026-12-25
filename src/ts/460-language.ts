// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The language of the page ================= */
import { LANGUAGES } from './015-languages.ts';
import { LANG, LANG_KEY, setLangCode, isLang, type Lang } from './020-i18n.ts';
import { $, el, translatePage } from './400-dom.ts';
import { emit } from './401-hooks.ts';
import { fitMenubar } from './405-menu.ts';
import { buildSettings } from './420-settings.ts';
import { redraw } from './440-update.ts';

/** Shows the page in a language */
export function setLang(l: Lang, save = true) {
  setLangCode(l);
  document.documentElement.lang = LANGUAGES[l].tag;
  $<HTMLSelectElement>('langSel').value = l;
  if (save)
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch (e) {}
  translatePage();
  buildSettings();
  emit('languageChanged');
  redraw();
  fitMenubar();
}

export function initLanguage() {
  const sel = $<HTMLSelectElement>('langSel');
  sel.replaceChildren(
    ...Object.entries(LANGUAGES).map(([k, v]) => {
      const o = el('option', '', v.name);
      o.value = k;
      return o;
    }),
  );
  sel.value = LANG;
  sel.addEventListener('change', () => {
    if (isLang(sel.value)) setLang(sel.value);
  });
}
