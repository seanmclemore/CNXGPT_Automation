import { defineConfig, devices } from "@playwright/test";
import path from "path";
import * as dotenv from "dotenv";
dotenv.config();
const retries = process.env.RETRIES ? parseInt(process.env.RETRIES) : 0;
const workers = process.env.WORKERS ? parseInt(process.env.WORKERS) : 2;

export default defineConfig({
  //globalSetup: path.resolve(__dirname, "./global-setup.js"),
  globalSetup: process.env.CNXCHAT_URL?.includes("business") ? undefined : path.resolve(__dirname, "./global-setup.js"),
  use: {
    //storageState: path.resolve(__dirname, "./sessions/browser-session.json"),
    storageState: process.env.CNXCHAT_URL?.includes("business")
      ? undefined
      : path.resolve(__dirname, "./sessions/browser-session.json"),
    baseURL: process.env.CNXCHAT_URL || "https://cnxgpt-qa.azurewebsites.net/c/new",
    adminURL: process.env.ADMIN_URL || "https://cnxchatadmincenter-qa.azurewebsites.net",
    voiceworxURL: process.env.VOICE_URL || "https://portaltest.voiceworx.ai",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    headless: !!process.env.CI,
  },
  fullyParallel: true,
  testDir: "tests/",
  retries: retries,
  workers: workers,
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
    [
      "junit",
      {
        outputFile: "test-results/chrome-results.xml",
        suiteTitle: "ixHS Tests",
        testCase: {
          name: "{title}",
          className: "{filepath}",
          properties: true,
          attachments: true,
          steps: true,
          annotations: true,
        },
      },
    ],
  ],
});
