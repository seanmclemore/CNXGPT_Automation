/**
 * Custom Playwright Reporter for Xray Cloud Integration
 *
 * Collects test results and evidence (screenshots, videos, traces) from Playwright test runs,
 * then pushes them to Jira/Xray as a Test Execution.
 *
 * Extracts Jira test keys (e.g., IXHS-2786, HGPT-677) from test titles automatically.
 *
 * Environment variables required:
 *   XRAY_ENABLED             - Set to 'true' to enable Xray reporting (default: off)
 *   XRAY_CLIENT_ID           - Xray Cloud API client ID
 *   XRAY_CLIENT_SECRET       - Xray Cloud API client secret
 *   XRAY_PROJECT_KEY         - Jira project key (e.g., IXHS) — used when auto-creating a new Test Execution
 *   XRAY_TEST_EXECUTION_KEY  - (Optional) Existing Test Execution key (e.g., IXHS-6187) — if set, results are pushed to this execution
 *
 * @module xray-reporter
 * @author Sean McLemore
 */

import { importExecutionResults } from "./xray-client.js";
import fs from "fs";
import path from "path";

/**
 * Extract Jira issue keys from a test title.
 * Handles patterns like:
 *   "IXHS-2786: Create new Super Admin"
 *   "HGPT 677 - Edit multiple Team Members"
 *   "HGPT-294"
 *   "IXHS-3238,3239,3243" (expanded to multiple keys)
 *
 * @param {string} title - The test title
 * @returns {string[]} Array of Jira issue keys
 */
function extractJiraKeys(title) {
  const keys = [];

  // Only match known Jira project prefixes: IXHS-2786, HGPT-677, etc.
  const KNOWN_PREFIXES = "IXHS|HGPT";

  // Match standard patterns: IXHS-2786, HGPT-677
  const standardRegex = new RegExp(`((?:${KNOWN_PREFIXES})-\\d+)`, "g");
  const standardMatch = title.match(standardRegex);
  if (standardMatch) {
    keys.push(...standardMatch);
  }

  // Match "HGPT 677" or "IXHS 2786" pattern (space instead of dash)
  const spaceRegex = new RegExp(`(${KNOWN_PREFIXES})\\s+(\\d+)`, "g");
  let spaceMatch;
  while ((spaceMatch = spaceRegex.exec(title)) !== null) {
    const key = `${spaceMatch[1]}-${spaceMatch[2]}`;
    if (!keys.includes(key)) {
      keys.push(key);
    }
  }

  // Handle comma-separated sub-IDs: "IXHS-3238,3239,3243"
  const commaRegex = new RegExp(`((?:${KNOWN_PREFIXES})-\\d+)(?:,(\\d+))+`, "g");
  const commaMatch = title.match(commaRegex);
  if (commaMatch) {
    for (const match of commaMatch) {
      const parts = match.split(",");
      const prefix = parts[0].match(new RegExp(`((?:${KNOWN_PREFIXES})-)`));
      if (prefix) {
        for (let i = 1; i < parts.length; i++) {
          const expandedKey = `${prefix[1]}${parts[i]}`;
          if (!keys.includes(expandedKey)) {
            keys.push(expandedKey);
          }
        }
      }
    }
  }

  return [...new Set(keys)];
}

/**
 * Map Playwright test status to Xray status.
 * @param {string} status - Playwright status
 * @returns {string} Xray status
 */
function mapStatus(status) {
  const statusMap = {
    passed: "PASSED",
    failed: "FAILED",
    timedOut: "FAILED",
    skipped: "TODO",
    interrupted: "TODO",
  };
  return statusMap[status] || "TODO";
}

/**
 * Collect evidence files (screenshots, video, traces) from a test result.
 * @param {import('@playwright/test/reporter').TestResult} result
 * @param {string} testKey - Jira key for naming
 * @returns {{ evidence: Array, files: Array }}
 */
function collectEvidence(result, testKey) {
  const evidence = [];
  const files = [];

  if (!result.attachments) {
    return { evidence, files };
  }

  for (const attachment of result.attachments) {
    if (!attachment.path || !fs.existsSync(attachment.path)) {
      continue;
    }

    const ext = path.extname(attachment.path);
    const filename = `${testKey}-${attachment.name}${ext}`;
    const contentType = attachment.contentType || "application/octet-stream";

    evidence.push({
      data: fs.readFileSync(attachment.path).toString("base64"),
      filename,
      contentType,
    });

    files.push({
      filename,
      path: attachment.path,
      contentType,
    });
  }

  return { evidence, files };
}

class XrayReporter {
  constructor() {
    this.testResults = [];
    this.allEvidenceFiles = [];
    this.startTime = null;
    this.enabled =
      process.env.XRAY_ENABLED === "true" && !!(process.env.XRAY_CLIENT_ID && process.env.XRAY_CLIENT_SECRET);
  }

  onBegin(config, suite) {
    if (!this.enabled) {
      console.log("[Xray Reporter] Disabled — set XRAY_ENABLED=true in .env to enable.");
      return;
    }

    this.startTime = new Date().toISOString();
    const totalTests = suite.allTests().length;
    console.log(`[Xray Reporter] Starting. Total tests: ${totalTests}`);
  }

  onTestEnd(test, result) {
    if (!this.enabled) {
      return;
    }

    const jiraKeys = extractJiraKeys(test.title);

    if (jiraKeys.length === 0) {
      console.warn(
        `[Xray Reporter] ⚠️  No Jira key found in test: "${test.title}" — skipping Xray import for this test.`
      );
      return;
    }

    const status = mapStatus(result.status);
    const startDate = new Date(result.startTime).toISOString();
    const endDate = new Date(result.startTime.getTime() + result.duration).toISOString();

    // Collect evidence for the first key (evidence is shared across expanded keys)
    const { evidence, files } = collectEvidence(result, jiraKeys[0]);
    this.allEvidenceFiles.push(...files);

    // Build a comment with test details
    const comment =
      status === "FAILED" && result.error
        ? `**Error:** ${result.error.message?.substring(0, 500) || "Unknown error"}`
        : `Test completed in ${(result.duration / 1000).toFixed(1)}s`;

    // Create a result entry for each Jira key
    for (const key of jiraKeys) {
      const testResult = {
        testKey: key,
        status,
        start: startDate,
        finish: endDate,
        comment,
      };

      // Only include evidences if there are any
      if (evidence.length > 0) {
        testResult.evidences = evidence;
      }

      this.testResults.push(testResult);
    }

    console.log(`[Xray Reporter] ${status} — ${jiraKeys.join(", ")} — "${test.title}"`);
  }

  async onEnd(result) {
    if (!this.enabled) {
      return;
    }

    if (this.testResults.length === 0) {
      console.log("[Xray Reporter] No test results with Jira keys to import.");
      return;
    }

    const executionKey = process.env.XRAY_TEST_EXECUTION_KEY;
    const projectKey = process.env.XRAY_PROJECT_KEY;

    if (!executionKey && !projectKey) {
      console.error("[Xray Reporter] ❌ Neither XRAY_TEST_EXECUTION_KEY nor XRAY_PROJECT_KEY is set. Cannot import.");
      return;
    }

    const grepArg = process.argv.find((arg, i) => process.argv[i - 1] === "--grep") || "";
    const suiteName = grepArg.replace(/@/g, "") || "General";
    const timestamp = new Date().toISOString().split("T")[0];

    // Info part: Jira issue fields for the Test Execution
    let info;

    if (executionKey) {
      // Existing TE — minimal info to avoid overwriting the original title
      info = {
        fields: {
          project: { key: projectKey || "IXHS" },
          issuetype: { name: "Test Execution" },
        },
      };
    } else {
      // New TE — include summary and description
      info = {
        fields: {
          project: { key: projectKey || "IXHS" },
          summary: `${suiteName} — Automation Run — ${timestamp}`,
          description: `Automated Playwright test execution.\nSuite: ${suiteName}\nStatus: ${result.status}\nTotal: ${this.testResults.length} test(s)`,
          issuetype: { name: "Test Execution" },
        },
      };
    }

    // Results part: full Xray JSON format
    const xrayResults = {
      tests: this.testResults,
    };

    if (executionKey) {
      xrayResults.testExecutionKey = executionKey;
      console.log(`[Xray Reporter] Updating existing Test Execution: ${executionKey}`);
    } else {
      console.log(`[Xray Reporter] Creating new Test Execution in project: ${projectKey}`);
      console.log(`[Xray Reporter] Summary: ${info.fields.summary}`);
    }

    console.log(`[Xray Reporter] Info payload: ${JSON.stringify(info)}`);
    console.log(`[Xray Reporter] Results payload: ${JSON.stringify(xrayResults).substring(0, 500)}`);

    try {
      const response = await importExecutionResults(info, xrayResults);
      console.log(`[Xray Reporter] ✅ Results imported successfully.`);

      if (response.key) {
        console.log(`[Xray Reporter] 📋 Test Execution: https://concentrixgpo.atlassian.net/browse/${response.key}`);
      }
    } catch (error) {
      console.error(`[Xray Reporter] ❌ Batch import failed: ${error.message}`);
      console.log(`[Xray Reporter] 🔄 Retrying tests one at a time to skip invalid keys...`);

      let successCount = 0;
      let failCount = 0;

      for (const testResult of this.testResults) {
        const singleResults = { tests: [testResult] };
        if (executionKey) {
          singleResults.testExecutionKey = executionKey;
        }

        try {
          await importExecutionResults(info, singleResults);
          successCount++;
          console.log(`[Xray Reporter] ✅ ${testResult.testKey} — imported`);
        } catch (singleError) {
          failCount++;
          console.warn(`[Xray Reporter] ⚠️  ${testResult.testKey} — skipped: ${singleError.message}`);
        }
      }

      console.log(`[Xray Reporter] Retry complete. Imported: ${successCount}, Skipped: ${failCount}`);
    }
  }
}

export default XrayReporter;
export { extractJiraKeys, mapStatus };
