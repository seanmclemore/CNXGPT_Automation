import { defineConfig, devices } from "@playwright/test";
import path from "path";

export default defineConfig({
  globalSetup: path.resolve(__dirname, "./global-setup.js"),

  use: {
    storageState: null,
    /*
    URLs:
    1. QA: https://cnxgpt-qa.azurewebsites.net/
    2. Stagins: https://hello-staging.ixplatform.ai/
    3. Prod: https://hello.ixplatform.ai/c/new
    */

    baseURL: "https://cnxgpt-qa.azurewebsites.net/c/new",
    adminURL: "https://cnxchatadmincenter-qa.azurewebsites.net",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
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
        storageState: path.resolve(__dirname, "./sessions/state-chrome.json"),
        viewport: { width: 1360, height: 633 },
        headless: !!process.env.CI,
      },
    },
    {
      name: "firefox",
      use: {
        browserName: "firefox",
        storageState: path.resolve(__dirname, "./sessions/state-firefox.json"),
        viewport: { width: 1360, height: 633 },
        headless: !!process.env.CI,
      },
    },
    {
      name: "webKit",
      use: {
        browserName: "webkit",
        permissions: ["clipboard-read"],
        storageState: path.resolve(__dirname, "./sessions/state-webkit.json"),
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
