// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel Block diagram =================
   The block diagram of the system (094-block-diagram.ts), drawn again when its parts or the language change. A click
   on a part (or Enter on it) goes to the input of the settings it is set by. */
import { LANG } from './020-i18n.ts';
import { S, type State } from './060-state.ts';
import { partsOf } from './094-block-diagram.ts';
import { diagramOf } from './098-diagram.ts';
import { $ } from './400-dom.ts';
import { openCardOf } from './424-settings-cards.ts';
import { addView } from './408-panel-views.ts';
import { onChange } from './422-settings-events.ts';

let key = '';
// the input of the settings a part names: shown in the middle of the screen, with the focus (if it is shown)
function goTo(target: EventTarget | null) {
  const id = target instanceof Element ? target.getAttribute('data-go') : null,
    el = id ? document.getElementById(id) : null;
  if (!el) return;
  // in a section of the settings not shown: that section first
  openCardOf(el);
  if (!el.offsetParent) return;
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  el.focus({ preventScroll: true });
}

/** The panel Block diagram of the settings st (drawn again only when its parts or the language changed) */
function drawBlock(st: State) {
  const box = $('blockBox'),
    p = partsOf(st),
    k = JSON.stringify(p) + LANG;
  if (k === key) return;
  key = k;
  const d = diagramOf(p);
  box.innerHTML = d.svg;
  // the same scale whatever the parts: a shorter diagram takes less of the width
  box.style.setProperty('--dgw', `${d.w}px`);
  box.onclick = e => goTo(e.target);
  box.onkeydown = e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    goTo(e.target);
  };
}

addView('block', {
  draw: (_r, st) => drawBlock(st),
  build: () => ($<HTMLSelectElement>('blockMode').value = S.block.mode),
  init: () => onChange<HTMLSelectElement>('blockMode', s => (S.block.mode = s.value === 'plant' ? 'plant' : 'loop')),
});
