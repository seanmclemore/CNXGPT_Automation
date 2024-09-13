import { defineConfig, devices } from '@playwright/test';
import path from 'path';

export default defineConfig({
  // No global setup
  globalSetup: undefined,

  use: {
    storageState: null,
    baseURL: 'https://cnxgpt-qa.azurewebsites.net/',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  testDir: 'tests/without-global-setup', // Directory for tests without global setup

  retries: 0,
  timeout: 30000,

  projects: [
    {
      name: 'Chrome',
      use: {
        ...devices['Desktop Chrome'],
        headless: false,
      },
    },
    {
      name: 'Firefox',
      use: {
        browserName: 'firefox',
        headless: false,
      },
    },
    {
      name: 'WebKit',
      use: {
        browserName: 'webkit',
        headless: false,
      },
    },
  ],

  reporter: [['list'], ['json', { outputFile: 'test-results-no-global/results.json' }]],
});