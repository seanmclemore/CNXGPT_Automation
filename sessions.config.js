import { defineConfig, devices } from "@playwright/test";
import path from "path";

export default defineConfig({
  globalSetup: path.resolve(__dirname, "./global-setup.js"),

  use: {
    storageState: path.resolve(__dirname, "./sessions/browser-session.json"),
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
