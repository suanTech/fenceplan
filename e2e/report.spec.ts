import { test, expect } from './proof';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';

test('QA-1 follow the browser evidence', async ({ page, prove }, info) => {
  await page.goto(pathToFileURL(join(process.env.PROOF_DIR!, '..', 'app', 'index.html')).href);
  const row = page.locator('[data-id="APP-1"][data-project="' + info.project.name + '"]');
  await row.scrollIntoViewIfNeeded();
  await prove('Report contains the verified start, blank and example states', async () => {
    await expect(row).toContainText('✓ passed');
    await expect(row.getByRole('link')).toHaveCount(3);
  });
  const hashes = new Set<string>();
  const links = await page
    .locator('a')
    .evaluateAll((anchors) => anchors.map((a) => (a as HTMLAnchorElement).href));
  for (const link of links) {
    const response = await page.goto(link);
    expect(response?.ok()).toBeTruthy();
    const size = await page
      .locator('img')
      .evaluate((img) => [
        (img as HTMLImageElement).naturalWidth,
        (img as HTMLImageElement).naturalHeight,
      ]);
    expect([
      [390, 844],
      [1360, 900],
      [320, 650],
    ]).toContainEqual(size);
    if (link.includes('APP-1')) hashes.add(readFileSync(new URL(link)).toString('base64'));
  }
  expect(hashes.size).toBeGreaterThanOrEqual(6);
});

test('QA-2 inspect a real failed assertion', async ({ page, prove }, info) => {
  await page.goto(pathToFileURL(join(process.env.PROOF_DIR!, '..', 'probe', 'index.html')).href);
  const row = page.locator('[data-project="' + info.project.name + '"]');
  await row.scrollIntoViewIfNeeded();
  await prove('Wrong coverage stays unchecked with failure trace and screenshot', async () => {
    await expect(row).toContainText('☐ failed');
    await expect(row).toContainText('KNOWN_BAD_COVERAGE');
    for (const name of ['Failure trace', 'Failure screenshot']) {
      const href = await row.getByRole('link', { name }).getAttribute('href');
      expect(readFileSync(new URL(href!, page.url())).length).toBeGreaterThan(100);
    }
  });
});
