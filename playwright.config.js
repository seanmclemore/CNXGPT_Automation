import { defineConfig, devices } from '@playwright/test';
import path from 'path';

export default defineConfig({
  // Path to the global setup script
  globalSetup: path.resolve(__dirname, 'global-setup.js'),

  // Configure Playwright to use the stored state
  use: {
    storageState: path.resolve(__dirname, 'state.json'),

    // Other global settings for all tests
    baseURL: 'https://cnxgpt-qa.azurewebsites.net/', // Example base URL, adjust as needed
    headless: true, // Set to false to see the browser UI during tests
    trace: 'on-first-retry', // Enable tracing for debugging, optional
    screenshot: 'only-on-failure', // Capture screenshots only on test failures
    video: 'retain-on-failure', // Record video only on failures
  },

  // Test options
  testDir: 'tests', // Directory where your tests are located

  // Optionally configure test retries and timeout
  retries: 0, // Number of retries for failed tests
  timeout: 30000, // Maximum time a test can run

  // Configure projects (optional)
  projects: [
    {
      name: 'Google Chrome',
      use: { ...devices['Desktop Chrome'], headless: false },
    },
  ],

  // Optionally configure reporter
  reporter: [['list'], ['json', { outputFile: 'test-results/results.json' }]],
});