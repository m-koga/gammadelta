// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Browser tests of the page (npm run test:ui): the built index.html opened from the disk, failing on any page error
import path from 'node:path';
import { test as base, expect, type Page } from '@playwright/test';

const PAGE = 'file://' + path.join(import.meta.dirname, '..', 'index.html');
const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.route(/^https?:/, r => r.abort());
    await use(page);
    expect(errors).toEqual([]);
  },
});
const result = (page: Page) => page.evaluate(() => (globalThis as unknown as { lastResult: unknown }).lastResult);

test('opens with the H∞ design of the two-inertia system', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#results td.v').first()).toHaveText('安定');
  await expect(page.locator('#ver')).toHaveText(/^v\d+\.\d+\.\d+$/);
  expect(await result(page)).not.toBeNull();
});

test('a change of the settings changes the results and is kept', async ({ page }) => {
  await page.goto(PAGE);
  await page.selectOption('#ctrlSel', 'pid');
  await expect(page.locator('#pidParams')).toBeVisible();
  await page.locator('#pidParams input[data-key="kp"]').fill('0.2');
  await page.locator('#pidParams input[data-key="kp"]').dispatchEvent('change');
  expect(await page.evaluate(() => (globalThis as unknown as { S: { pid: { kp: number } } }).S.pid.kp)).toBe(0.2);
  await page.reload();
  await expect(page.locator('#ctrlSel')).toHaveValue('pid');
  // an invalid value is marked and not used
  await page.locator('#plantParams input[data-key="JM"]').fill('-1');
  await page.locator('#plantParams input[data-key="JM"]').dispatchEvent('change');
  await expect(page.locator('#plantParams input[data-key="JM"]')).toHaveClass(/bad/);
});

test('the language, the panels and the change log', async ({ page }) => {
  await page.goto(PAGE);
  await page.selectOption('#langSel', 'en');
  await expect(page.locator('#panel-sens h3')).toHaveText('Sensitivity and complementary sensitivity');
  await page.click('#plotMenuBtn');
  await expect(page.locator('#panel-nyquist h3')).toHaveText('Nyquist plot');
  await page.locator('#plotMenuList input[data-panel="loop"]').uncheck();
  await expect(page.locator('#panel-loop')).toBeHidden();
  await page.click('#ver');
  await expect(page.locator('#logDialog')).toBeVisible();
});

test('a link opens its scenario', async ({ page }) => {
  await page.goto(PAGE);
  const hash = await page.evaluate(() => {
    const g = globalThis as unknown as { S: { plant: string }; linkHash: (s: unknown, l: string) => string };
    return g.linkHash({ ...g.S, plant: 'msd' }, 'en');
  });
  await page.goto(PAGE + '#' + hash);
  await expect(page.locator('#plantSel')).toHaveValue('msd');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('varying a parameter of the plant', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#varyBox')).toBeHidden();
  await page.locator('#varyOn').check();
  await page.selectOption('#varyKey', 'JL');
  await page.locator('#varyFactors').fill('0.5, 2');
  await page.locator('#varyFactors').dispatchEvent('change');
  await expect(page.locator('#results table.variants tr')).toHaveCount(3);
  await page.locator('#varyFactors').fill('0, x');
  await page.locator('#varyFactors').dispatchEvent('change');
  await expect(page.locator('#varyFactors')).toHaveClass(/bad/);
});

test('the panel of norms and singular values', async ({ page }) => {
  await page.goto(PAGE);
  await page.selectOption('#plantSel', 'distill');
  await expect(page.locator('#normThetaRow')).toBeVisible();
  await expect(page.locator('#normInfo td').first()).toHaveText('入力数 × 出力数');
  await page.selectOption('#plantSel', 'lag');
  await expect(page.locator('#normThetaRow')).toBeHidden();
  await page.selectOption('#normSys', 'T');
  expect(await page.evaluate(() => (globalThis as unknown as { S: { norm: { sys: string } } }).S.norm.sys)).toBe('T');
});

test('robust stability and the interval polynomial', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#robustInfo')).toBeEmpty();
  await page.locator('#uncOn').check();
  await expect(page.locator('#robustInfo td').first()).toHaveText('公称の制御対象の閉ループ');
  await expect(page.locator('#khInfo td.v').nth(4)).toHaveText('はい');
  // bounds of different lengths are marked and not used
  await page.locator('#khLo').fill('0.5, 1, 1');
  await page.locator('#khLo').dispatchEvent('change');
  await expect(page.locator('#khLo')).toHaveClass(/bad/);
  await page.locator('#khLo').fill('0.5, 1, 1, 1');
  await page.locator('#khLo').dispatchEvent('change');
  await page.locator('#khHi').fill('1.5, 1, 1, 1');
  await page.locator('#khHi').dispatchEvent('change');
  await expect(page.locator('#khInfo td.v').nth(4)).toHaveText('いいえ');
});

test('robust performance and the limits', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#perfInfo td').nth(2)).toHaveText('公称性能 ‖W_S S‖∞ < 1');
  await page.selectOption('#plantSel', 'nmp');
  await expect(page.locator('#perfInfo')).toContainText('‖W_S S‖∞ の下限');
  await page.selectOption('#plantSel', 'distill');
  await expect(page.locator('#perfInfo')).toBeEmpty();
});

test('the set of plants and the fitted weight', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#uncBox')).toBeHidden();
  await page.locator('#uncOn').check();
  await expect(page.locator('#uncKey0')).toHaveValue('JL');
  await page.click('#uncFit');
  await expect(page.locator('#uncInfo td.v').nth(1)).toHaveText('はい');
});

test('the controller of loop shaping', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#shapeBox')).toBeHidden();
  await page.selectOption('#ctrlSel', 'shape');
  await expect(page.locator('#shapeBox')).toBeVisible();
  await expect(page.locator('#pidParams')).toBeHidden();
  await page.locator('#shapeParams input[data-key="wn"]').fill('38.73');
  await page.locator('#shapeParams input[data-key="wn"]').dispatchEvent('change');
  expect(await page.evaluate(() => (globalThis as unknown as { S: { shape: { wn: number } } }).S.shape.wn)).toBe(38.73);
});

test('the panel of the H∞ design', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#hinfInfo td').first()).toHaveText('γ_opt');
  await page.locator('#gammaFactor').fill('0.9');
  await page.locator('#gammaFactor').dispatchEvent('change');
  await expect(page.locator('#hinfInfo td.v.err').first()).toContainText('いいえ');
});

test('the panel of the mixed-sensitivity design', async ({ page }) => {
  await page.goto(PAGE);
  const top = page.locator('#mixInfo td.v.top');
  await expect(top).toHaveCount(1);
  // the default weights: |W_T T| at low frequencies sets γ; a larger M_T leaves |W_S S| the largest term
  await expect(page.locator('#mixInfo tr', { hasText: '最も大きい項' }).locator('td.v')).toHaveText('|W_T T|');
  const mt = page.locator('#weightParams input[data-key="MT"]');
  await mt.fill('10');
  await mt.dispatchEvent('change');
  await expect(page.locator('#mixInfo tr', { hasText: '最も大きい項' }).locator('td.v')).toHaveText('|W_S S|');
});

test('H∞ loop shaping and the comparison of designs', async ({ page }) => {
  await page.goto(PAGE);
  await page.locator('#ctrlSel').selectOption('hinfls');
  await expect(page.locator('#hlsInfo td.v.ok').first()).toBeVisible();
  await expect(page.locator('#gammaLabel')).toHaveText('γ / γ_min');
  await page.locator('#keepDesign').click();
  await page.locator('#ctrlSel').selectOption('pid');
  await page.locator('#keepDesign').click();
  await expect(page.locator('#compareInfo table.variants tr')).toHaveCount(3);
  await page.locator('#clearDesigns').click();
  await expect(page.locator('#compareInfo table')).toHaveCount(0);
});

test('the reduction of the controller and the sampled loop', async ({ page }) => {
  await page.goto(PAGE);
  await page.locator('#ctrlSel').selectOption('hinfls');
  await page.locator('#redOrder').fill('2');
  await page.locator('#redOrder').dispatchEvent('change');
  await expect(page.locator('#implInfo tr', { hasText: '次数：元 → 残す' }).locator('td.v')).toHaveText(/→ 2/);
  await page.locator('#discTs').fill('0.01');
  await page.locator('#discTs').dispatchEvent('change');
  await expect(page.locator('#implInfo pre.update-eq')).toContainText('x[k+1]');
});

test('the design task: start, then the reference design meets it', async ({ page }) => {
  await page.goto(PAGE);
  // the panel is not shown by default: show it as the menu of the panels does
  await page.evaluate(() => {
    const g = globalThis as unknown as { S: { panels: string[] }; update: () => void };
    g.S.panels.unshift('task');
    g.update();
  });
  await page.locator('#taskKind').selectOption('twoinertia');
  await page.locator('#taskStart').click();
  await expect(page.locator('#panel-task')).toBeVisible();
  await expect(page.locator('#taskInfo .task-verdict.err')).toBeVisible();
  await page.locator('#taskRef').click();
  await expect(page.locator('#taskInfo .task-verdict.ok')).toBeVisible();
});

test('the design specifications', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#specInfo')).toContainText('カード「設計仕様」');
  await page.locator('#specOs').fill('20');
  await page.locator('#specOs').dispatchEvent('change');
  await expect(page.locator('#specInfo table.variants tr')).toHaveCount(2);
  await page.locator('#specNp').check();
  await expect(page.locator('#specInfo table.variants tr')).toHaveCount(3);
});

test('gain errors and the decoupler', async ({ page }) => {
  await page.goto(PAGE);
  await page.selectOption('#plantSel', 'distill');
  await page.selectOption('#ctrlSel', 'decouple');
  await expect(page.locator('#pidParams')).toBeVisible();
  await expect(page.locator('#normInfo')).toContainText('相対ゲイン配列');
  await expect(page.locator('#gerrBox')).toBeHidden();
  await page.locator('#gerrOn').check();
  await expect(page.locator('#results')).toContainText('ゲインの誤差がある閉ループ');
  await page.locator('#gerrE').fill('2, x');
  await page.locator('#gerrE').dispatchEvent('change');
  await expect(page.locator('#gerrE')).toHaveClass(/bad/);
});

test('the block diagram follows the settings and goes to them', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#panel-block svg')).toBeVisible();
  await expect(page.locator('#panel-block [data-go="uncOn"]')).toHaveCount(0);
  await page.locator('#uncOn').check();
  await expect(page.locator('#panel-block [data-go="uncOn"]').first()).toBeAttached();
  await page.locator('#panel-block [data-go="plantSel"]').click();
  await expect(page.locator('#plantSel')).toBeFocused();
});
