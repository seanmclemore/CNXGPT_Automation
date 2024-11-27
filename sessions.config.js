import { defineConfig, devices } from "@playwright/test";
import path from "path";
// Define environment-specific URLs
const env = process.env.ENVIRONMENT || "qa"; // Default to 'qa' if no environment is set

const urls = {
  qa: {
    baseURL: "https://cnxgpt-qa.azurewebsites.net/c/new",
    adminURL: "https://cnxchatadmincenter-qa.azurewebsites.net",
  },
  staging: {
    baseURL: "https://hello-staging.ixplatform.ai/",
    adminURL: "https://cnxgptadmincenter-staging.azurewebsites.net",
  },
  prod: {
    baseURL: "https://hello.ixplatform.ai/c/new",
    adminURL: "https://cnxgptadmincenter.azurewebsites.net",
  },
};

// Select the correct URLs based on the environment
const { baseURL, adminURL } = urls[env] || urls.qa;

export default defineConfig({
  globalSetup: path.resolve(__dirname, "./global-setup.js"),

  use: {
    storageState: path.resolve(__dirname, "./sessions/browser-session.json"),
    baseURL,
    adminURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    headless: !!process.env.CI,
  },

  fullyParallel: false,
  testDir: "tests/",
  retries: 0,
  timeout: 120000,
  projects: [
    {
      name: "chrome",
      use: {
        ...devices["Desktop Chrome"],
        permissions: ["clipboard-read"],
        viewport: { width: 1360, height: 633 },
      },
    },
    {
      name: "firefox",
      use: {
        browserName: "firefox",
        viewport: { width: 1360, height: 633 },
      },
    },
    {
      name: "webKit",
      use: {
        browserName: "webkit",
        permissions: ["clipboard-read"],
      },
    },
  ],

  reporter: [
    ["list"],
    ["html", { outputFolder: "html-report", open: "never" }],
    ["junit", { outputFile: "test-results/firefox-results.xml" }],
    ["junit", { outputFile: "test-results/chrome-results.xml" }],
  ],
});
