import { test, expect } from './proof';

test('APP-1 open either starting point', async ({ page, prove }) => {
  // Hold hydration until we know the server-rendered actions cannot swallow clicks.
  const scripts = Promise.withResolvers<void>();
  await page.route('**/*.js', async (route) => {
    await scripts.promise;
    await route.continue();
  });
  try {
    await page.goto('/', { waitUntil: 'commit' });
    for (const name of ['Start blank', 'Try example'])
      await expect(page.getByRole('button', { name })).toBeDisabled();
  } finally {
    scripts.resolve();
  }
  await page.waitForLoadState();
  await prove('Start blank and Try example are available without signing in', async () => {
    await expect(page.getByRole('button', { name: 'Start blank' })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Try example' })).toBeEnabled();
  });
  await page.getByRole('button', { name: 'Start blank' }).click();
  await prove('Blank job has no bays and zero coverage', async () => {
    await expect(page.getByText('No bays yet')).toBeVisible();
    await expect(page.getByLabel('Project summary')).toContainText('0 mm');
  });
  await page.getByRole('link', { name: 'Projects' }).click();
  await page.getByRole('button', { name: 'Try example' }).click();
  await prove('Two bays total 4,500 mm in the example', async () => {
    await expect(page.getByLabel('Bay 2 width')).toHaveValue('2100');
    await expect(page.getByLabel('Project summary')).toContainText('4,500 mm');
  });
});

test('APP-2 responsive planner', async ({ page, prove }) => {
  await page.goto('/planner/example');
  await prove('Drawing and settings fit. Primary action and summary stay reachable', async () => {
    const drawing = page.getByRole('region', { name: 'Front elevation' });
    const settings = page.getByRole('region', { name: 'Fence settings' });
    await expect(drawing).toBeVisible();
    await expect(settings).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add bay' })).toBeInViewport({ ratio: 1 });
    await expect(page.getByLabel('Project summary')).toBeInViewport({ ratio: 1 });
    const add = await page.getByRole('button', { name: 'Add bay' }).boundingBox();
    const summary = await page.getByLabel('Project summary').boundingBox();
    expect(add!.y + add!.height).toBeLessThanOrEqual(summary!.y);
    const a = (await drawing.boundingBox())!,
      b = (await settings.boundingBox())!;
    if (page.viewportSize()!.width >= 900) {
      expect(a.x + a.width).toBeLessThanOrEqual(b.x);
      expect(Math.abs(a.y - b.y)).toBeLessThan(4);
    } else expect(a.y + a.height).toBeLessThanOrEqual(b.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
});

test('QA-3 narrow layout and reload', async ({ page, prove }) => {
  await page.goto('/planner/example');
  const field = page.getByLabel('Bay 2 width');
  await field.fill('2250');
  await field.press('Enter');
  await prove('Committed edit updates coverage to 4,650 mm', async () => {
    await expect(page.getByLabel('Project summary')).toContainText('4,650 mm');
  });
  await page.reload();
  await prove('Reload keeps the committed measurement and summary', async () => {
    await expect(field).toHaveValue('2250');
    await expect(page.getByLabel('Project summary')).toContainText('4,650 mm');
  });
  await page.setViewportSize({ width: 320, height: 650 });
  await field.fill('-1');
  await field.press('Enter');
  await prove(
    'At 320 px invalid input leaves the last drawing intact without horizontal overflow',
    async () => {
      const error = page.getByRole('alert');
      await expect(error).toContainText('positive');
      await expect(error).toBeInViewport({ ratio: 1 });
      const box = (await error.boundingBox())!;
      expect(box.y + box.height).toBeLessThanOrEqual(
        (await page.getByLabel('Project summary').boundingBox())!.y,
      );
      await expect(page.getByLabel('Project summary')).toContainText('4,650 mm');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    },
  );
});
