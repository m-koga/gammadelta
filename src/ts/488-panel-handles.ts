// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The handles of the panels: dragged with the pointer, stepped with the arrow keys =================
   The handle ⠿ and the edges of the panels and of the settings (490-panel-layout.ts uses them): a drag reports how
   far the pointer moved and can be cancelled with Esc; the arrow keys step it; the smallest width of a panel is
   measured on the page. Nothing here knows the layout. As LambdaPhi. */

// the names of the handles (the title and the label of each)
// T: Move the panel (drag, or the arrow keys)
// T: Height of the panel (drag, or the arrow keys; double-click: back)
// T: Widths of the panels side by side (drag, or the arrow keys; double-click: back)
// T: Width of the settings (drag, or the arrow keys; double-click: back)
const HANDLES = {
  move: 'Move the panel (drag, or the arrow keys)',
  height: 'Height of the panel (drag, or the arrow keys; double-click: back)',
  width: 'Widths of the panels side by side (drag, or the arrow keys; double-click: back)',
  side: 'Width of the settings (drag, or the arrow keys; double-click: back)',
};
/** What a drag does: as the pointer moves, when it is let go, and when it is cancelled */
interface Drag {
  move(dx: number, dy: number, e: PointerEvent): void;
  end(): void;
  cancel?(): void;
}

/** A drag of a handle: start() when the pointer goes down, move(dx, dy) as it moves, end() when it is let go, and
 *  cancel() on Esc or a lost pointer */
export function dragFrom(handle: HTMLElement, start: (e: PointerEvent) => Drag) {
  handle.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    const x0 = e.clientX,
      y0 = e.clientY,
      d = start(e);
    handle.setPointerCapture(e.pointerId);
    handle.classList.add('dragging');
    const onMove = (ev: PointerEvent) => d.move(ev.clientX - x0, ev.clientY - y0, ev),
      stop = (keep: boolean) => {
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', up);
        handle.removeEventListener('lostpointercapture', lost);
        removeEventListener('keydown', esc, true);
        handle.classList.remove('dragging');
        if (keep) d.end();
        else d.cancel?.();
      },
      up = () => stop(true),
      lost = () => stop(false),
      esc = (ev: KeyboardEvent) => {
        if (ev.key !== 'Escape') return;
        ev.preventDefault();
        handle.removeEventListener('lostpointercapture', lost);
        if (handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId);
        stop(false);
      };
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('lostpointercapture', lost);
    addEventListener('keydown', esc, true);
  });
}
/** The arrow keys on a handle: a step (dir), then the handle keeps the focus */
export function onArrows(handle: HTMLElement, step: (dir: 'left' | 'right' | 'up' | 'down') => void) {
  handle.addEventListener('keydown', e => {
    const dir = ({ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' } as const)[
      e.key as 'ArrowLeft'
    ];
    if (!dir) return;
    e.preventDefault();
    step(dir);
    handle.focus();
  });
}
/** A handle: the button ⠿ that moves a panel, or an edge (a separator reached with Tab) that sets a size */
export function handleEl(cls: string, name: keyof typeof HANDLES, tag: 'button' | 'div' = 'div') {
  const el = document.createElement(tag);
  el.className = cls;
  el.dataset.i18nTitle = HANDLES[name];
  if (tag === 'button') {
    el.setAttribute('type', 'button');
    el.textContent = '⠿';
  } else {
    el.tabIndex = 0;
    el.setAttribute('role', 'separator');
  }
  return el;
}
/** The smallest width of a panel on the page: its own, or its content's if wider (measured at that width) */
export function smallest(el: HTMLElement) {
  const { flex, width } = el.style;
  el.style.flex = 'none';
  el.style.width = 'min-content';
  const w = el.getBoundingClientRect().width;
  el.style.flex = flex;
  el.style.width = width;
  return w;
}
