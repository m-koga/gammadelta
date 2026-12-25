// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The menu bar: File and Plots to show ================= */
import { LANG, T } from './020-i18n.ts';
import { defaultState, PANEL_IDS, S, setState, type PanelId } from './060-state.ts';
import { linkHash } from './080-scenario.ts';
import { $, el, toast } from './400-dom.ts';
import { buildSettings } from './420-settings.ts';
import { update } from './440-update.ts';

// T: Sensitivity and complementary sensitivity
// T: Bode diagram of the open loop
// T: Nyquist plot
// T: Step response
// T: Norms and singular values
// T: Set of plants and weight
// T: Robust stability
// T: Robust performance and the limits
// T: Interval polynomial and Kharitonov's theorem
// T: Design task
// T: Design specifications
// T: H∞ design
// T: Mixed-sensitivity design
// T: H∞ loop shaping
// T: Block diagram
// T: Comparison of designs
// T: Reduction and implementation
// T: Results
const PANEL_NAMES: Record<PanelId, string> = {
  task: 'Design task',
  block: 'Block diagram',
  sens: 'Sensitivity and complementary sensitivity',
  loop: 'Bode diagram of the open loop',
  nyquist: 'Nyquist plot',
  step: 'Step response',
  norms: 'Norms and singular values',
  unc: 'Set of plants and weight',
  robust: 'Robust stability',
  perf: 'Robust performance and the limits',
  interval: "Interval polynomial and Kharitonov's theorem",
  specs: 'Design specifications',
  hinf: 'H∞ design',
  mix: 'Mixed-sensitivity design',
  hls: 'H∞ loop shaping',
  compare: 'Comparison of designs',
  impl: 'Reduction and implementation',
  results: 'Results',
};

// a drop-down menu: its button opens and closes its list; a click elsewhere or Escape closes it
function dropdown(btnId: string, listId: string) {
  const btn = $(btnId),
    list = $(listId),
    close = () => {
      list.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
    };
  btn.addEventListener('click', e => {
    e.stopPropagation();
    const open = list.hidden;
    document.querySelectorAll<HTMLElement>('.menu-list').forEach(l => (l.hidden = true));
    document.querySelectorAll('.menu > button').forEach(b => b.setAttribute('aria-expanded', 'false'));
    list.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  });
  list.addEventListener('click', e => {
    if ((e.target as HTMLElement).closest('button')) close();
  });
  document.addEventListener('click', e => {
    if (!list.contains(e.target as Node)) close();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') close();
  });
}

/** The list of the menu Plots to show (again after a change of the language) */
export function buildPlotMenu() {
  $('plotMenuList').replaceChildren(
    ...PANEL_IDS.map(id => {
      const lab = el('label'),
        cb = el('input');
      cb.type = 'checkbox';
      cb.checked = S.panels.includes(id);
      cb.dataset.panel = id;
      cb.addEventListener('change', () => {
        S.panels = PANEL_IDS.filter(p => (p === id ? cb.checked : S.panels.includes(p)));
        update();
      });
      lab.append(cb, document.createTextNode(T(PANEL_NAMES[id])));
      return lab;
    }),
  );
}

export function initMenus() {
  dropdown('fileMenuBtn', 'fileMenuList');
  dropdown('plotMenuBtn', 'plotMenuList');
  $('copyLink').addEventListener('click', async () => {
    const url = location.href.split('#')[0] + '#' + linkHash(S, LANG);
    try {
      await navigator.clipboard.writeText(url);
      toast(T('The link was copied.'));
    } catch (e) {
      toast(T('The link could not be copied.'));
    }
  });
  $('reset').addEventListener('click', () => {
    setState(defaultState());
    buildSettings();
    buildPlotMenu();
    update();
    toast(T('The settings were reset.'));
  });
}
