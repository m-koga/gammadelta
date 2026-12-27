// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Formulas typeset in TeX (MathJax), as in LambdaPhi =================
   The formulas of the panels and of the card Controller (the state equations, the transfer functions and the
   formulas of the controller and the weights) are written as HTML with
   their TeX beside it: <span class="tex" data-tex="…">HTML</span>. The HTML is shown at once, and stays when
   MathJax cannot be loaded (no network: the page loads it from jsDelivr, src/index.html). renderTeX, called after
   the panels are drawn, puts the typeset formula (SVG) in place of the HTML: at once for a formula typeset before
   (kept in a cache, as a panel is drawn again at every change), and for a new one when the changes stop for a moment
   (a number being typed does not typeset every step). It is called whenever formulas are added to the page or
   to a separate window (a MutationObserver of each document), so the panels need not call it. Only these spans are typeset: the names of the screen,
   the menus, the plots, the texts the user writes and the exported files stay text.
   texReady resolves when the formulas of the last renderTeX are typeset (the scripts of the screenshots of the
   textbook wait for it). The TeX of the numbers and polynomials is written by 042-tex.ts. */
import { texFrac } from './042-tex.ts';
import { esc } from './094-block-diagram.ts';
import { allDocuments, eachDocument } from './400-dom.ts';

/** The HTML of a formula: its HTML now, its TeX typeset by renderTeX */
export const texSpan = (tex: string, html: string): string => `<span class="tex" data-tex="${esc(tex)}">${html}</span>`;
/** A ratio of two polynomials (coefficients from the constant upwards): its HTML now, typeset by renderTeX */
export const fracSpan = (num: number[], den: number[], html: string): string => texSpan(texFrac(num, den), html);

type MathJaxLike = {
  tex2svgPromise?: (tex: string, o: { display: boolean }) => Promise<Element>;
  svgStylesheet?: () => Element;
};
const mathJax = (): MathJaxLike | undefined => (globalThis as unknown as { MathJax?: MathJaxLike }).MathJax;

// the typeset formulas, by their TeX (the oldest dropped past LIMIT)
const cache = new Map<string, Element>(),
  LIMIT = 400,
  // the wait after the last change before new formulas are typeset (ms)
  WAIT = 150;
let timer: ReturnType<typeof setTimeout> | undefined,
  done: Promise<void> = Promise.resolve(),
  finish: (() => void) | null = null;

/** Puts in place every formula typeset before; returns the TeX of those still to typeset */
function fill(): Set<string> {
  const missing = new Set<string>(),
    sheet = cache.size ? mathJax()?.svgStylesheet?.() : undefined;
  for (const d of allDocuments()) {
    // the style sheet of MathJax (which hides the copy of each formula kept for screen readers), in each document
    if (sheet && !d.getElementById(sheet.id)) d.head.append(d.importNode(sheet, true));
    for (const el of d.querySelectorAll<HTMLElement>('.tex[data-tex]')) {
      const tex = el.dataset.tex!;
      if (el.dataset.done === tex) continue;
      const node = cache.get(tex);
      if (node) {
        el.replaceChildren(node.cloneNode(true));
        el.dataset.done = tex;
      } else missing.add(tex);
    }
  }
  return missing;
}
/** Typesets the formulas still shown as HTML */
async function typeset() {
  timer = undefined;
  const mj = mathJax(),
    missing = fill();
  if (mj?.tex2svgPromise)
    for (const tex of missing)
      try {
        // display style inside a line: the fractions full size, the formula as wide as it is
        cache.set(tex, await mj.tex2svgPromise(`\\displaystyle ${tex}`, { display: false }));
        if (cache.size > LIMIT) cache.delete(cache.keys().next().value!);
      } catch {
        // a formula MathJax cannot typeset stays as HTML
      }
  fill();
  if (!timer && finish) {
    finish();
    finish = null;
  }
}
/** Typesets the formulas of the page (and its separate windows); called after they are drawn, and by MathJax when it
 *  has loaded (src/index.html) */
export function renderTeX() {
  const missing = fill();
  if (!missing.size || !mathJax()?.tex2svgPromise) return;
  if (!finish) done = new Promise(r => (finish = r));
  clearTimeout(timer);
  timer = setTimeout(() => void typeset(), WAIT);
}
/** Resolves when the formulas of the last renderTeX are typeset (at once without MathJax) */
export const texReady = (): Promise<void> => done;

// a formula added anywhere (a panel drawn, a window opened) is typeset: one renderTeX for the changes of a task
let queued = false;
eachDocument(d =>
  new MutationObserver(records => {
    if (queued || !records.some(r => r.addedNodes.length)) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      renderTeX();
    });
  }).observe(d.documentElement, { childList: true, subtree: true }),
);
