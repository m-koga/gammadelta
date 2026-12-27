// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The formulas of the panels and of the card Controller (407-tex.ts), as in LambdaPhi: shown as HTML without MathJax
// (the tests load nothing from the network), each with its TeX; typeset in place of the HTML when MathJax is there (a
// stand-in here), at once when typeset before
import { card, expect, panel, PAGE, test } from './fixtures.ts';

type Win = { MathJax: Record<string, unknown>; update: () => void; texReady: () => Promise<void>; typeset: number };

test('the formulas are HTML without MathJax, and carry their TeX', async ({ page }) => {
  await page.goto(PAGE);
  await panel(page, 'tfplant');
  const g = page.locator('#tfPlantBox .tex');
  await expect(g.first()).toHaveAttribute('data-tex', 'G(s) =');
  await expect(g.nth(1)).toHaveAttribute('data-tex', /^\\dfrac\{100s\^\{2\} \+ /);
  await expect(g.nth(1).locator('.frac')).toBeVisible();
  await card(page, 'controller');
  await expect(page.locator('#ctrlCard .ctrl-box:visible .tex')).toHaveAttribute(
    'data-tex',
    'W_S(s) = \\dfrac{\\omega_B}{M s + A\\,\\omega_B}',
  );
  await page.selectOption('#ctrlSel', 'pid');
  await expect(page.locator('#pidFormula .tex')).toHaveAttribute(
    'data-tex',
    'K(s) = K_P + \\dfrac{K_I}{s} + \\dfrac{K_D s}{\\tau s + 1}',
  );
  await expect(page.locator('#pidFormula')).toHaveText('K(s) = K_P + K_I/s + K_D s/(τ s + 1)');
  await expect(page.locator('mjx-container')).toHaveCount(0);
});

test('with MathJax the formulas are typeset, the same ones again from the cache', async ({ page }) => {
  await page.goto(PAGE);
  await panel(page, 'tfplant');
  await panel(page, 'ssplant');
  // a stand-in of MathJax that counts what it typesets
  await page.evaluate(() => {
    const g = globalThis as unknown as Win;
    g.typeset = 0;
    g.MathJax.tex2svgPromise = async (tex: string) => {
      g.typeset++;
      const e = document.createElement('mjx-container');
      e.textContent = tex;
      return e;
    };
    g.MathJax.svgStylesheet = () => Object.assign(document.createElement('style'), { id: 'MJX-SVG-styles' });
    g.update();
  });
  await page.evaluate(() => (globalThis as unknown as Win).texReady());
  const shown = page.locator('.tex:visible');
  const n = await shown.count();
  expect(n).toBeGreaterThan(2);
  await expect(page.locator('.tex:visible > mjx-container')).toHaveCount(n);
  await expect(page.locator('#MJX-SVG-styles')).toHaveCount(1);
  await expect(page.locator('#ssPlantBox .tex mjx-container')).toHaveText(
    '\\displaystyle \\dot{x} = Ax + Bu,\\quad y = Cx + Du',
  );
  const first = await page.evaluate(() => (globalThis as unknown as Win).typeset);
  // drawn again with the same formulas: nothing new typeset, the panels show them at once
  await page.evaluate(() => (globalThis as unknown as Win).update());
  await expect(page.locator('.tex:visible > mjx-container')).toHaveCount(n);
  expect(await page.evaluate(() => (globalThis as unknown as Win).typeset)).toBe(first);
});
