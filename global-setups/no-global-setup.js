import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  globalSetup: undefined,

  use: {
    storageState: null,
    baseURL: 'https://cnxgpt-qa.azurewebsites.net/',
    headless: false,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  testDir: 'tests/without-global-setup',

  retries: 0, // Number of retries
  timeout: 30000, // Test timeout

  projects: [
    {
      name: 'Chrome',
      use: {
        ...devices['Desktop Chrome'],
        headless: false, // Ensures headed mode for Chrome
      },
    },
    {
      name: 'Firefox',
      use: {
        browserName: 'firefox',
        headless: false, // Ensures headed mode for Firefox
      },
    },
    {
      name: 'WebKit',
      use: {
        browserName: 'webkit',
        headless: false, // Ensures headed mode for WebKit
      },
    },
  ],

  reporter: [['list'], ['json', { outputFile: 'test-results-no-global/results.json'}]],
});