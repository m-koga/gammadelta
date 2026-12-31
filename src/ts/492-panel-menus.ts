// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The menus of the panels: Plots to show, Analysis and design, Exercises, View settings =================
   As LambdaPhi: Plots to show and Analysis and design choose the panels shown (S.panels: kept in links and files),
   each item checked when its panel is shown, Analysis and design by topic in columns as Exercises; Exercises chooses a self-check exercise (its panel shown) or a kind of
   design task, which starts it (with the number of the panel Design task), grouped by topic, and shows the panel of
   the exercise at the top of the views. View settings holds Reset the layout and the
   presets (their actions: 490-panel-layout.ts). Each panel has a button × that hides it, and its name in PANELS as its
   heading. */
import { T } from './020-i18n.ts';
import {
  ANALYSIS_PANELS,
  ANALYSIS_TOPICS,
  analysisTopic,
  menuName,
  panelName,
  PANEL_IDS,
  PLOT_GROUPS,
  plotGroup,
  PLOT_PANELS,
  type PanelId,
} from './057-panels.ts';
import { QUIZ_NAMES, type QuizType } from './052-quiz-kinds.ts';
import { EXER_TOPICS, TASK_KINDS, TOPIC_NAMES } from './059-kinds.ts';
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
// a heading of a menu (a group, a topic)
function menuHead(text: string): HTMLElement {
  const h = Object.assign(document.createElement('div'), { className: 'menu-head', textContent: text });
  h.dataset.i18n = '';
  return h;
}
// the item of a panel in its menu: checked when the panel is shown
function panelItem(id: PanelId, check: () => void): HTMLButtonElement {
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
  return b;
}
// the items of Plots to show: one list, a heading above the first panel of each group
function plotItems(list: HTMLElement, check: () => void) {
  let group: string | undefined;
  for (const id of PLOT_PANELS) {
    const g = plotGroup(id);
    if (g && g !== group) list.append(menuHead(PLOT_GROUPS[g]));
    group = g;
    list.append(panelItem(id, check));
  }
}
// the items of Analysis and design: the panels under the headings of their topics (numbered, in the order of
// ANALYSIS_TOPICS), the topics side by side in columns, as the menu Exercises
function analysisItems(list: HTMLElement, check: () => void) {
  const cols = Object.assign(document.createElement('div'), { className: 'menu-cols' });
  for (const [t, name] of Object.entries(ANALYSIS_TOPICS)) {
    const group = Object.assign(document.createElement('div'), { className: 'menu-group' });
    group.setAttribute('role', 'group');
    group.append(
      menuHead(name),
      ...ANALYSIS_PANELS.filter(id => analysisTopic(id) === t).map(id => panelItem(id, check)),
    );
    cols.append(group);
  }
  list.append(cols);
}
// a menu of panels to show (Plots to show, Analysis and design): an item checked for each panel shown; the list stays
// open while several are chosen
function panelMenu(menu: 'plotMenu' | 'analysisMenu') {
  const list = $(`${menu}List`),
    check = () =>
      choices(list).forEach(b => b.setAttribute('aria-checked', String(S.panels.includes(b.dataset.panel as PanelId))));
  (menu === 'plotMenu' ? plotItems : analysisItems)(list, check);
  translatePage(list);
  dropdown(menu, `${menu}Btn`, `${menu}List`, () => choices(list), undefined, true);
  $(`${menu}Btn`).addEventListener('click', check);
  check();
}
// an item of the menu Exercises, checked when it is the exercise of the settings
function exerciseItem(text: string, data: Record<string, string>, checked: boolean, act: () => void) {
  const b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('role', 'menuitemradio');
  Object.assign(b.dataset, data);
  b.textContent = T(text);
  b.setAttribute('aria-checked', String(checked));
  b.addEventListener('click', act);
  return b;
}
/** The items of the menu Exercises (again before it opens and after a change of the language): as LambdaPhi, the
 *  self-check exercises and design tasks grouped by topic in the order of the chapters (EXER_TOPICS), the topics
 *  side by side in columns, then none; the exercise of the settings checked */
function buildExerciseMenu() {
  const cols = Object.assign(document.createElement('div'), { className: 'menu-cols' });
  for (const t of EXER_TOPICS) {
    const group = Object.assign(document.createElement('div'), { className: 'menu-group' });
    group.setAttribute('role', 'group');
    group.append(
      Object.assign(document.createElement('div'), { className: 'menu-head', textContent: T(TOPIC_NAMES[t.topic]) }),
    );
    for (const k of t.quiz ?? [])
      group.append(exerciseItem(QUIZ_NAMES[k], { quiz: k }, S.quiz.kind === k, () => chooseQuiz(k)));
    for (const k of t.task ?? [])
      group.append(exerciseItem(TASKS[k].name, { task: k }, S.task.kind === k, () => chooseTask(k)));
    cols.append(group);
  }
  // T: None (no exercise)
  const none = S.task.kind === 'none' && S.quiz.kind === 'none';
  $('designMenuList').replaceChildren(
    cols,
    exerciseItem('None (no exercise)', { task: 'none' }, none, () => chooseTask('none')),
  );
}
// one exercise at a time: a design task or a self-check exercise; none: neither, their panels hidden
function noQuiz() {
  S.quiz = { ...S.quiz, kind: 'none' };
  setPanel('quiz', false);
}
// a kind of design task chosen: started with the number of its panel, the panel shown at the top; none: the task
// ended and its panel hidden
function chooseTask(k: (typeof TASK_KINDS)[number]) {
  noQuiz();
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
// a self-check exercise chosen: only its panel shown, at the top (the settings are not changed: the problem stands on
// its own until Try it in the simulator, which shows the panels where its answer is read)
function chooseQuiz(k: QuizType) {
  S.task = { ...S.task, kind: 'none' };
  S.quiz = { ...S.quiz, kind: k };
  for (const id of PANEL_IDS) setPanel(id, id === 'quiz');
  hooks.update();
  placeOnTop('quiz');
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
  panelMenu('plotMenu');
  panelMenu('analysisMenu');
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
