// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The change log (the version button of the header) ================= */
import { CHANGELOG } from './010-changelog.ts';
import { LANG } from './020-i18n.ts';
import { $, el } from './400-dom.ts';

export function initChangeLog() {
  const btn = $('ver');
  btn.textContent = 'v' + CHANGELOG[0].v;
  btn.addEventListener('click', () => {
    $('logBody').replaceChildren(
      ...CHANGELOG.flatMap(e => {
        const ul = el('ul');
        for (const item of LANG === 'ja' ? e.ja : e.en) ul.append(el('li', '', item));
        return [el('h3', '', `v${e.v} (${e.d})`), ul];
      }),
    );
    $<HTMLDialogElement>('logDialog').showModal();
  });
}
