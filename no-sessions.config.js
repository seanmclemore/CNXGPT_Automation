import { defineConfig, devices } from '@playwright/test';
import path from 'path';

export default defineConfig({
  // Global settings for all tests
  use: {
     /*
    URLs:
    1. QA: https://cnxgpt-qa.azurewebsites.net/
    2. Stagins: https://hello-staging.ixplatform.ai/
    3. Prod: https://hello.ixplatform.ai/c/new
    */
    baseURL: 'https://cnxgpt-qa.azurewebsites.net/', // Base URL for tests
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  testDir: 'tests/without-global-setup',

  retries: 0,
  timeout: 30000,

  // Configure projects for different browsers
  projects: [
    {
      name: 'Chrome',
      use: {
        ...devices['Desktop Chrome'],
        headless: false, // Ensure headless is set to false
        // No storageState defined here
      },
    },
    {
      name: 'Firefox',
      use: {
        browserName: 'firefox',
        headless: false, // Ensure headless is set to false
        // No storageState defined here
      },
    },
    {
      name: 'WebKit',
      use: {
        browserName: 'webkit',
        headless: false, // Ensure headless is set to false
        // No storageState defined here
      },
    },
  ],

  reporter: [['list'], ['json', { outputFile: 'test-results/results.json' }]],
});