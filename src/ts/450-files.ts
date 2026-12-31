// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The menu File: links and files (the settings in the address of the page or in a JSON file) =================
   As LambdaPhi: Open file, Save to file, Copy link, Reset to defaults, and the exports (448-export.ts). */
import { LANG, T } from './020-i18n.ts';
import { defaultState, S, setState } from './060-state.ts';
import { readState } from './061-read-state.ts';
import { linkHash } from './080-scenario.ts';
import { $, toast } from './400-dom.ts';
import { dropdown } from './405-menu.ts';
import { buildSettings } from './420-settings.ts';
import { update } from './440-update.ts';
import { initExport, saveFile, viewerSaver } from './448-export.ts';

/** Sets the settings to a state (a file opened, a reset): the inputs and the page made again from it */
function useState(st: ReturnType<typeof defaultState>) {
  setState(st);
  buildSettings();
  update();
}

/** Connects the items of the menu File (once, at start-up) */
export function initFiles() {
  dropdown('fileMenu', 'fileMenuBtn', 'fileMenuList', () => [
    ...$('fileMenuList').querySelectorAll<HTMLElement>('[role="menuitem"]'),
  ]);
  // ask the viewer for its capability at once, so that a click does not wait for it
  viewerSaver();
  initExport();
  $('copyLink').addEventListener('click', async () => {
    const url = location.href.split('#')[0] + '#' + linkHash(S, LANG);
    try {
      await navigator.clipboard.writeText(url);
      toast(T('The link was copied.'));
    } catch (e) {
      toast(T('The link could not be copied.'));
    }
  });
  $('saveFile').addEventListener('click', () =>
    saveFile('gammadelta.json', JSON.stringify({ format: 1, app: 'GammaDelta', ...S }, null, 2)),
  );
  const input = $<HTMLInputElement>('fileInput');
  $('openFile').addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    try {
      const o = JSON.parse(await f.text());
      if (!o || typeof o !== 'object') throw new Error('not an object');
      useState(readState(o));
      toast(T('The file was opened.'));
    } catch (e) {
      toast(T('This file cannot be opened.'));
    }
  });
  $('reset').addEventListener('click', () => {
    useState(defaultState());
    toast(T('The settings were reset.'));
  });
}
