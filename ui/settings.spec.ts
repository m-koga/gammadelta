// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The inputs of the settings panel and of the panels (422-settings-events.ts): each number written into the settings
// within its limits and marked outside them, the ranges of the set of plants, the lists written as text, the checks
// of the specifications, the system of the norms; the block diagram goes to a setting by the keyboard too
import { card, expect, open, panel, test } from './fixtures.ts';
import type { Page } from '@playwright/test';

const S = (page: Page) => page.evaluate(() => (globalThis as unknown as { S: Record<string, any> }).S);
// the PID controller (quicker than the H∞ design, which each change of the set of plants runs again)
async function pid(page: Page) {
  await card(page, 'controller');
  await page.selectOption('#ctrlSel', 'pid');
}
// a value typed into an input and its change sent
async function type(page: Page, id: string, v: string) {
  await page.fill(`#${id}`, v);
  await page.locator(`#${id}`).dispatchEvent('change');
}

test('the numbers of the settings: written within their limits, marked outside them', async ({ page }) => {
  await open(page);
  await pid(page);
  await card(page, 'uncertainty');
  await page.check('#uncOn');
  for (const [id, v] of [
    ['uncDelay', '0.1'],
    ['uncR0', '0.2'],
    ['uncRinf', '3'],
    ['uncTau', '0.5'],
    ['uncN', '4'],
  ] as const)
    await type(page, id, v);
  const u = (await S(page)).unc;
  expect([u.delay, u.wI.r0, u.wI.rinf, u.wI.tau, u.n]).toEqual([0.1, 0.2, 3, 0.5, 4]);
  // outside its limits: marked, the settings unchanged
  await type(page, 'uncN', '12');
  await expect(page.locator('#uncN')).toHaveClass(/bad/);
  expect((await S(page)).unc.n).toBe(4);
  await card(page, 'spec');
  await type(page, 'specOs', '15');
  await type(page, 'specTs', '2');
  await type(page, 'specU', '3');
  for (const id of ['specSet', 'specNp', 'specRs', 'specRp']) await page.check(`#${id}`);
  const sp = (await S(page)).spec;
  expect([sp.os, sp.ts, sp.umax, sp.set, sp.np, sp.rs, sp.rp]).toEqual([15, 2, 3, true, true, true, true]);
  await card(page, 'simulation');
  await type(page, 'tEnd', '4');
  expect((await S(page)).tEnd).toBe(4);
});

test('the ranges of the set of plants, its error, and the weight fitted to it', async ({ page }) => {
  await open(page);
  await pid(page);
  await card(page, 'uncertainty');
  await page.check('#uncOn');
  await page.selectOption('#uncKey0', 'JL');
  await type(page, 'uncLo0', '2');
  await type(page, 'uncHi0', '0.5');
  await page.selectOption('#uncKey1', 'k');
  await type(page, 'uncLo1', '0.8');
  await type(page, 'uncHi1', '1.2');
  expect((await S(page)).unc.ranges).toEqual([
    { key: 'JL', lo: 0.5, hi: 2 },
    { key: 'k', lo: 0.8, hi: 1.2 },
  ]);
  // a row with no parameter is left out
  await page.selectOption('#uncKey1', '');
  expect((await S(page)).unc.ranges).toEqual([{ key: 'JL', lo: 0.5, hi: 2 }]);
  await page.selectOption('#uncMode', 'add');
  expect((await S(page)).unc.mode).toBe('add');
  const r0 = (await S(page)).unc.wI.r0;
  await page.click('#uncFit');
  await expect.poll(async () => (await S(page)).unc.wI.r0).not.toBe(r0);
});

test('the lists written as text: the factors, the gain errors, the bounds of an interval polynomial', async ({
  page,
}) => {
  await open(page);
  await pid(page);
  await card(page, 'simulation');
  await page.check('#varyOn');
  await page.selectOption('#varyKey', 'k');
  await type(page, 'varyFactors', '0.5 1.5, 2');
  await type(page, 'varyFactors', '0.5, -1');
  await expect(page.locator('#varyFactors')).toHaveClass(/bad/);
  await page.check('#gerrOn');
  await page.selectOption('#gerrWhere', 'output');
  await type(page, 'gerrE', '0.1, -0.2');
  await type(page, 'gerrE', '0.1, -3');
  await expect(page.locator('#gerrE')).toHaveClass(/bad/);
  const s = await S(page);
  expect([s.vary.key, s.vary.factors, s.gerr.where, s.gerr.e]).toEqual(['k', [0.5, 1.5, 2], 'output', [0.1, -0.2]]);
  await card(page, 'interval');
  // bounds of different lengths: both marked, not used
  await type(page, 'khLo', '1, 2, 3');
  await expect(page.locator('#khHi')).toHaveClass(/bad/);
  await type(page, 'khHi', '2, 3, 4');
  await type(page, 'khWmax', '5');
  const k = (await S(page)).kh;
  expect([k.lo, k.hi, k.wmax]).toEqual([[1, 2, 3], [2, 3, 4], 5]);
});

test('the inputs of the panels: the system of the norms and its direction, the limit of |u| of the comparison', async ({
  page,
}) => {
  await open(page);
  await card(page, 'plant');
  await page.selectOption('#plantSel', 'distill');
  await panel(page, 'norms');
  await page.selectOption('#normSys', 'S');
  await type(page, 'normW0', '0.1');
  await type(page, 'normTheta', '45');
  await panel(page, 'compare');
  await type(page, 'compareSat', '2');
  const s = await S(page);
  expect([s.norm.sys, s.norm.w0, s.norm.theta, s.compare.sat]).toEqual(['S', 0.1, 45, 2]);
});

test('the block diagram goes to a setting by the keyboard (Enter on a part)', async ({ page }) => {
  await open(page);
  await page.locator('#blockBox [data-go="plantSel"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#plantSel')).toBeFocused();
});
