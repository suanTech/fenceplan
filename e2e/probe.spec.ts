import { test, expect } from './proof';
// This isolated negative control must fail for exactly this assertion.
test('PROBE-1 deliberately wrong coverage', async ({ page, prove }) => {
  await page.goto('/planner/example');
  await expect(page.getByLabel('Project summary')).toContainText('4,500 mm');
  await prove('Deliberately incorrect coverage', async () => {
    expect(await page.getByLabel('Project summary').innerText(), 'KNOWN_BAD_COVERAGE').toContain(
      '99,999 mm',
    );
  });
});
