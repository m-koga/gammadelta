// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The user manual =================
   The button "Manual" opens the user manual (docs/manual/manual.<lang>.md, as HTML put here by the build) in a
   dialog (⧉ in its bar moves it into a separate window, 494-panel-windows.ts), in the language of the page (English when the manual has not the language). Its links to sections move
   inside the dialog (the address of the page holds the settings, so it is not changed). */
import { LANG } from './020-i18n.ts';
import { $ } from './400-dom.ts';
import { inWindow, windowOf } from './406-windows.ts';

/** The manual as HTML, by language (the build puts it here) */
export const MANUAL = '@@MANUAL@@' as unknown as Record<string, string>;

/** Opens the manual (at the section of an id, if given): in its dialog, or in its separate window when it is in one
 *  (494-panel-windows.ts) */
export function openManual(id = '') {
  const dlg = $('manualDlg') as HTMLDialogElement,
    body = $('manualBody');
  body.innerHTML = MANUAL[LANG] ?? MANUAL.en ?? '';
  if (inWindow('manual')) windowOf('manual')?.focus();
  else if (!dlg.open) dlg.showModal();
  const target = id ? body.querySelector(`[id="${CSS.escape(id)}"]`) : null;
  if (target) target.scrollIntoView();
  else body.scrollTop = 0;
}

/** The body of the manual for a separate window (494-panel-windows.ts): taken out of its dialog (closed), and put
 *  back into it */
export const manualBody = {
  take: () => {
    ($('manualDlg') as HTMLDialogElement).close();
    return $('manualBody');
  },
  put: (el: HTMLElement) => ($('manualDlg') as HTMLDialogElement).append(el),
};

export function initManual() {
  $('openManual').addEventListener('click', () => openManual());
  $('closeManual').addEventListener('click', () => ($('manualDlg') as HTMLDialogElement).close());
  $('manualBody').addEventListener('click', e => {
    const a = (e.target as HTMLElement).closest('a');
    const href = a?.getAttribute('href') ?? '';
    if (!href.startsWith('#')) return;
    e.preventDefault();
    $('manualBody')
      .querySelector(`[id="${CSS.escape(decodeURIComponent(href.slice(1)))}"]`)
      ?.scrollIntoView();
  });
}
