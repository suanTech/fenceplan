import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'e2e',
  retries: 0,
  forbidOnly: true,
  workers: 2,
  timeout: 35000,
  expect: { timeout: 4500 },
  use: {
    baseURL: process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173',
    trace: process.env.CI ? 'off' : 'retain-on-failure',
    screenshot: process.env.CI ? 'off' : 'only-on-failure',
    reducedMotion: 'reduce',
  },
  projects: [
    {
      name: 'phone',
      use: {
        browserName: 'chromium',
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      },
    },
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1360, height: 900 } } },
    {
      name: 'webkit',
      use: {
        browserName: 'webkit',
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
});
