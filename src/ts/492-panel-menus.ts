// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The menus of the panels: Plots to show, Analysis and design, Exercises, View settings =================
   As LambdaPhi: Plots to show and Analysis and design choose the panels shown (S.panels: kept in links and files),
   each item checked when its panel is shown; Exercises chooses a kind of design task, which starts it (with the number
   of the panel Design task) and shows its panel at the top of the views. View settings holds Reset the layout and the
   presets (their actions: 490-panel-layout.ts). Each panel has a button × that hides it, and its name in PANELS as its
   heading. */
import { T } from './020-i18n.ts';
import {
  ANALYSIS_PANELS,
  menuName,
  panelName,
  PANEL_IDS,
  PLOT_GROUPS,
  plotGroup,
  PLOT_PANELS,
  type PanelId,
} from './057-panels.ts';
import { TASK_KINDS } from './059-kinds.ts';
import { S } from './060-state.ts';
import { TASKS } from './092-task.ts';
import { $, hooks, translatePage } from './400-dom.ts';
import { emit, on } from './401-hooks.ts';
import { dropdown } from './405-menu.ts';
import { viewsOnPhone } from './489-phone-bar.ts';
import { placeOnTop } from './490-panel-layout.ts';

/** Shows or hides a panel (S.panels keeps the order of the page) */
function setPanel(id: PanelId, on: boolean) {
  S.panels = PANEL_IDS.filter(p => (p === id ? on : S.panels.includes(p)));
  for (const p of PANEL_IDS) $(`panel-${p}`).classList.toggle('off', !S.panels.includes(p));
  hooks.save();
}
// the items of a list that can be chosen
const choices = (list: HTMLElement) => [
  ...list.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"], [role="menuitemradio"], [role="menuitem"]'),
];
// a menu of panels to show (Plots to show, Analysis and design): an item checked for each panel shown, under the
// heading of its group (Plots to show); the list stays open while several are chosen
function panelMenu(menu: 'plotMenu' | 'analysisMenu', ids: PanelId[]) {
  const list = $(`${menu}List`),
    check = () =>
      choices(list).forEach(b => b.setAttribute('aria-checked', String(S.panels.includes(b.dataset.panel as PanelId))));
  let group: string | undefined;
  for (const id of ids) {
    const g = plotGroup(id);
    if (g && g !== group) {
      const h = Object.assign(document.createElement('div'), { className: 'menu-head', textContent: PLOT_GROUPS[g] });
      h.dataset.i18n = '';
      list.append(h);
    }
    group = g;
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitemcheckbox');
    b.dataset.panel = id;
    b.dataset.i18n = '';
    b.textContent = menuName(id);
    // the full name (the heading of the panel) as its tooltip when the item is shortened
    if (menuName(id) !== panelName(id)) b.dataset.i18nTitle = panelName(id);
    b.addEventListener('click', () => {
      const on = !S.panels.includes(id);
      setPanel(id, on);
      check();
      emit('viewsChanged');
      if (on) viewsOnPhone();
    });
    list.append(b);
  }
  translatePage(list);
  dropdown(menu, `${menu}Btn`, `${menu}List`, () => choices(list), undefined, true);
  $(`${menu}Btn`).addEventListener('click', check);
  check();
}
/** The items of the menu Exercises (again after a change of the language): the kinds of design task, the one of
 *  the settings checked */
function buildExerciseMenu() {
  const list = $('designMenuList');
  list.replaceChildren(
    Object.assign(document.createElement('div'), { className: 'menu-head', textContent: T('Design task') }),
    ...TASK_KINDS.map(k => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'menuitemradio');
      b.dataset.task = k;
      // T: None (no exercise)
      b.textContent = T(k === 'none' ? 'None (no exercise)' : TASKS[k].name);
      b.setAttribute('aria-checked', String(S.task.kind === k));
      b.addEventListener('click', () => chooseTask(k));
      return b;
    }),
  );
}
// a kind of design task chosen: started with the number of its panel, the panel shown at the top; none: the task
// ended and its panel hidden
function chooseTask(k: (typeof TASK_KINDS)[number]) {
  if (k === 'none') {
    S.task = { ...S.task, kind: 'none' };
    setPanel('task', false);
    hooks.update();
    return;
  }
  $<HTMLSelectElement>('taskKind').value = k;
  $<HTMLInputElement>('taskNo').value = String(S.task.n);
  $('taskStart').click();
  placeOnTop('task');
}

// T: Hide this panel
// the button × at the top right of each panel: the panel hidden (shown again from its menu)
function closeButtons() {
  for (const id of PANEL_IDS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pclose';
    b.dataset.close = id;
    b.dataset.i18nTitle = 'Hide this panel';
    b.textContent = '×';
    b.addEventListener('click', () => {
      setPanel(id, false);
      emit('viewsChanged');
    });
    $(`panel-${id}`).append(b);
  }
}

// the heading of each panel: its name in PANELS (057), translated with the page
function headings() {
  for (const id of PANEL_IDS) {
    const h = $(`panel-${id}`).querySelector('h3')!;
    h.textContent = panelName(id);
    h.dataset.i18n = '';
  }
}

/** Builds the headings and menus of the panels and the buttons × (once, at start-up) */
export function initPanelMenus() {
  headings();
  panelMenu('plotMenu', PLOT_PANELS);
  panelMenu('analysisMenu', ANALYSIS_PANELS);
  buildExerciseMenu();
  // (built again before the menu opens: the kind of the settings checked)
  $('designMenuBtn').addEventListener('click', buildExerciseMenu);
  dropdown(
    'designMenu',
    'designMenuBtn',
    'designMenuList',
    () => choices($('designMenuList')),
    () => choices($('designMenuList')).find(b => b.getAttribute('aria-checked') === 'true'),
  );
  on('languageChanged', buildExerciseMenu);
  closeButtons();
  dropdown('viewMenu', 'viewMenuBtn', 'viewMenuList', () => choices($('viewMenuList')));
}
