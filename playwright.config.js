import { defineConfig, devices } from '@playwright/test';
import path from 'path';

export default defineConfig({
  // Path to the global setup script
  globalSetup: path.resolve(__dirname, 'global-setup.js'),

  // Global settings for all tests
  use: {
    storageState: null, // Default to null, overridden by project-specific settings
    baseURL: 'https://cnxgpt-qa.azurewebsites.net/',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  testDir: 'tests',

  retries: 0,
  timeout: 30000,

  // Configure projects for different browsers
  projects: [
    {
      name: 'Chrome',
      use: {
        ...devices['Desktop Chrome'],
        headless: false, // Ensure headless is set to false
        storageState: path.resolve(__dirname, 'state-chromium.json'),
      },
    },
    {
      name: 'Firefox',
      use: {
        browserName: 'firefox',
        headless: false, // Ensure headless is set to false
        storageState: path.resolve(__dirname, 'state-firefox.json'),
      },
    },
    {
      name: 'WebKit',
      use: {
        browserName: 'webkit',
        headless: false, // Ensure headless is set to false
        storageState: path.resolve(__dirname, 'state-webkit.json'),
      },
    },
  ],

  reporter: [['list'], ['json', { outputFile: 'test-results/results.json' }]],
});