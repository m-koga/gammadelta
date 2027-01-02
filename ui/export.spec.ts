// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The menu File (448-export.ts, 450-files.ts): every export of the results downloaded with its name and contents; a
// file that is not a state refused; the link copied
import fs from 'node:fs';
import { card, expect, open, test } from './fixtures.ts';
import type { Page } from '@playwright/test';

// the file downloaded by an item of the menu File: its name and text
async function exported(page: Page, key: string) {
  await page.click('#fileMenuBtn');
  const [d] = await Promise.all([page.waitForEvent('download'), page.click(`[data-export="${key}"]`)]);
  return { name: d.suggestedFilename(), text: fs.readFileSync((await d.path())!, 'latin1') };
}

test('every export of the menu File: CSV, the block diagram as SVG and PNG, the matrices for MATLAB and Python', async ({
  page,
}) => {
  await open(page);
  const step = await exported(page, 'step');
  expect(step.name).toBe('gammadelta_time_response.csv');
  expect(step.text.split('\n')[0]).toBe('t,r,y,u');
  const freq = await exported(page, 'freq');
  expect(freq.name).toBe('gammadelta_frequency_responses.csv');
  expect(freq.text).toMatch(/^omega_rad_s,G_dB/);
  const svg = await exported(page, 'blockSvg');
  expect(svg.name).toBe('gammadelta_block_diagram.svg');
  expect(svg.text).toMatch(/^<svg[^>]*xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  const png = await exported(page, 'blockPng');
  expect(png.name).toBe('gammadelta_block_diagram.png');
  expect(png.text.slice(1, 4)).toBe('PNG');
  const m = await exported(page, 'matlab');
  expect(m.name).toBe('gammadelta_matrices.m');
  expect(m.text).toContain('P = ss(Ap, Bp, Cp, Dp);');
  const py = await exported(page, 'python');
  expect(py.name).toBe('gammadelta_matrices.py');
  expect(py.text).toContain('import control as ct');
});

test('an unstable loop has no step response to export; a file that is not a state is refused', async ({ page }) => {
  await open(page);
  await card(page, 'controller');
  await page.selectOption('#ctrlSel', 'pid');
  await page.fill('#pidParams input[data-key="kp"]', '-50');
  await page.locator('#pidParams input[data-key="kp"]').dispatchEvent('change');
  await page.click('#fileMenuBtn');
  await page.click('[data-export="step"]');
  await expect(page.locator('.toast')).toContainText('不安定');
  // a file that is not JSON
  const bad = test.info().outputPath('bad.json');
  fs.writeFileSync(bad, 'not json');
  await page.locator('#fileInput').setInputFiles(bad);
  await expect(page.locator('.toast').last()).toBeVisible();
  await expect(page.locator('#ctrlSel')).toHaveValue('pid');
});

test('the link is copied to the clipboard', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page);
  await page.click('#fileMenuBtn');
  await page.click('#copyLink');
  await expect(page.locator('.toast')).toBeVisible();
});

test('in the viewer of claude.ai: files saved through it, a refusal said nothing of, an error and no saving reported', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const g = globalThis as unknown as Record<string, unknown>;
    g.savedFiles = [];
    g.claude = {
      use: async () =>
        (g.noSaving as boolean)
          ? null
          : {
              save: async ({ filename }: { filename: string }) => {
                if (filename.endsWith('.py')) throw { code: 'declined' };
                if (filename.endsWith('.svg')) throw new Error('full');
                (g.savedFiles as string[]).push(filename);
              },
            },
    };
  });
  await open(page);
  const item = async (key: string) => {
    await page.click('#fileMenuBtn');
    await page.click(`[data-export="${key}"]`);
  };
  await item('step');
  await expect
    .poll(() => page.evaluate(() => (globalThis as unknown as { savedFiles: string[] }).savedFiles))
    .toEqual(['gammadelta_time_response.csv']);
  await item('python');
  await item('blockSvg');
  await expect(page.locator('#toast')).not.toBeEmpty();
  // a viewer that gives no way of saving
  await page.addInitScript(() => ((globalThis as unknown as { noSaving: boolean }).noSaving = true));
  await page.reload();
  await page.waitForFunction(() => (globalThis as unknown as { lastResult: unknown }).lastResult !== null);
  await item('step');
  await expect(page.locator('#toast')).not.toBeEmpty();
});
