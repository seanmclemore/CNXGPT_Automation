import { defineConfig, devices } from "@playwright/test";
import path from "path";
import * as dotenv from "dotenv";
import { shouldSkipSessionFile } from "./utils/env-helper.js";
import { seedDb } from "./utils/seed-db.js";
dotenv.config();
const retries = process.env.RETRIES ? parseInt(process.env.RETRIES) : 0;
const workers = process.env.WORKERS ? parseInt(process.env.WORKERS) : 1;
// changed from 2 to 1 for default as for many parallel test executions it causes issues

// Seed DB before any tests (runs for all environments when MONGO_URI is set)
if (process.env.MONGO_URI) {
  seedDb().catch((err) => console.error("[seed-db] Failed:", err));
}

// Build Chromium launch args from env vars
const chromiumArgs = [];
if (process.env.HOST_RESOLVER_RULES) {
  chromiumArgs.push(`--host-resolver-rules=${process.env.HOST_RESOLVER_RULES}`);
}
if (process.env.IGNORE_CERT_ERRORS === "true") {
  chromiumArgs.push("--ignore-certificate-errors");
}

export default defineConfig({
  // Global setup skipped for GPO/QA/ephemeral environments (login handled per-test)
  globalSetup: shouldSkipSessionFile() ? undefined : path.resolve(__dirname, "./global-setup.js"),
  use: {
    storageState: shouldSkipSessionFile()
      ? undefined // Skip session file for demo env, QA env
      : path.resolve(__dirname, "./sessions/browser-session.json"),
    baseURL: process.env.CNXCHAT_URL || "https://qa-01-employee.ixplatform.ai",
    adminURL: process.env.ADMIN_URL || "https://admincenter.qa-01-employee.ixplatform.ai",
    voiceworxURL: process.env.VOICE_URL || "https://portaltest.voiceworx.ai",
    ignoreHTTPSErrors: process.env.IGNORE_CERT_ERRORS === "true",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    headless: !!process.env.CI,
    acceptDownloads: true,
  },
  fullyParallel: true,
  testDir: "tests/",
  retries: retries,
  workers: workers,
  timeout: 150000,
  projects: [
    {
      name: "chrome",
      use: {
        ...devices["Desktop Chrome"],
        permissions: ["clipboard-read"],
        viewport: { width: 1360, height: 633 },
        ...(chromiumArgs.length > 0 && {
          launchOptions: { args: chromiumArgs },
        }),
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
    ["json", { outputFile: "test-results/results.json" }],
    // Activate blob reporter in any CI environment — Azure Pipelines sets TF_BUILD,
    // GitHub Actions sets CI. Both are checked so the merge-reports strategy works
    // regardless of which platform runs the tests.
    ...(process.env.CI || process.env.TF_BUILD ? [["blob", { outputDir: "blob-report" }]] : []),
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
    ...(process.env.XRAY_CLIENT_ID ? [["./utils/xray-reporter.js"]] : []),
  ],
});
