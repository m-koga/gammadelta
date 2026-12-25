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
    if (process.env.COV_DIR) await page.coverage.startJSCoverage({ resetOnNavigation: false });
    await use(page);
    if (process.env.COV_DIR)
      fs.writeFileSync(
        path.join(process.env.COV_DIR, `${Date.now()}-${Math.random().toString(36).slice(2)}.json`),
        JSON.stringify(await page.coverage.stopJSCoverage()),
      );
    expect(errors).toEqual([]);
  },
});
export { expect };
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
