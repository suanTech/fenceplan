import { test as base, expect } from '@playwright/test';
export { expect };
type Prove = (description: string, assertions: () => Promise<void>) => Promise<void>;
export const test = base.extend<{ prove: Prove }>({
  prove: async ({ page }, use, info) => {
    const id = info.title.split(' ')[0];
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    let n = 0;
    await use(async (description, assertions) => {
      await base.step(id + ' · ' + description, async () => {
        await assertions();
        expect(errors).toEqual([]);
        n++;
        if (process.env.CI) return;
        const name = 'proof-' + n;
        const body = await page.screenshot({ animations: 'disabled', scale: 'css' });
        await info.attach(name, { body, contentType: 'image/png' });
        info.annotations.push({
          type: name,
          description: JSON.stringify({
            id,
            description,
            route: new URL(page.url()).pathname.split('/artifacts/').pop(),
            viewport: page.viewportSize(),
            run: process.env.PROOF_RUN,
          }),
        });
      });
    });
    expect(errors).toEqual([]);
    if (info.status === 'passed')
      expect(n, 'At least one asserted step is required').toBeGreaterThan(0);
  },
});
