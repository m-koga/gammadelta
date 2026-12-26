// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The browser of the development scripts (screenshots, PDF, pixel comparison, timing): CHROME_PATH, or
// /usr/bin/google-chrome when it exists, or Playwright's own Chromium. Playwright is loaded only when a browser is
// started, so that the scripts that also work without one (npm run manual --check) do not need it.
import fs from 'node:fs';
import os from 'node:os';
import type { Browser, Page } from '@playwright/test';

/** The Chrome to use, or undefined for Playwright's own Chromium */
export function chromePath(): string | undefined {
  return process.env.CHROME_PATH || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
}

/** Starts the browser (headless) */
export async function launchBrowser(): Promise<Browser> {
  const { chromium } = await import('@playwright/test');
  const chrome = chromePath();
  return chromium.launch(chrome ? { executablePath: chrome } : {});
}

/** How many pages the scripts work on at a time: JOBS, or the number of processors (at least two) */
export const JOBS = Number(process.env.JOBS) || Math.max(2, os.cpus().length);

/** Runs work on every item, at most jobs at a time (in the order of the items as places free up) */
export async function inPool<T>(items: T[], jobs: number, work: (item: T) => Promise<void>) {
  let next = 0;
  const worker = async () => {
    while (next < items.length) await work(items[next++]);
  };
  await Promise.all(Array.from({ length: Math.min(jobs, items.length) }, worker));
}

/** Waits until the page has finished drawing: MathJax started, the delayed calls done (whenIdle), the formulas
 *  typeset (texReady), the CSS transitions ended and two frames painted */
export async function settled(page: Page) {
  // (a string: the names of the page's script are not known to the scripts' type check)
  await page.evaluate(`(async () => {
    await window.MathJax?.startup?.promise;
    await whenIdle();
    await texReady();
    await whenIdle();
    // the transitions and animations of CSS (a menu opening) at their end
    await Promise.all(document.getAnimations().map(x => x.finished.catch(() => {})));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  })()`);
}
