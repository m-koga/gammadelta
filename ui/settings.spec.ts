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

test('a plant entered as a state-space model or as transfer functions, its errors shown and not kept', async ({
  page,
}) => {
  await open(page);
  await pid(page);
  await card(page, 'plant');
  await page.selectOption('#plantSel', 'ss');
  await expect(page.locator('#enteredSs')).toBeVisible();
  await expect(page.locator('#enteredTf')).toBeHidden();
  await expect(page.locator('#enteredSize')).toHaveText('状態 2 個，入力 1 個，出力 1 個');
  // a third state in A alone: B is wrong, the plant of the settings unchanged
  await page.fill('#plantA', '[0 1 0; 0 0 1; -6 -11 -6]');
  await page.dispatchEvent('#plantA', 'change');
  await expect(page.locator('#plantB')).toHaveClass(/bad/);
  await expect(page.locator('#plantBErr')).toHaveText('B は 3 行（状態の数）でなければならない');
  expect(await page.evaluate(() => (globalThis as unknown as { S: { entered: { A: string } } }).S.entered.A)).toBe(
    '[0 1; -10 -2]',
  );
  // B and C of three states: the plant is kept and the results follow it
  await page.fill('#plantB', '[0; 0; 6]');
  await page.fill('#plantC', '[1 0 0]');
  await page.dispatchEvent('#plantC', 'change');
  await expect(page.locator('#enteredSize')).toHaveText('状態 3 個，入力 1 個，出力 1 個');
  await expect(page.locator('#plantBErr')).toBeEmpty();
  // a 2 × 2 matrix of transfer functions
  await page.selectOption('#plantSel', 'tf');
  await page.fill('#plantG', '[12.8/(16.7 s + 1), -18.9/(21 s + 1); 6.6/(10.9 s + 1), -19.4/(14.4 s + 1)]');
  await page.dispatchEvent('#plantG', 'change');
  await expect(page.locator('#enteredSize')).toHaveText('状態 4 個，入力 2 個，出力 2 個');
  await panel(page, 'tfplant');
  await expect(page.locator('#tfPlantBox th')).toHaveText(['G11(s) =', 'G12(s) =', 'G21(s) =', 'G22(s) =']);
  // an improper entry: its message
  await page.fill('#plantG', '(s^2 + 1)/(s + 1)');
  await page.dispatchEvent('#plantG', 'change');
  await expect(page.locator('#plantGErr')).toContainText('プロパー');
  // the parameter varied by factors is not offered for an entered plant
  await card(page, 'simulation');
  await expect(page.locator('#varyOn')).toBeHidden();
});

test('the reference, the disturbance and the noise: the time response and the block diagram follow them', async ({
  page,
}) => {
  await open(page);
  await pid(page);
  await panel(page, 'block');
  const plot = () => page.evaluate(() => (document.getElementById('stepPlot') as HTMLCanvasElement).toDataURL()),
    r = () =>
      page.evaluate(
        () => (globalThis as unknown as { lastResult: { step: { r: number[]; y: number[] } } }).lastResult.step,
      );
  await expect(page.locator('#panel-step h3')).toHaveText('出力の時間応答');
  const before = await plot();
  // the reference: its section opened by r in the block diagram
  await page.click('#blockBox [data-go="refKind"]');
  await expect(page.locator('#refCard')).toBeVisible();
  // a ramp of slope 2: r grows, the inputs of a sine hidden
  await page.selectOption('#refKind', 'ramp');
  await expect(page.locator('#refFreqRow')).toBeHidden();
  await type(page, 'refAmp', '2');
  await expect.poll(async () => (await r()).r.at(-1)).toBeGreaterThan(1.9);
  expect((await r()).r.at(-1)).toBeGreaterThan(1.9);
  expect(await plot()).not.toBe(before);
  // a sine: its frequency shown
  await page.selectOption('#refKind', 'sine');
  await expect(page.locator('#refFreqRow')).toBeVisible();
  // a disturbance, its own section of the menu System setup: at the input, then at the output, drawn in the block
  // diagram (not when its amplitude is 0)
  await card(page, 'disturbance');
  await expect(page.locator('#refCard')).toBeHidden();
  await expect(page.locator('#distBox')).toBeHidden();
  await page.selectOption('#distKind', 'step');
  await expect(page.locator('#distBox')).toBeVisible();
  await expect(page.locator('#blockBox [data-go="distKind"]')).toHaveCount(1);
  await page.selectOption('#distWhere', 'output');
  await expect(page.locator('#blockBox [data-go="distKind"]')).toHaveCount(1);
  await type(page, 'distAmp', '0');
  await expect(page.locator('#blockBox [data-go="distKind"]')).toHaveCount(0);
  await type(page, 'distAmp', '1');
  // the noise, its own section: a summing point on the feedback (none at 0); a value below 0 marked and not kept
  await card(page, 'noise');
  await expect(page.locator('#blockBox [data-go="noiseSd"]')).toHaveCount(0);
  await type(page, 'noiseSd', '-1');
  await expect(page.locator('#noiseSd')).toHaveClass(/bad/);
  await type(page, 'noiseSd', '0.05');
  await expect(page.locator('#blockBox [data-go="noiseSd"]')).toHaveCount(1);
  // n in the block diagram opens its section
  await card(page, 'plant');
  await page.click('#blockBox [data-go="noiseSd"]');
  await expect(page.locator('#noiseCard')).toBeVisible();
  // the step response of the design specifications is the same
  await type(page, 'noiseSd', '0');
  await card(page, 'disturbance');
  await page.selectOption('#distKind', 'none');
  await card(page, 'reference');
  await page.selectOption('#refKind', 'step');
  await type(page, 'refAmp', '1');
  await expect.poll(async () => (await r()).r.at(-1)).toBe(1);
  expect(await plot()).toBe(before);
});

test('a number is read as it is typed, and the arrows of the end time step by 0.1', async ({ page }) => {
  await open(page);
  await pid(page);
  // (the end time: in the panel Time response of the output)
  const end = () =>
    page.evaluate(() => (globalThis as unknown as { lastResult: { stepTimes: number[] } }).lastResult.stepTimes.at(-1));
  // typed, without Enter or leaving the input
  await page.click('#tEnd', { clickCount: 3 });
  await page.keyboard.type('4');
  await expect.poll(end).toBe(4);
  await page.keyboard.press('ArrowUp');
  await expect.poll(end).toBeCloseTo(4.1, 9);
  // the same end time in the panel Time response of the input
  await panel(page, 'input');
  await expect(page.locator('#tEndIn')).toHaveValue('4.1');
  await page.fill('#tEndIn', '2');
  await page.locator('#tEndIn').dispatchEvent('change');
  await expect.poll(end).toBe(2);
  await expect(page.locator('#tEnd')).toHaveValue('2');
  // a parameter of the plant too
  await card(page, 'plant');
  const k = page.locator('#plantParams input').first();
  await k.click({ clickCount: 3 });
  await page.keyboard.type('0.02');
  await expect
    .poll(() =>
      page.evaluate(() => (globalThis as unknown as { S: { p: { twoMotor: { JM: number } } } }).S.p.twoMotor.JM),
    )
    .toBe(0.02);
});

test('the time response of the input: every input, and the limit of |u| of the design specifications', async ({
  page,
}) => {
  await open(page);
  await pid(page);
  await panel(page, 'input');
  const cv = page.locator('#inputPlot');
  await expect(cv).toBeVisible();
  const img = () => cv.evaluate(c => (c as HTMLCanvasElement).toDataURL());
  const before = await img();
  // the limit of |u|: two dashed lines more
  await card(page, 'spec');
  await type(page, 'specU', '0.5');
  await expect.poll(img).not.toBe(before);
  // a 2 × 2 plant: u1 and u2
  await card(page, 'plant');
  await page.selectOption('#plantSel', 'distill');
  await expect
    .poll(() =>
      page.evaluate(
        () => (globalThis as unknown as { lastResult: { step: { us: number[][] } | null } }).lastResult.step?.us.length,
      ),
    )
    .toBe(2);
});

test('the actuator saturation: its section, the inputs limited, and its block in the block diagram', async ({
  page,
}) => {
  await open(page);
  await pid(page);
  await panel(page, 'block');
  await expect(page.locator('#blockBox [data-go="satOn"]')).toHaveCount(0);
  await card(page, 'saturation');
  await expect(page.locator('#satMaxRow')).toBeHidden();
  await page.check('#satOn');
  await expect(page.locator('#satMaxRow')).toBeVisible();
  await type(page, 'satMax', '0.02');
  await expect(page.locator('#blockBox [data-go="satOn"]')).toHaveCount(1);
  const peak = () =>
    page.evaluate(() => (globalThis as unknown as { lastResult: { step: { uPeak: number } } }).lastResult.step.uPeak);
  await expect.poll(peak).toBeLessThanOrEqual(0.02 + 1e-12);
  // the block opens the section
  await card(page, 'plant');
  await page.click('#blockBox [data-go="satOn"]');
  await expect(page.locator('#satCard')).toBeVisible();
  await page.uncheck('#satOn');
  await expect.poll(peak).toBeGreaterThan(0.02);
});

test('the states of a physical model and its initial state: listed, written into the settings, seen in the response', async ({
  page,
}) => {
  await open(page);
  await pid(page);
  await card(page, 'plant');
  await expect(page.locator('#plantStates table.states tr')).toHaveCount(3);
  const x1 = page.locator('#plantStates input[data-key="x1"]');
  await x1.fill('2');
  await x1.dispatchEvent('change');
  await expect.poll(async () => (await S(page)).x0.twoMotor.x1).toBe(2);
  await expect
    .poll(() =>
      page.evaluate(() => (globalThis as unknown as { lastResult: { step: { y: number[] } } }).lastResult.step.y[0]),
    )
    .toBeCloseTo(2, 6);
  // no reference: the zero-input response alone, without the amplitude
  await card(page, 'reference');
  await page.selectOption('#refKind', 'none');
  await expect(page.locator('#refAmpRow')).toBeHidden();
  await expect
    .poll(() =>
      page.evaluate(() =>
        (globalThis as unknown as { lastResult: { step: { y: number[] } } }).lastResult.step.y.at(-1),
      ),
    )
    .toBeLessThan(1);
  await card(page, 'plant');
  // another plant: the initial state of its state-space model, without the table of states
  await page.selectOption('#plantSel', 'ss');
  await expect(page.locator('#plantStates table.states')).toHaveCount(0);
  await expect(page.locator('#plantStates input')).toHaveCount(2);
});

test('the uncertain parameters: the structure of Δ, the parameter plane and μ with the worst combination', async ({
  page,
}) => {
  await open(page);
  await card(page, 'params');
  const jl = page.locator('#uparRows input[data-key="JL"]');
  await expect(jl).toHaveValue('5');
  await jl.fill('20');
  await jl.press('Enter');
  await expect.poll(async () => (await S(page)).upar.pct.twoMotor.JL).toBe(20);
  for (const id of ['ulft', 'uplane', 'mu']) await panel(page, id);
  await expect(page.locator('#ulftInfo')).toContainText('0.02 ± 0.004');
  // the plane: its parameters from the uncertain ones, J_L and k first
  await expect(page.locator('#uplaneX')).toHaveValue('JL');
  await expect(page.locator('#uplaneY')).toHaveValue('k');
  await page.selectOption('#uplaneY', 'c');
  await expect.poll(async () => (await S(page)).upar.y).toBe('c');
  // μ after the page is drawn, with the margin of the parameters
  await expect(page.locator('#muInfo')).toContainText('k_m', { timeout: 20000 });
  await expect(page.locator('#muInfo tr')).toHaveCount(13);
  await expect(page.locator('#muInfo')).toContainText(/Largest overshoot in the box|箱の中の最大の行き過ぎ量/);
  // a plant with no uncertain model: a note in the card and in the panels
  await page.click('#sysMenuBtn');
  await page.click('#sysMenuList [data-card="plant"]');
  await page.selectOption('#plantSel', 'upole');
  await card(page, 'params');
  await expect(page.locator('#uparRows input')).toHaveCount(0);
  await expect(page.locator('#uparRows .note')).toHaveCount(1);
  await expect(page.locator('#ulftInfo .note')).toHaveCount(1);
});

test('robust performance with μ, and D–K iteration one step at a time and to the end', async ({ page }) => {
  await open(page);
  await card(page, 'plant');
  await page.selectOption('#plantSel', 'lag');
  for (const id of ['mu', 'dk']) await panel(page, id);
  await page.check('#muRp');
  await expect.poll(async () => (await S(page)).upar.rp).toBe(true);
  await expect(page.locator('#muInfo tr')).toHaveCount(15, { timeout: 20000 });
  // D–K: its settings, one iteration, then the rest
  await page.selectOption('#dkOrder', '1');
  await page.fill('#dkIter', '2');
  await page.press('#dkIter', 'Enter');
  await expect.poll(async () => (await S(page)).upar.dk.iter).toBe(2);
  await page.click('#dkNext');
  await expect(page.locator('#dkInfo table tr')).toHaveCount(2, { timeout: 30000 });
  await page.click('#dkAll');
  await expect(page.locator('#dkInfo table tr')).toHaveCount(3, { timeout: 30000 });
  await expect(page.locator('#dkInfo td', { hasText: '★' })).toHaveCount(1);
});

test('the panel Linear matrix inequalities: the Schur complement, the Lyapunov inequality and an error', async ({
  page,
}) => {
  await open(page);
  await panel(page, 'lmi');
  await expect(page.locator('#lmiInfo td', { hasText: '(1, 1)' })).toHaveCount(1);
  await page.selectOption('#lmiEx', 'lyap');
  await expect.poll(async () => (await S(page)).lmi.range).toEqual([0, 5, -0.5, 1.5]);
  await expect(page.locator('#lmiInfo tr')).toHaveCount(11);
  await page.fill('#lmiA', '[0 1; 2 -1]');
  await page.press('#lmiA', 'Enter');
  await page.locator('#lmiA').blur();
  await expect.poll(async () => (await S(page)).lmi.A).toBe('[0 1; 2 -1]');
  await expect(page.locator('#lmiInfo td', { hasText: '0 / ' })).toHaveCount(1);
  await page.fill('#lmiA', '[1 2 3]');
  await page.locator('#lmiA').blur();
  await expect(page.locator('#lmiInfo tr')).toHaveCount(0);
  await page.fill('#lmiC1', '2');
  await page.press('#lmiC1', 'Enter');
  await expect.poll(async () => (await S(page)).lmi.c[0]).toBe(2);
});

test('the panel Analysis with LMIs: the norms, the scalings of the box and the parameter-dependent test', async ({
  page,
}) => {
  const sc = { format: 1, plant: 'msd', ctrl: 'pid', pid: { kp: 0.2, ki: 1, kd: 0, tau: 0.001 }, panels: ['lmian'] };
  await open(page, '#s=' + Buffer.from(JSON.stringify(sc)).toString('base64url'));
  const rows = page.locator('#lmianInfo tr');
  await expect(rows).toHaveCount(12, { timeout: 30000 });
  // the H∞ norm by the bounded real lemma equals that of the Hamiltonian bisection; not quadratically stable
  await expect(rows.nth(3)).toContainText('1.618');
  await expect(rows.nth(7).locator('td.err')).toHaveCount(1);
  await page.click('#lmianPd');
  // stable with a parameter-dependent X, and the bisection of k_P ends
  await expect(rows.nth(9).locator('td.ok')).toHaveCount(1, { timeout: 60000 });
  await expect.poll(async () => (await rows.nth(10).textContent())!.includes('…'), { timeout: 60000 }).toBe(false);
  await page.selectOption('#lmianSys', 'S');
  await expect.poll(async () => (await S(page)).lmian.sys).toBe('S');
  await expect(rows.nth(5)).toContainText('D ≠ 0', { timeout: 30000 });
});

test('the panel Design with LMIs: the state feedback, the region of the poles and the robust design', async ({
  page,
}) => {
  const sc = { format: 1, plant: 'twoMotor', panels: ['lmides'] };
  await open(page, '#s=' + Buffer.from(JSON.stringify(sc)).toString('base64url'));
  const rows = page.locator('#ldInfo tr');
  await expect(rows).toHaveCount(11, { timeout: 60000 });
  await page.fill('#ldZeta', '0.5');
  await page.press('#ldZeta', 'Enter');
  await page.check('#ldRobust');
  await expect.poll(async () => (await S(page)).lmides).toMatchObject({ zeta: 0.5, robust: true });
  await expect(rows.nth(7).locator('td.ok')).toHaveCount(1, { timeout: 30000 });
});

test('the panel H2 control and the Kalman filter: the filter, the LQG loop and the separation of the poles', async ({
  page,
}) => {
  const sc = { format: 1, plant: 'twoMotor', panels: ['h2kf'] };
  await open(page, '#s=' + Buffer.from(JSON.stringify(sc)).toString('base64url'));
  const rows = page.locator('#h2Info tr');
  await expect(rows).toHaveCount(9);
  await expect(rows.nth(8).locator('td.ok')).toHaveCount(1);
  await expect(page.locator('#h2State option')).toHaveCount(3);
  await page.fill('#h2V', '1');
  await page.press('#h2V', 'Enter');
  await page.selectOption('#h2Loop', 'lqg');
  await page.selectOption('#h2State', '0');
  await expect.poll(async () => (await S(page)).h2kf).toMatchObject({ V: 1, loop: 'lqg', state: 0 });
  await page.selectOption('#plantSel', 'lag');
  await expect(page.locator('#h2State option')).toHaveCount(1);
});

test('the panel LQG and loop transfer recovery: the margins of the LQR and LQG loops and the margins k_m', async ({
  page,
}) => {
  const sc = { format: 1, plant: 'twoLoad', panels: ['lqg'] };
  await open(page, '#s=' + Buffer.from(JSON.stringify(sc)).toString('base64url'));
  const rows = page.locator('#lqgInfo tr');
  await expect(rows).toHaveCount(6);
  await expect(rows.nth(2).locator('td').last()).not.toHaveText(/…|computing/, { timeout: 30000 });
  await page.fill('#lqgQ', '0, 10000');
  await page.locator('#lqgQ').dispatchEvent('change');
  await expect.poll(async () => (await S(page)).lqg.q, { timeout: 30000 }).toEqual([0, 10000]);
  await expect(rows).toHaveCount(5, { timeout: 30000 });
  await page.fill('#lqgQ', 'x');
  await page.locator('#lqgQ').dispatchEvent('change');
  await expect(page.locator('#lqgQ')).toHaveClass(/bad/);
});

test('the panel Gain scheduling and LPV: the bounds of the fixed and LPV gains and a parameter that changes B', async ({
  page,
}) => {
  const sc = { format: 1, plant: 'twoMotor', panels: ['lpv'] };
  await open(page, '#s=' + Buffer.from(JSON.stringify(sc)).toString('base64url'));
  const rows = page.locator('#lpvInfo tr');
  await expect(rows).toHaveCount(9, { timeout: 30000 });
  await expect(page.locator('#lpvKey option')).toHaveCount(6);
  await expect(page.locator('#lpvW option')).toHaveCount(4);
  await page.selectOption('#lpvKey', 'JM');
  await expect(rows).toHaveCount(0, { timeout: 30000 });
  await page.selectOption('#lpvKey', 'k');
  await page.fill('#lpvT', '5');
  await page.press('#lpvT', 'Enter');
  await expect.poll(async () => (await S(page)).lpv, { timeout: 30000 }).toMatchObject({ key: 'k', period: 5 });
  await expect(rows).toHaveCount(9, { timeout: 30000 });
});

test('the panel Controller reduction: a row for each order, and the method of the coprime factors', async ({
  page,
}) => {
  const sc = { format: 1, plant: 'twoMotor', panels: ['kred'] };
  await open(page, '#s=' + Buffer.from(JSON.stringify(sc)).toString('base64url'));
  const rows = page.locator('#kredInfo table.variants tr');
  await expect(rows).toHaveCount(5, { timeout: 30000 });
  await expect(page.locator('#kredMethod option')).toHaveCount(4);
  await page.selectOption('#kredMethod', 'coprime');
  await expect.poll(async () => (await S(page)).kred, { timeout: 30000 }).toMatchObject({ method: 'coprime' });
  await expect(page.locator('#kredInfo table.variants th').nth(3)).toContainText('Ñ', { timeout: 30000 });
  await page.selectOption('#kredSource', 'dk');
  await expect(page.locator('#kredInfo')).toBeEmpty({ timeout: 30000 });
});

test('the panel Sampled-data control: the three controllers and the continuous loop', async ({ page }) => {
  test.setTimeout(120000);
  const sc = { format: 1, plant: 'twoMotor', panels: ['sdata'] };
  await open(page, '#s=' + Buffer.from(JSON.stringify(sc)).toString('base64url'));
  const rows = page.locator('#sdInfo table.variants tr');
  await expect(rows).toHaveCount(0);
  await page.click('#sdRun');
  await expect(rows).toHaveCount(5, { timeout: 30000 });
  // the sampled-data design: its sampled-data norm once computed
  await expect(rows.nth(3).locator('td').nth(2)).toHaveText(/\d/, { timeout: 90000 });
  await page.fill('#sdN', '2');
  await page.press('#sdN', 'Enter');
  await expect.poll(async () => (await S(page)).sdata, { timeout: 30000 }).toMatchObject({ N: 2 });
});

test('the panel Comparison of the robust designs: nothing before Run the designs, then the designs one at a time', async ({
  page,
}) => {
  test.setTimeout(180000);
  const sc = { format: 1, plant: 'twoMotor', ctrl: 'mixsyn', card: 'params', panels: ['robcomp'] };
  await open(page, '#s=' + Buffer.from(JSON.stringify(sc)).toString('base64url'));
  const rows = page.locator('#rcInfo table.variants tr');
  await expect(rows).toHaveCount(0);
  await page.click('#rcRun');
  await expect(rows).toHaveCount(6, { timeout: 30000 });
  // the mixed-sensitivity design: its order once made
  await expect(rows.nth(1).locator('td').nth(1)).toHaveText(/^\d+$/, { timeout: 150000 });
});

test('the heavy computations run in workers, and their button stops them: μ, then the comparison of the designs', async ({
  page,
}) => {
  test.setTimeout(120000);
  const workers = () => page.evaluate(() => (globalThis as unknown as { workerCount: () => number }).workerCount());
  const sc = { format: 1, plant: 'twoMotor', ctrl: 'mixsyn', panels: ['mu', 'robcomp'] };
  await open(page, '#s=' + Buffer.from(JSON.stringify(sc)).toString('base64url'));
  // μ: stopped at once, then computed again (in its worker)
  await page.click('#muInfo .work-stop');
  await expect(page.locator('#muInfo .work-again')).toHaveCount(1);
  await page.click('#muInfo .work-again');
  await expect(page.locator('#muInfo')).toContainText('k_m', { timeout: 30000 });
  expect(await workers()).toBeGreaterThan(0);
  // the comparison: stopped while it makes the designs, then it goes on
  await page.click('#rcRun');
  await page.click('#rcInfo .work-stop', { timeout: 30000 });
  await expect(page.locator('#rcInfo .work-again')).toHaveCount(1);
  await expect(page.locator('#rcInfo p.note')).toHaveCount(0);
  await page.click('#rcInfo .work-again');
  await expect(page.locator('#rcInfo p.note')).toContainText('1 ', { timeout: 60000 });
});

test('D–K iteration stopped during an iteration starts again; without workers the page computes on its own', async ({
  page,
}) => {
  test.setTimeout(120000);
  const sc = { format: 1, plant: 'lag', panels: ['dk', 'mu'], upar: { dk: { order: 1, iter: 2 } } };
  const link = '#s=' + Buffer.from(JSON.stringify(sc)).toString('base64url');
  await open(page, link);
  await page.click('#dkAll');
  await page.click('#dkInfo .work-stop', { timeout: 30000 });
  await expect(page.locator('#dkInfo .work-stop')).toHaveCount(0);
  // stopped after the first iteration: its record kept, with a note
  await page.click('#dkAll');
  await expect(page.locator('#dkInfo table tr')).toHaveCount(2, { timeout: 60000 });
  await page.click('#dkInfo .work-stop', { timeout: 30000 });
  await expect(page.locator('#dkInfo p.note')).toHaveCount(2);
  await page.click('#dkNext');
  await expect(page.locator('#dkInfo table tr')).toHaveCount(2, { timeout: 60000 });
  // the same page with no Web Workers: μ and D–K computed by the page itself
  await page.addInitScript(() => delete (globalThis as { Worker?: unknown }).Worker);
  await page.reload();
  await expect(page.locator('#muInfo')).toContainText('k_m', { timeout: 30000 });
  await page.click('#dkNext');
  await expect(page.locator('#dkInfo table tr')).toHaveCount(2, { timeout: 60000 });
  expect(await page.evaluate(() => (globalThis as unknown as { workerCount: () => number }).workerCount())).toBe(0);
});

test('the workers when the page cannot use them: a data URL, a worker that does not start, data that cannot be sent', async ({
  page,
}) => {
  test.setTimeout(120000);
  const sc = { format: 1, plant: 'msd', ctrl: 'pid', panels: ['mu', 'lqg'], upar: { pct: { msd: { m: 15, k: 20 } } } };
  const link = '#s=' + Buffer.from(JSON.stringify(sc)).toString('base64url');
  type G = { workerCount: () => number; work: (...a: unknown[]) => Promise<unknown>; S: unknown };
  // no blob URL: the worker from a data URL; the margins k_m of LQG shown when computed
  await page.addInitScript(() => {
    URL.createObjectURL = () => {
      throw new Error('no blob URL');
    };
  });
  await open(page, link);
  await expect(page.locator('#muInfo')).toContainText('k_m', { timeout: 30000 });
  await expect(page.locator('#lqgInfo')).not.toContainText(/computing|計算中/, { timeout: 30000 });
  expect(await page.evaluate(() => (globalThis as unknown as G).workerCount())).toBeGreaterThan(0);
  // data that cannot be sent (a function): computed on the page; an error of the page's computation is reported
  const v = await page.evaluate(() => {
    const g = globalThis as unknown as G;
    return g.work('t', 'paramMargins', g.S, [], () => 0);
  });
  expect(v).toEqual([]);
  const failed = await page.evaluate(() =>
    (globalThis as unknown as G).work('t', 'lmiPd', null, 1, () => 0).catch(e => String(e)),
  );
  expect(failed).toMatch(/Error/);
  // a worker that fails before it is ready: the page computes on its own from then on
  await page.addInitScript(() => {
    class Failing {
      onerror: ((e: { preventDefault(): void }) => void) | null = null;
      onmessage: unknown = null;
      constructor() {
        setTimeout(() => this.onerror?.({ preventDefault() {} }), 10);
      }
      postMessage() {}
      terminate() {}
    }
    (globalThis as unknown as { Worker: unknown }).Worker = Failing;
  });
  await page.reload();
  await expect(page.locator('#muInfo')).toContainText('k_m', { timeout: 30000 });
  expect(await page.evaluate(() => (globalThis as unknown as G).workerCount())).toBe(0);
});

test('the sweep of the period stopped; reduction without uncertain parameters; a plant of two loops in Design with LMIs', async ({
  page,
}) => {
  test.setTimeout(180000);
  const sd = {
    format: 1,
    plant: 'lag',
    ctrl: 'mixsyn',
    panels: ['sdata'],
    sdata: { h: 0.1, N: 1, wr: 10, sweep: true },
  };
  await open(page, '#s=' + Buffer.from(JSON.stringify(sd)).toString('base64url'));
  await page.click('#sdRun');
  await expect(page.locator('#sdInfo p.note')).toBeVisible({ timeout: 150000 });
  await page.click('#sdInfo .work-stop');
  await expect(page.locator('#sdInfo .work-again')).toHaveCount(1);
  await page.click('#sdInfo .work-again');
  await expect(page.locator('#sdInfo .work-stop')).toHaveCount(1);
  const kr = { format: 1, plant: 'upole', ctrl: 'mixsyn', panels: ['kred', 'lmides'] };
  await open(page, '#s=' + Buffer.from(JSON.stringify(kr)).toString('base64url'));
  await expect(page.locator('#kredInfo table.variants tr').first()).toBeVisible();
  await expect(page.locator('#kredInfo th', { hasText: 'μ' })).toHaveCount(0);
  const ft = { format: 1, plant: 'fourtank', ctrl: 'mixsyn', panels: ['lmides'] };
  await open(page, '#s=' + Buffer.from(JSON.stringify(ft)).toString('base64url'));
  await expect(page.locator('#ldInfo tr')).toHaveCount(0, { timeout: 30000 });
});
