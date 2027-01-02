// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Browser tests of the page: the settings and their results in every panel (the common setup in ui/fixtures.ts)
import { card, expect, panel, PAGE, result, test } from './fixtures.ts';

test('opens with the H∞ design of the two-inertia system', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#results td.v').first()).toHaveText('安定');
  await expect(page.locator('#ver')).toHaveText(/^v\d+\.\d+\.\d+$/);
  expect(await result(page)).not.toBeNull();
  // every panel has its view (408-panel-views.ts)
  expect(await page.evaluate(() => (globalThis as unknown as { missingViews: () => string[] }).missingViews())).toEqual(
    [],
  );
});

test('a change of the settings changes the results and is kept', async ({ page }) => {
  await page.goto(PAGE);
  await card(page, 'controller');
  await page.selectOption('#ctrlSel', 'pid');
  await expect(page.locator('#pidParams')).toBeVisible();
  await page.locator('#pidParams input[data-key="kp"]').fill('0.2');
  await page.locator('#pidParams input[data-key="kp"]').dispatchEvent('change');
  expect(await page.evaluate(() => (globalThis as unknown as { S: { pid: { kp: number } } }).S.pid.kp)).toBe(0.2);
  await page.reload();
  await expect(page.locator('#ctrlSel')).toHaveValue('pid');
  // an invalid value is marked and not used
  await card(page, 'plant');
  await page.locator('#plantParams input[data-key="JM"]').fill('-1');
  await page.locator('#plantParams input[data-key="JM"]').dispatchEvent('change');
  await expect(page.locator('#plantParams input[data-key="JM"]')).toHaveClass(/bad/);
});

test('the language, the panels and the change log', async ({ page }) => {
  await page.goto(PAGE);
  await page.selectOption('#langSel', 'en');
  await expect(page.locator('#panel-sens h3')).toHaveText(
    'Bode diagram of the sensitivity and complementary sensitivity',
  );
  await expect(page.locator('#panel-nyquist h3')).toHaveText('Nyquist plot');
  await expect(page.locator('#panel-nyquist')).toBeHidden();
  await panel(page, 'nyquist');
  await expect(page.locator('#panel-nyquist')).toBeVisible();
  await page.click('#plotMenuBtn');
  await page.locator('#plotMenuList [data-panel="loop"]').click();
  await expect(page.locator('#panel-loop')).toBeHidden();
  await page.keyboard.press('Escape');
  await page.locator('#panel-step .pclose').click();
  await expect(page.locator('#panel-step')).toBeHidden();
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
  await card(page, 'simulation');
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
  await panel(page, 'norms');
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
  await card(page, 'uncertainty');
  await page.locator('#uncOn').check();
  await expect(page.locator('#robustInfo td').first()).toHaveText('公称の制御対象の閉ループ');
  await expect(page.locator('#khInfo td.v').nth(4)).toHaveText('はい');
  // bounds of different lengths are marked and not used
  await card(page, 'interval');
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
  await card(page, 'uncertainty');
  await expect(page.locator('#uncBox')).toBeHidden();
  await page.locator('#uncOn').check();
  await expect(page.locator('#uncKey0')).toHaveValue('JL');
  await page.click('#uncFit');
  await expect(page.locator('#uncInfo td.v').nth(1)).toHaveText('はい');
});

test('the controller of loop shaping', async ({ page }) => {
  await page.goto(PAGE);
  await card(page, 'controller');
  await expect(page.locator('#shapeBox')).toBeHidden();
  await page.selectOption('#ctrlSel', 'shape');
  await expect(page.locator('#shapeBox')).toBeVisible();
  await expect(page.locator('#pidParams')).toBeHidden();
  await page.locator('#shapeParams input[data-key="wn"]').fill('38.73');
  await page.locator('#shapeParams input[data-key="wn"]').dispatchEvent('change');
  expect(await page.evaluate(() => (globalThis as unknown as { S: { shape: { wn: number } } }).S.shape.wn)).toBe(38.73);
});

test('the card Controller: a tab for each transfer function, its box with its formula before its parameters', async ({
  page,
}) => {
  await page.goto(PAGE);
  await card(page, 'controller');
  // mixed sensitivity (the start-up kind): the three weights, the H∞ design with γ / γ_opt and the prefilter
  const tabs = page.locator('#ctrlTabs .ctrl-tab'),
    shown = page.locator('#ctrlCard .ctrl-box:visible > h4');
  await expect(tabs).toHaveText(['W_S(s)', 'W_T(s)', 'W_u', 'γ', 'F(s)']);
  await expect(shown).toHaveText(['感度関数の重み W_S(s)']);
  await expect(page.locator('#wsParams').locator('xpath=..').locator('.formula')).toHaveText(
    'W_S(s) = ω_B/(M s + A ω_B)',
  );
  await expect(page.locator('#wsParams input')).toHaveCount(3);
  await tabs.nth(1).click();
  await expect(shown).toHaveText(['相補感度関数の重み W_T(s)']);
  await expect(page.locator('#wtParams input')).toHaveCount(3);
  // the arrow keys move between the tabs
  await page.keyboard.press('ArrowRight');
  await expect(shown).toHaveText(['操作量の重み W_u']);
  await expect(tabs.nth(2)).toBeFocused();
  // a change of a value keeps the tab
  await page.locator('#wuParams input').fill('0.02');
  await page.locator('#wuParams input').dispatchEvent('change');
  await expect(shown).toHaveText(['操作量の重み W_u']);
  // H∞ loop shaping: the shaping weight W₁(s) first (a new kind shows its first tab), then γ / γ_min, then the
  // weights for the evaluation, with the note that they only evaluate the performance
  await page.selectOption('#ctrlSel', 'hinfls');
  await expect(tabs).toHaveText(['W₁(s)', 'γ', 'W_S(s)', 'W_T(s)', 'W_u', 'F(s)']);
  await expect(shown).toHaveText(['整形の重み W₁(s)']);
  await expect(page.locator('#pidWeightNote')).toBeHidden();
  await tabs.nth(4).click();
  await expect(page.locator('#pidWeightNote')).toBeVisible();
  await tabs.first().click();
  await expect(page.locator('#shapeFormula')).toContainText('W₁(s) = k · (s + ω_I)/s');
  await expect(page.locator('#pidWeightNote')).toBeHidden();
  await tabs.nth(1).click();
  await expect(page.locator('#gammaLabel')).toHaveText('γ / γ_min');
  // the decoupler: the PID of each loop and K = G(0)⁻¹ C; no γ
  await page.selectOption('#ctrlSel', 'decouple');
  await expect(tabs).toHaveText(['C(s)', 'W_S(s)', 'W_T(s)', 'W_u', 'F(s)']);
  await expect(page.locator('#pidTitle')).toHaveText('各ループの PID C(s)');
  await expect(page.locator('#pidFormula')).toHaveText('K(s) = G(0)⁻¹ C(s),  C(s) = K_P + K_I/s + K_D s/(τ s + 1)');
});

test('the panel of the H∞ design', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#hinfInfo td').first()).toHaveText('γ_opt');
  await card(page, 'controller');
  await page.click('#ctrlTabs [data-tab="hinf"]');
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
  await card(page, 'controller');
  await page.click('#ctrlTabs [data-tab="wt"]');
  const mt = page.locator('#wtParams input[data-key="MT"]');
  await mt.fill('10');
  await mt.dispatchEvent('change');
  await expect(page.locator('#mixInfo tr', { hasText: '最も大きい項' }).locator('td.v')).toHaveText('|W_S S|');
});

test('H∞ loop shaping and the comparison of designs', async ({ page }) => {
  await page.goto(PAGE);
  await card(page, 'controller');
  await page.locator('#ctrlSel').selectOption('hinfls');
  await panel(page, 'hls');
  await panel(page, 'compare');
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
  await card(page, 'controller');
  await page.locator('#ctrlSel').selectOption('hinfls');
  await panel(page, 'red');
  await page.locator('#redOrder').fill('2');
  await page.locator('#redOrder').dispatchEvent('change');
  await expect(page.locator('#redInfo tr', { hasText: '次数：元 → 残す' }).locator('td.v')).toHaveText(/→ 2/);
  await panel(page, 'disc');
  await page.locator('#discTs').fill('0.01');
  await page.locator('#discTs').dispatchEvent('change');
  await expect(page.locator('#discInfo pre.update-eq')).toContainText('x[k+1]');
  await expect(page.locator('#discInfo p.note')).toContainText('2 次');
});

test('the design task: start, then the reference design meets it', async ({ page }) => {
  await page.goto(PAGE);
  // the panel is not shown by default: the menu Exercises starts the task and shows it at the top
  await expect(page.locator('#panel-task')).toBeHidden();
  await page.click('#designMenuBtn');
  await page.click('#designMenuList [data-task="twoinertia"]');
  await expect(page.locator('#panel-task')).toBeVisible();
  await expect(page.locator('#taskKind')).toHaveValue('twoinertia');
  expect(await page.evaluate(() => document.querySelector('#panels .prow')?.firstElementChild?.id)).toBe('panel-task');
  await expect(page.locator('#taskInfo .task-verdict.err')).toBeVisible();
  await page.locator('#taskRef').click();
  await expect(page.locator('#taskInfo .task-verdict.ok')).toBeVisible();
  // no task chosen: none is set
  await page.selectOption('#taskKind', 'none');
  await page.click('#taskStart');
  await expect
    .poll(() => page.evaluate(() => (globalThis as unknown as { S: { task: { kind: string } } }).S.task.kind))
    .toBe('none');
});

test('a self-check exercise: checked, its answer and steps shown, then tried in the simulator', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#panel-quiz')).toBeHidden();
  await page.click('#designMenuBtn');
  await page.click('#designMenuList [data-quiz="norm1"]');
  await expect(page.locator('#panel-quiz')).toBeVisible();
  expect(await page.evaluate(() => document.querySelector('#panels .prow')?.firstElementChild?.id)).toBe('panel-quiz');
  // only the panel of the exercise is open
  await expect(page.locator('#panel-step')).toBeHidden();
  await expect(page.locator('#panel-block')).toBeHidden();
  await expect(page.locator('#quizInputs input')).toHaveCount(2);
  // a wrong entry, then the answer and the steps
  await page.locator('#quizIn0').fill('123456');
  await page.click('#quizCheck');
  await expect(page.locator('#quizOut .err')).toHaveCount(2);
  await page.click('#quizShow');
  await expect(page.locator('#quizOut')).toContainText('‖G‖∞');
  await page.click('#quizStepsBtn');
  await expect(page.locator('#quizSteps li')).toHaveCount(1);
  // another number, another problem; choosing a design task ends the exercise
  const first = await page.locator('#quizData').textContent();
  await page.locator('#quizN').fill('2');
  await page.locator('#quizN').dispatchEvent('change');
  await expect(page.locator('#quizData')).not.toHaveText(first!);
  await page.click('#quizUse');
  await expect(page.locator('#panel-norms')).toBeVisible();
  await expect(page.locator('#panel-results')).toBeHidden();
  await page.click('#designMenuBtn');
  await page.click('#designMenuList [data-task="twoinertia"]');
  await expect(page.locator('#panel-quiz')).toBeHidden();
  await expect(page.locator('#panel-task')).toBeVisible();
  // the panels of the task only
  await expect(page.locator('#panel-specs')).toBeVisible();
  await expect(page.locator('#panel-norms')).toBeHidden();
});

test('the design specifications', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#specInfo')).toContainText('カード「設計仕様」');
  await card(page, 'spec');
  await page.locator('#specOs').fill('20');
  await page.locator('#specOs').dispatchEvent('change');
  await expect(page.locator('#specInfo table.variants tr')).toHaveCount(2);
  await page.locator('#specNp').check();
  await expect(page.locator('#specInfo table.variants tr')).toHaveCount(3);
});

test('gain errors and the decoupler', async ({ page }) => {
  await page.goto(PAGE);
  await page.selectOption('#plantSel', 'distill');
  await card(page, 'controller');
  await page.selectOption('#ctrlSel', 'decouple');
  await expect(page.locator('#pidParams')).toBeVisible();
  await expect(page.locator('#normInfo')).toContainText('相対ゲイン配列');
  await expect(page.locator('#gerrBox')).toBeHidden();
  await card(page, 'simulation');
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
  await card(page, 'uncertainty');
  await page.locator('#uncOn').check();
  await expect(page.locator('#panel-block [data-go="uncOn"]').first()).toBeAttached();
  // a part in another section of the settings: that section shown, the input focused
  await page.locator('#panel-block [data-go="plantSel"]').click();
  await expect(page.locator('#plantSel')).toBeFocused();
  await expect(page.locator('#uncCard')).toBeHidden();
  // the generalized plant
  await page.selectOption('#blockMode', 'plant');
  await expect(page.locator('#panel-block svg')).toContainText('一般化プラント P');
  await page.selectOption('#blockMode', 'loop');
  await expect(page.locator('#panel-block svg')).not.toContainText('一般化プラント P');
});

test('the state-space models of the plant and of the generalized plant', async ({ page }) => {
  await page.goto(PAGE);
  await panel(page, 'ssplant');
  await panel(page, 'ssgen');
  const plant = page.locator('#ssPlantBox table.ssm'),
    gen = page.locator('#ssGenBox table.ssm');
  // the two-inertia system: three states, one input and one output
  await expect(plant.locator('tr')).toHaveCount(1 + 3 + 1);
  await expect(page.locator('#ssGenBox')).toContainText('混合感度');
  await expect(gen.locator('th.rh')).toContainText(['d/dt xG', 'z₁ = WS e', 'y = e']);
  // H∞ loop shaping: the plant of the normalized coprime factors of the shaped plant
  await card(page, 'controller');
  await page.selectOption('#ctrlSel', 'hinfls');
  await expect(page.locator('#ssGenBox')).toContainText('正規化既約分解');
  await expect(gen.locator('th.rh').last()).toHaveText('e = −ys');
});

test('the transfer function of the plant, the state-space model and the transfer function of the controller', async ({
  page,
}) => {
  await page.goto(PAGE);
  for (const id of ['tfplant', 'ssctrl', 'tfctrl']) await panel(page, id);
  // the two-inertia system: one entry, a fraction of degree 2 over 3
  await expect(page.locator('#tfPlantBox th')).toHaveText(['G(s) =']);
  await expect(page.locator('#tfPlantBox .frac > span').last()).toContainText('s3 + 3.3 s2');
  await expect(page.locator('#ssCtrlBox table.ssm')).toBeVisible();
  await expect(page.locator('#tfCtrlBox th')).toHaveText(['K(s) =']);
  // a 2 × 2 plant with the PID controller: four entries, the PI terms on the diagonal
  await card(page, 'plant');
  await page.selectOption('#plantSel', 'fourtank');
  await card(page, 'controller');
  await page.selectOption('#ctrlSel', 'pid');
  await expect(page.locator('#tfPlantBox th')).toHaveText(['G11(s) =', 'G12(s) =', 'G21(s) =', 'G22(s) =']);
  await expect(page.locator('#tfCtrlBox td:not(.pz)').nth(1)).toHaveText('0');
});

test('the transfer functions of S and T: one entry each for a single loop, four each for a 2 × 2 plant', async ({
  page,
}) => {
  await page.goto(PAGE);
  await panel(page, 'tfst');
  const names = page.locator('#tfSTBox th');
  await expect(names).toHaveText(['S(s) =', 'T(s) =']);
  // the PID controller on the lag: S has the zero of the integrator at 0
  await card(page, 'plant');
  await page.selectOption('#plantSel', 'lag');
  await card(page, 'controller');
  await page.selectOption('#ctrlSel', 'pid');
  await expect(page.locator('#tfSTBox td.pz').first()).toContainText(/零点: .*\b0\b/);
  await card(page, 'plant');
  await page.selectOption('#plantSel', 'distill');
  await expect(names).toHaveText([
    'S11(s) =',
    'S12(s) =',
    'S21(s) =',
    'S22(s) =',
    'T11(s) =',
    'T12(s) =',
    'T21(s) =',
    'T22(s) =',
  ]);
});

test('the transfer functions of the weights: W_S, W_T, W_u, and W_I and W₁ when they are used', async ({ page }) => {
  await page.goto(PAGE);
  await panel(page, 'tfweights');
  const names = page.locator('#tfWeightsBox th');
  await expect(names).toHaveText(['WS(s) =', 'WT(s) =', 'Wu(s) =']);
  await expect(page.locator('#tfWeightsBox')).toContainText('混合感度の H∞ 制御器を設計する');
  // the set of plants on: W_I; the H∞ loop shaping: the shaping weight W₁
  await card(page, 'uncertainty');
  await page.check('#uncOn');
  await card(page, 'controller');
  await page.selectOption('#ctrlSel', 'hinfls');
  await expect(names).toHaveText(['WS(s) =', 'WT(s) =', 'Wu(s) =', 'WI(s) =', 'W1(s) =']);
  await expect(page.locator('#tfWeightsBox')).toContainText('性能を評価する');
});

test('the layout: the settings panel folded and widened, a panel moved, the layout reset', async ({ page }) => {
  await page.goto(PAGE);
  await page.click('#sideHide');
  await expect(page.locator('#settings')).toBeHidden();
  await page.click('#sideOpen');
  await expect(page.locator('#settings')).toBeVisible();
  const first = () => page.evaluate(() => document.querySelector('#panels .prow section')?.id);
  expect(await first()).toBe('panel-block');
  // the step response moved up with the arrow keys of its handle (past the rows of the hidden design task and
  // self-check exercise) into the row of the block diagram, then before it
  await page.locator('#panel-step .grip').focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowLeft');
  expect(await first()).toBe('panel-step');
  await page.click('#viewMenuBtn');
  await page.click('#resetLayout');
  expect(await first()).toBe('panel-block');
  // a panel under the settings panel and back
  await page.locator('#panel-results .pside-in').click();
  await expect(page.locator('#underSettings #panel-results')).toBeVisible();
  await page.locator('#panel-results .pside-out').click();
  await expect(page.locator('#panels #panel-results')).toBeVisible();
});

test('the file: saved and opened, the exports, the manual', async ({ page }) => {
  await page.goto(PAGE);
  await card(page, 'controller');
  await page.selectOption('#ctrlSel', 'pid');
  await page.click('#fileMenuBtn');
  const [save] = await Promise.all([page.waitForEvent('download'), page.click('#saveFile')]);
  const file = await save.path();
  await page.click('#fileMenuBtn');
  await page.click('#reset');
  await expect(page.locator('#ctrlSel')).toHaveValue('mixsyn');
  await page.locator('#fileInput').setInputFiles(file);
  await expect(page.locator('#ctrlSel')).toHaveValue('pid');
  await page.click('#fileMenuBtn');
  const [csv] = await Promise.all([page.waitForEvent('download'), page.click('[data-export="step"]')]);
  expect(csv.suggestedFilename()).toBe('gammadelta_time_response.csv');
  await page.click('#openManual');
  await expect(page.locator('#manualDlg')).toBeVisible();
  await expect(page.locator('#manualBody h1')).toHaveText('GammaDelta 利用者マニュアル');
});
