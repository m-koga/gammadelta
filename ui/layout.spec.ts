// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The layout of the panels (490-panel-layout.ts), as in LambdaPhi: a panel dragged by ⠿ beside another or into a row
// of its own, Esc stopping a drag; the height of a drawing, the widths of panels side by side and the width of the
// settings changed by a drag or the keys and back by a double-click; the layout kept after a reload and reset; the
// presets of View settings; a panel under the settings panel by a drag; the bar of a smartphone
import { box, drag, expect, open, test } from './fixtures.ts';
import type { Page } from '@playwright/test';

// the rows of the panels shown, as 'a b | c'
const rows = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('#panels > .prow')]
      .map(r =>
        [...r.children]
          .filter(c => c.matches('section:not([hidden]):not(.off)'))
          .map(c => c.id.replace('panel-', ''))
          .join(' '),
      )
      .filter(Boolean)
      .join(' | '),
  );

test('a panel moves by ⠿: beside another, into a row of its own; Esc stops a drag', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 2600 });
  await open(page);
  expect(await rows(page)).toBe('block | step | sens | loop | results');
  // the sensitivity to the right half of the step response: beside it, sharing its width
  const s = await box(page, '#panel-step');
  await drag(page, '#panel-sens .grip', s.x + s.width - 40, s.y + s.height / 2);
  expect(await rows(page)).toBe('block | step sens | loop | results');
  const [ws, we] = [(await box(page, '#panel-step')).width, (await box(page, '#panel-sens')).width];
  expect(Math.abs(we / ws - 1)).toBeLessThan(0.05);
  // the results to the top edge of the open loop: a row of its own above it
  const l = await box(page, '#panel-loop');
  await drag(page, '#panel-results .grip', l.x + 200, l.y + 5);
  expect(await rows(page)).toBe('block | step sens | results | loop');
  // Esc: the panel stays where it was
  const before = await rows(page);
  await drag(page, '#panel-loop .grip', s.x + 50, s.y + 50, false);
  await expect(page.locator('.dropmark')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect(await rows(page)).toBe(before);
  await expect(page.locator('.dropmark')).toHaveCount(0);
});

test('the height of a drawing, the widths side by side and the width of the settings; kept, and reset', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 2600 });
  await open(page);
  // the bottom edge of the step response: 100 px taller, its plot drawn again at its new size
  const h0 = (await box(page, '#stepPlot')).height,
    e = await box(page, '#panel-step .hgrip');
  await drag(page, '#panel-step .hgrip', e.x + 300, e.y + e.height / 2 + 100);
  expect(Math.abs((await box(page, '#stepPlot')).height - h0 - 100)).toBeLessThan(3);
  await page.locator('#panel-step .hgrip').focus();
  await page.keyboard.press('ArrowUp');
  expect(Math.abs((await box(page, '#stepPlot')).height - h0 - 90)).toBeLessThan(3);
  // two panels side by side: the border between them moved by a drag and by the keys, back by a double-click
  const st = await box(page, '#panel-step');
  await drag(page, '#panel-sens .grip', st.x + st.width - 40, st.y + st.height / 2);
  const p0 = (await box(page, '#panel-step')).width,
    g = page.locator('#panels .prow:has(#panel-sens) .wgrip:visible').first(),
    b = (await g.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + 100);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 120, b.y + 100, { steps: 6 });
  await page.mouse.up();
  expect(Math.abs((await box(page, '#panel-step')).width - p0 - 120)).toBeLessThan(4);
  await g.focus();
  await page.keyboard.press('ArrowLeft');
  expect((await box(page, '#panel-step')).width).toBeLessThan(p0 + 120);
  await g.dblclick();
  expect(Math.abs((await box(page, '#panel-step')).width - p0)).toBeLessThan(3);
  // the right edge of the settings: wider, by the keys too
  const s0 = (await box(page, '#settings')).width,
    sg = await box(page, '#settings .sgrip');
  await drag(page, '#settings .sgrip', sg.x + sg.width / 2 + 60, sg.y + 300);
  expect(Math.abs((await box(page, '#settings')).width - s0 - 60)).toBeLessThan(3);
  await page.locator('#settings .sgrip').focus();
  await page.keyboard.press('ArrowLeft');
  expect(Math.abs((await box(page, '#settings')).width - s0 - 50)).toBeLessThan(3);
  // kept in the browser: the same after a reload
  const kept = await rows(page);
  await page.reload();
  await page.waitForFunction(() => (globalThis as unknown as { lastResult: unknown }).lastResult !== null);
  expect(await rows(page)).toBe(kept);
  expect(Math.abs((await box(page, '#settings')).width - s0 - 50)).toBeLessThan(3);
  expect(Math.abs((await box(page, '#stepPlot')).height - h0 - 90)).toBeLessThan(3);
  // the double-click on the edge of the settings and on the bottom edge: back to their first sizes
  await page.dblclick('#settings .sgrip');
  expect(Math.abs((await box(page, '#settings')).width - s0)).toBeLessThan(3);
  await page.dblclick('#panel-step .hgrip');
  expect(Math.abs((await box(page, '#stepPlot')).height - h0)).toBeLessThan(3);
  // reset in the menu View settings: the first layout
  await page.click('#viewMenuBtn');
  await page.click('#resetLayout');
  expect(await rows(page)).toBe('block | step | sens | loop | results');
});

test('the presets of View settings: two columns, side by side, one column', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 1600 });
  await open(page);
  const preset = async (p: string) => {
    await page.click('#viewMenuBtn');
    await page.click(`#viewMenuList [data-preset="${p}"]`);
  };
  await preset('2');
  expect(await rows(page)).toBe('block | step sens | loop results');
  await preset('row');
  expect((await rows(page)).split(' | ').length).toBeLessThan(5);
  await preset('1');
  expect(await rows(page)).toBe('block | step | sens | loop | results');
});

test('a panel under the settings panel by a drag onto it, and back by a drag into the views', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 2600 });
  await open(page);
  const st = await box(page, '#settings');
  await drag(page, '#panel-results .grip', st.x + st.width / 2, st.y + st.height + 40);
  await expect(page.locator('#underSettings #panel-results')).toBeVisible();
  const l = await box(page, '#panel-loop');
  await drag(page, '#panel-results .grip', l.x + l.width / 2, l.y + l.height - 5);
  await expect(page.locator('#panels #panel-results')).toBeVisible();
});

test('a smartphone: the bar at the bottom switches between the settings and the views', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page);
  const bar = page.locator('#phoneBar');
  await expect(bar).toBeVisible();
  const buttons = bar.locator('button');
  expect(await buttons.count()).toBeGreaterThan(1);
  await buttons.nth(0).click();
  await expect(page.locator('#settings')).toBeVisible();
  await buttons.nth(1).click();
  await expect(page.locator('#panels')).toBeVisible();
});
