import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/live',
  testMatch: '*.smoke.ts',
  retries: 2,
  timeout: 60_000,
  use: {
    baseURL: 'https://gokul-vinayagam.github.io/opendesk/',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'live-desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } },
    },
    { name: 'live-mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
  ],
});
