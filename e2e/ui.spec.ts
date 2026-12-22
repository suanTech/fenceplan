import { test, expect } from './proof';

test('UI-1 development showcase presents prototype states', async ({ page, prove }) => {
  if (process.env.SHOWCASE_URL) expect((await page.request.get('/showcase')).status()).toBe(404);
  await page.goto(
    process.env.SHOWCASE_URL ? new URL('/showcase', process.env.SHOWCASE_URL).href : '/showcase',
  );
  await prove('Default and selected options, loading and disabled actions', async () => {
    await expect(page.getByRole('heading', { name: /showcase/i })).toBeVisible({ timeout: 15000 });
    for (const [name, pressed] of [
      ['Timber palings', true],
      ['Metal battens', false],
    ] as const) {
      await expect(page.getByRole('button', { name, pressed })).toBeInViewport({ ratio: 1 });
    }
    const loading = page.getByRole('button', { name: /loading/i });
    await expect(loading).toHaveAttribute('aria-busy', 'true');
    const undo = page.getByRole('button', { name: 'Undo' });
    for (const action of [loading, undo]) {
      await expect(action).toBeDisabled();
      await expect(action).toBeInViewport({ ratio: 1 });
    }
  });
  await page.getByRole('alert').scrollIntoViewIfNeeded();
  await prove('Missing and overridden estimates and invalid measurement', async () => {
    for (const state of ['Missing', 'Overridden'])
      await expect(page.getByText(state, { exact: true })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('textbox', { name: /width/i })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    await expect(page.getByRole('alert')).toBeInViewport({ ratio: 1 });
  });
});

test('UI-2 edit, validate and undo a measurement', async ({ page, prove, hasTouch }) => {
  await page.goto('/planner/example');
  const field = page.getByRole('textbox', { name: /Bay 2 width/i });
  const summary = page.getByLabel('Project summary');
  const undo = page.getByRole('button', { name: 'Undo' });
  await expect(field).toHaveValue('2100');
  if (hasTouch) await field.tap();
  else await field.click();
  await expect(field).toBeFocused();
  await field.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await prove('Keyboard focus, numeric input and announced millimetres', async () => {
    await expect(field).toBeFocused();
    await expect(field).toHaveAttribute('inputmode', 'numeric');
    await expect(field).toHaveCSS('outline-style', /solid|dashed|dotted|double/);
    await expect(field).toHaveAccessibleDescription(/\b(mm|millimetres)\b/i);
  });
  await field.fill('-1');
  await field.press('Enter');
  await prove('Inline error explains invalid width and preserves coverage', async () => {
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveAccessibleDescription(/positive/i);
    await expect(page.getByRole('alert')).toBeInViewport({ ratio: 1 });
    await expect(summary).toContainText('4,500 mm');
  });
  await field.fill('2250');
  await field.press('Enter');
  await prove('Valid edit updates coverage and enables Undo', async () => {
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(summary).toContainText('4,650 mm');
    await expect(undo).toBeEnabled();
    await expect(undo).toBeInViewport({ ratio: 1 });
  });
  if (hasTouch) await undo.tap();
  else {
    await field.focus();
    for (let i = 0; i < 8 && !(await undo.evaluate((node) => node === document.activeElement)); i++)
      await page.keyboard.press('Shift+Tab');
    await expect(undo).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await prove('Undo restores width and coverage', async () => {
    await expect(field).toHaveValue('2100');
    await expect(summary).toContainText('4,500 mm');
  });
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    };
  });
  await page.reload();
  await expect(field).toHaveValue('2100');
  await field.fill('2250');
  await field.press('Enter');
  await prove('Failed storage write warns about unsaved changes with Summary closed', async () => {
    await expect(summary).toContainText('4,650 mm');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(summary.getByRole('alert')).toContainText('Storage unavailable');
    await expect(summary.getByRole('alert')).toBeInViewport({ ratio: 1 });
    const add = (await page.getByRole('button', { name: 'Add bay' }).boundingBox())!;
    expect(add.y + add.height).toBeLessThanOrEqual((await summary.boundingBox())!.y);
  });
});

test('UI-3 planner hierarchy, drawing and sticky summary', async ({ page, prove }) => {
  await page.goto('/planner/example');
  const drawing = page.getByRole('region', { name: 'Front elevation' });
  const settings = page.getByRole('region', { name: 'Fence settings' });
  const summary = page
    .getByRole('region', { name: 'Project summary' })
    .or(page.getByRole('contentinfo', { name: 'Project summary' }));
  const viewport = page.viewportSize()!;
  await prove('Drawing precedes settings above the visible summary landmark', async () => {
    const title = page.getByRole('heading', { level: 1, name: 'Example fence' });
    await expect(title).toBeVisible();
    for (const region of [drawing, settings])
      await expect(region.getByRole('heading', { level: 2 })).toBeVisible();
    const image = drawing.getByRole('img', { name: /2400 and 2100/ });
    await expect(image).toBeInViewport({ ratio: 1 });
    const box = (await image.boundingBox())!;
    expect(box.width).toBeGreaterThan(viewport.width > 900 ? 480 : 260);
    const a = (await drawing.boundingBox())!;
    const b = (await settings.boundingBox())!;
    expect((await title.boundingBox())!.y).toBeLessThan(a.y);
    if (viewport.width > 900) expect(a.x + a.width).toBeLessThanOrEqual(b.x);
    else expect(a.y + a.height).toBeLessThanOrEqual(b.y);
    await expect(summary).toBeInViewport({ ratio: 1 });
    await expect(summary).toContainText('4,500 mm');
  });
  await summary.getByRole('button', { name: 'Summary' }).click();
  const drawer = page.getByRole('dialog', { name: 'Plan summary' });
  await prove('Summary opens the current measurements', async () => {
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText('4,500 mm');
    await expect(drawer).toContainText('2,100 mm');
  });
  await drawer.getByRole('button', { name: 'Close' }).click();
  await expect(drawer).toBeHidden();
  const start = (await summary.boundingBox())!;
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Add bay' }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  async function checkFive(coverage: string) {
    await expect(summary).toContainText(coverage);
    const labels = drawing.getByRole('button', { name: /Edit bay/ });
    await expect(labels).toHaveCount(5);
    let right = 0;
    for (const label of await labels.all()) {
      await expect(label).toBeInViewport({ ratio: 1 });
      await expect(label).toBeEnabled();
      await label.click({ trial: true });
      const box = (await label.boundingBox())!;
      expect(box.x).toBeGreaterThan(right);
      right = box.x + box.width;
    }
  }
  await prove('Five bay measurements remain separated and selectable', () =>
    checkFive('10,800 mm'),
  );
  await drawing.getByRole('button', { name: 'Edit bay 5' }).click();
  const fifth = page.getByLabel('Bay 5 width');
  await expect(fifth).toBeFocused();
  await fifth.fill('2150');
  await fifth.press('Enter');
  await page.evaluate(() => window.scrollTo(0, 0));
  await prove('Editing Bay 5 preserves all five drawing controls', () => checkFive('10,850 mm'));
  await page.getByRole('button', { name: 'Undo' }).click();
  await prove('Undo restores Bay 5 and keeps all five drawing controls', async () => {
    await expect(fifth).toHaveValue('2100');
    await checkFive('10,800 mm');
  });
  for (let i = 3; i < 10; i++) await page.getByRole('button', { name: 'Add bay' }).click();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await prove('Summary stays pinned when scrolling a long bay list', async () => {
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await expect(summary).toContainText('25,500 mm');
    await expect(drawing.getByRole('button', { name: /Edit bay/ })).toHaveCount(12);
    await expect(summary).toBeInViewport({ ratio: 1 });
    expect((await summary.boundingBox())!.y).toBeCloseTo(start.y, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      viewport.width,
    );
  });
});
