// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Start-up =================
   The settings come from the link (#lang=…&s=…), else from the storage, else the defaults. */
import { LANG } from './020-i18n.ts';
import { readState, setState } from './060-state.ts';
import { readHash } from './080-scenario.ts';
import { buildSettings } from './420-settings.ts';
import { initSettings } from './422-settings-events.ts';
import { redraw, STATE_KEY, update } from './440-update.ts';
import { initFiles } from './450-files.ts';
import { initLanguage, setLang } from './460-language.ts';
import { fitMenubar } from './405-menu.ts';
import { initManual } from './480-manual.ts';
import { initChangeLog } from './482-change-log.ts';
import { initLayout } from './490-panel-layout.ts';
import { initPanelMenus } from './492-panel-menus.ts';
import { initPanelWindows } from './494-panel-windows.ts';

// the page has been set up (a scenario opened later draws itself)
let initialized = false;
/** Opens the scenario of a link (the part after '#'); also used by the textbook's tools */
export function loadScenarioFromURL(hash = location.hash) {
  const { state, lang } = readHash(hash);
  if (state) setState(state);
  if (lang) setLang(lang, false);
  if (state && initialized) {
    buildSettings();
    update();
  }
  return !!state;
}

if (typeof document !== 'undefined' && document.getElementById('settings')) {
  initLanguage();
  initSettings();
  initFiles();
  initManual();
  initChangeLog();
  initLayout();
  initPanelMenus();
  initPanelWindows();
  if (!loadScenarioFromURL())
    try {
      const sv = localStorage.getItem(STATE_KEY);
      if (sv) setState(readState(JSON.parse(sv)));
    } catch (e) {}
  setLang(LANG, false);
  update();
  fitMenubar();
  initialized = true;
  let t = 0;
  window.addEventListener('resize', () => {
    clearTimeout(t);
    t = window.setTimeout(redraw, 100);
  });
  window.addEventListener('hashchange', () => {
    loadScenarioFromURL();
  });
}
