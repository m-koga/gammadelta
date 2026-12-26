// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Panels in separate windows (494-panel-windows.ts), as in LambdaPhi: ⧉ opens a panel in a new window, as tall as the
// window and kept up to date; ↩ or closing the window brings it back; the views keep one panel; the windows open when
// the page is left are opened again from View settings; a section of the settings and the user manual in a window
import { expect, open, test } from './fixtures.ts';
import type { Page } from '@playwright/test';

const inViews = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll('#panels section:not([hidden]):not(.off)')].map(c => c.id));
const S = (page: Page) => page.evaluate(() => (globalThis as unknown as { S: Record<string, unknown> }).S);

test('a panel in a separate window: kept up to date, as tall as the window, back by ↩ or by closing it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 1000 });
  await open(page);
  const [win] = await Promise.all([page.context().waitForEvent('page'), page.click('#panel-step .pwin-out')]);
  await expect(win.locator('#panel-step #stepPlot')).toBeVisible();
  expect(await inViews(page)).not.toContain('panel-step');
  await expect(win.locator('#panel-step .pwin-in')).toBeVisible();
  // as tall as its window, and taller with it
  const fills = () => win.evaluate(() => innerHeight - 24 - document.getElementById('panel-step')!.offsetHeight);
  await expect.poll(async () => Math.abs(await fills())).toBeLessThan(4);
  await win.setViewportSize({ width: 900, height: 800 });
  await expect.poll(async () => Math.abs(await fills())).toBeLessThan(4);
  // the plot itself fills it (the panel not merely stretched), drawn again at the width and height of the window, wider
  // and narrower
  const plot = () =>
    win.evaluate(() => {
      const cv = document.getElementById('stepPlot') as HTMLCanvasElement;
      return {
        w: cv.clientWidth,
        h: cv.clientHeight,
        pw: cv.width / devicePixelRatio,
        ph: cv.height / devicePixelRatio,
      };
    });
  for (const size of [
    { width: 1000, height: 760 },
    { width: 520, height: 420 },
  ]) {
    await win.setViewportSize(size);
    await expect.poll(async () => (await plot()).h).toBeGreaterThan(size.height - 160);
    await expect.poll(async () => (await plot()).w).toBeGreaterThan(size.width - 80);
    await expect
      .poll(async () => {
        const p = await plot();
        return Math.abs(p.pw - p.w) + Math.abs(p.ph - p.h);
      })
      .toBeLessThan(2);
  }
  // a change of the page draws it again there; the end time, in the panel, set in its window
  const before = await win.evaluate(() => (document.getElementById('stepPlot') as HTMLCanvasElement).toDataURL());
  await page.click('#sysMenuBtn');
  await page.click('#sysMenuList [data-card="plant"]');
  const jm = page.locator('#plantParams input').first();
  await jm.fill('0.02');
  await jm.dispatchEvent('change');
  await expect
    .poll(() => win.evaluate(() => (document.getElementById('stepPlot') as HTMLCanvasElement).toDataURL()))
    .not.toBe(before);
  await win.fill('#tEnd', '3');
  await win.locator('#tEnd').dispatchEvent('change');
  await expect.poll(() => page.evaluate(() => (globalThis as unknown as { S: { tEnd: number } }).S.tEnd)).toBe(3);
  // ↩: back in the page, the window closed
  await win.click('#panel-step .pwin-in');
  await expect.poll(() => win.isClosed()).toBe(true);
  expect(await inViews(page)).toContain('panel-step');
  // closing the window brings it back too
  const [w2] = await Promise.all([page.context().waitForEvent('page'), page.click('#panel-sens .pwin-out')]);
  await expect(w2.locator('#panel-sens')).toBeVisible();
  await w2.close();
  await expect.poll(() => inViews(page)).toContain('panel-sens');
});

test('the views keep one panel; the windows open when the page is left are opened again', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 1000 });
  await open(page, '#s=' + Buffer.from(JSON.stringify({ format: 1, panels: ['step', 'sens'] })).toString('base64url'));
  await expect.poll(() => inViews(page)).toEqual(['panel-step', 'panel-sens']);
  const [w1] = await Promise.all([page.context().waitForEvent('page'), page.click('#panel-step .pwin-out')]);
  await expect(w1.locator('#panel-step')).toBeVisible();
  // the sensitivity is the last panel in the views: it cannot leave them
  await expect(page.locator('#panel-sens .pwin-out')).toBeDisabled();
  await expect(page.locator('#panel-sens .pside-in')).toBeDisabled();
  // the page reloaded: its windows closed, offered again in View settings
  await page.reload();
  await expect.poll(() => page.context().pages().length).toBe(1);
  await page.click('#viewMenuBtn');
  await expect(page.locator('#reopenWindows')).toBeVisible();
  const opened: Page[] = [];
  page.context().on('page', p => opened.push(p));
  await page.click('#reopenWindows');
  await expect.poll(() => opened.length).toBeGreaterThan(0);
  await expect(opened[0].locator('section.card')).toBeVisible();
});

test('a section of the settings in a separate window: its inputs change the page; a note left in the settings panel', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 1000 });
  await open(page);
  const [win] = await Promise.all([
    page.context().waitForEvent('page'),
    page.click('.scard[data-card="plant"] > .pwin-out'),
  ]);
  await expect(win.locator('#plantSel')).toBeVisible();
  await expect(page.locator('#settings .pop-note[data-card="plant"]')).toBeVisible();
  // its inputs are the settings of the page
  await win.selectOption('#plantSel', 'lag');
  await expect.poll(async () => (await S(page)).plant).toBe('lag');
  // the note's button brings it back
  await page.click('#settings .pop-note button >> nth=1');
  await expect.poll(() => win.isClosed()).toBe(true);
  await expect(page.locator('#settings .scard[data-card="plant"] #plantSel')).toBeVisible();
  // ↩ in its window too
  const [w2] = await Promise.all([
    page.context().waitForEvent('page'),
    page.click('.scard[data-card="plant"] > .pwin-out'),
  ]);
  await w2.click('.scard > .pwin-in');
  await expect.poll(() => w2.isClosed()).toBe(true);
  await expect(page.locator('#settings .scard[data-card="plant"] #plantSel')).toBeVisible();
});

test('the user manual in a separate window: Help shows it there; ↩ brings it back to its dialog', async ({ page }) => {
  await open(page);
  await page.click('#openManual');
  const [win] = await Promise.all([page.context().waitForEvent('page'), page.click('#manualOut')]);
  await expect(win.locator('#manualBody h1')).toBeVisible();
  await expect(page.locator('#manualDlg')).toBeHidden();
  await page.click('#openManual');
  await expect(page.locator('#manualDlg')).toBeHidden();
  await win.click('.manual-back');
  await expect.poll(() => win.isClosed()).toBe(true);
  await page.click('#openManual');
  await expect(page.locator('#manualDlg #manualBody h1')).toBeVisible();
  // a click on its text (no link) leaves it as it is; Close closes the dialog
  await page.click('#manualDlg #manualBody h1');
  await page.click('#closeManual');
  await expect(page.locator('#manualDlg')).toBeHidden();
});
