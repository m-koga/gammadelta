// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The common setup of the browser tests (npm run test:ui): the built index.html opened from the disk, the requests to
// the network (the web fonts) left out, and a failure on any error of the page; with COV_DIR set (npm run coverage),
// the JavaScript coverage of each test is written there. And the helpers the tests share.
import fs from 'node:fs';
import path from 'node:path';
import { test as base, expect, type Page } from '@playwright/test';

export const PAGE = 'file://' + path.join(import.meta.dirname, '..', 'index.html');
export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.route(/^https?:/, r => r.abort());
    const dir = process.env.COV_DIR;
    if (dir) {
      await page.coverage.startJSCoverage({ resetOnNavigation: false });
      // the coverage of a page is lost when it is left: written before each reload or navigation, then measured again
      const reload = page.reload.bind(page),
        goto = page.goto.bind(page);
      page.reload = async o => {
        await writeCoverage(page, dir, true);
        return reload(o);
      };
      page.goto = async (u, o) => {
        await writeCoverage(page, dir, true);
        return goto(u, o);
      };
    }
    await use(page);
    if (dir) await writeCoverage(page, dir, false);
    expect(errors).toEqual([]);
  },
});
export { expect };
// writes the JavaScript coverage of the page so far (COV_DIR), and measures it again if again
async function writeCoverage(page: Page, dir: string, again: boolean) {
  fs.writeFileSync(
    path.join(dir, `${Date.now()}-${Math.random().toString(36).slice(2)}.json`),
    JSON.stringify(await page.coverage.stopJSCoverage()),
  );
  if (again) await page.coverage.startJSCoverage({ resetOnNavigation: false });
}
/** The results of the page (its global lastResult) */
export const result = (page: Page) =>
  page.evaluate(() => (globalThis as unknown as { lastResult: unknown }).lastResult);
/** The section `key` of the settings shown from the menu System setup */
export async function card(page: Page, key: string) {
  await page.click('#sysMenuBtn');
  await page.click(`#sysMenuList [data-card="${key}"]`);
}
/** A panel shown from its menu (Plots to show or Analysis and design) */
export async function panel(page: Page, id: string) {
  const menu = (await page.locator(`#plotMenuList [data-panel="${id}"]`).count()) ? 'plotMenu' : 'analysisMenu';
  await page.click(`#${menu}Btn`);
  const item = page.locator(`#${menu}List [data-panel="${id}"]`);
  if ((await item.getAttribute('aria-checked')) !== 'true') await item.click();
  await page.keyboard.press('Escape');
}
/** Opens the page (with an address after '#', if given) and waits for its first results */
export async function open(page: Page, hash = '') {
  await page.goto(PAGE + hash);
  await page.waitForFunction(() => (globalThis as unknown as { lastResult: unknown }).lastResult !== null);
}
/** The box of an element */
export const box = async (page: Page, sel: string) => (await page.locator(sel).boundingBox())!;
/** A drag from the middle of an element to a point (not released when finish is false) */
export async function drag(page: Page, sel: string, x: number, y: number, finish = true) {
  const b = await box(page, sel);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, y, { steps: 6 });
  if (finish) await page.mouse.up();
}
