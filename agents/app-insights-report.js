/**
 * @module App Insights Report Agent
 *
 * Reads k6 summary JSON files, queries Azure App Insights and Azure Monitor
 * for the matching test execution window, and generates a PDF performance report.
 *
 * The correct App Insights resource is resolved automatically from
 * _meta.environment (the environment URL stored in the k6 summary), so the
 * same agent works for QA-01, QA-02, STG, DEV-01, and DEV-02 environments.
 *
 * Usage:
 *   node agents/app-insights-report.js
 *   node agents/app-insights-report.js --json-file summary_models.json
 *   node agents/app-insights-report.js --json-dir  cnxgpt-performance-test/reports
 *   node agents/app-insights-report.js --json-file summary_models.json --output-dir ./pdf-reports
 *   node agents/app-insights-report.js --environment https://qa-02-employee.ixplatform.ai/
 *
 * Optional env vars:
 *   ENDPOINT_MAP           - JSON string mapping script names to App Insights request names
 *                            e.g. '{"models.pt.js":"GET /api/models"}'
 *   TEST_WINDOW_BUFFER_MIN - Minutes to pad before/after the test window (default: 5)
 *
 * @author Automation Team
 */

const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env") });

const { AppInsightsCollector } = require("./lib/app-insights-collector");
const { AppInsightsPdfGenerator } = require("./lib/app-insights-pdf-generator");
const { AppInsightsCombinedPdfGenerator } = require("./lib/app-insights-combined-pdf-generator");

// ---------------------------------------------------------------------------
// Environment URL → Azure resource config
// Resolves subscription, resource group, App Insights, and App Service
// based on the environment URL stored in _meta.environment.
// ---------------------------------------------------------------------------
const ENVIRONMENT_CONFIG = {
  "qa-01": {
    subscriptionId: "daf76c32-47dd-40c8-a564-3ee42f22a8c8",
    resourceGroup: "sidekick-core-qa-01",
    appInsightsName: "sidekick-qa-01-cnxgpt-app-appi",
    appServiceName: "sidekick-qa-01-cnxgpt-app",
  },
  "qa-02": {
    subscriptionId: "daf76c32-47dd-40c8-a564-3ee42f22a8c8",
    resourceGroup: "sidekick-core-qa-02",
    appInsightsName: "sidekick-qa-02-cnxgpt-app-appi",
    appServiceName: "sidekick-qa-02-cnxgpt-app",
  },
  "stg-staging": {
    subscriptionId: "9ae561ca-7764-4aca-aa6f-26615fb13ecd",
    resourceGroup: "sidekick-core-stg-01",
    appInsightsName: "sidekick-stg-01-cnxgpt-app-appi",
    appServiceName: "sidekick-stg-01-cnxgpt-app",
  },
  stg: {
    subscriptionId: "9ae561ca-7764-4aca-aa6f-26615fb13ecd",
    resourceGroup: "sidekick-core-stg-01",
    appInsightsName: "sidekick-stg-01-cnxgpt-app-appi",
    appServiceName: "sidekick-stg-01-cnxgpt-app",
  },
  "dev-01": {
    subscriptionId: "daf76c32-47dd-40c8-a564-3ee42f22a8c8",
    resourceGroup: "sidekick-core-dev-01",
    appInsightsName: "sidekick-dev-01-cnxgpt-app-appi",
    appServiceName: "sidekick-dev-01-cnxgpt-app",
  },
  "dev-02": {
    subscriptionId: "daf76c32-47dd-40c8-a564-3ee42f22a8c8",
    resourceGroup: "sidekick-core-dev-02",
    appInsightsName: "sidekick-dev-02-cnxgpt-app-appi",
    appServiceName: "sidekick-dev-02-cnxgpt-app",
  },
};

/**
 * Resolve App Insights config from an environment URL.
 * Matches against known URL substrings (most specific first).
 * Falls back to explicit env vars if no URL match is found.
 */
function resolveEnvironmentConfig(environmentUrl) {
  if (environmentUrl) {
    const url = environmentUrl.toLowerCase();
    // Order matters: check "stg-staging" before "stg", "qa-01" before "qa"
    const orderedKeys = ["stg-staging", "qa-01", "qa-02", "dev-01", "dev-02", "stg"];
    for (const key of orderedKeys) {
      if (url.includes(key)) {
        console.log(`  🌍 Environment resolved: "${key}" (${environmentUrl})`);
        return { ...ENVIRONMENT_CONFIG[key] };
      }
    }
  }

  // Fallback to explicit env vars
  if (process.env.AZURE_SUBSCRIPTION_ID && process.env.APP_INSIGHTS_NAME) {
    console.log("  🌍 Using environment variables for App Insights config.");
    return {
      subscriptionId: process.env.AZURE_SUBSCRIPTION_ID,
      resourceGroup: process.env.AZURE_RESOURCE_GROUP,
      appInsightsName: process.env.APP_INSIGHTS_NAME,
      appServiceName: process.env.APP_SERVICE_NAME,
    };
  }

  throw new Error(
    `Cannot resolve App Insights config for environment: "${environmentUrl}".\n` +
      `Add a matching entry to ENVIRONMENT_CONFIG in app-insights-report.js, ` +
      `or set AZURE_SUBSCRIPTION_ID, AZURE_RESOURCE_GROUP, APP_INSIGHTS_NAME, APP_SERVICE_NAME env vars.`
  );
}

// ---------------------------------------------------------------------------
// Default endpoint mapping: k6 script name → App Insights request name
// ---------------------------------------------------------------------------
const DEFAULT_ENDPOINT_MAP = {
  "models.pt.js": "GET /api/models",
  "endpoints.pt.js": "GET /api/endpoints",
  "conversations.pt.js": "GET /api/convos",
  "list-assistants.pt.js": "GET /api/assistants/v2",
  "user.pt.js": "GET /api/user",
  "access-level.pt.js": "GET /api/userAccess",
  "get-message.pt.js": "GET /api/messages",
  "tools.pt.js": "GET /api/assistants/v2/tools",
  "chat-with-assistant.pt.js": "POST /api/assistants/v2/chat",
  "user-journey.pt.js": "POST /api/assistants/v2/chat",
};

// ---------------------------------------------------------------------------
// CLI argument parser
// ---------------------------------------------------------------------------
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    jsonFile: null,
    jsonDir: null,
    outputDir: null,
    environment: null, // override _meta.environment (useful for local runs)
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--json-file" && args[i + 1]) {
      options.jsonFile = path.resolve(args[++i]);
    } else if (args[i] === "--json-dir" && args[i + 1]) {
      options.jsonDir = path.resolve(args[++i]);
    } else if (args[i] === "--output-dir" && args[i + 1]) {
      options.outputDir = path.resolve(args[++i]);
    } else if (args[i] === "--environment" && args[i + 1]) {
      options.environment = args[++i];
    }
  }

  if (!options.jsonFile && !options.jsonDir) {
    const defaultDir = path.resolve(__dirname, "..", "cnxgpt-performance-test", "reports");
    if (fs.existsSync(defaultDir)) {
      options.jsonDir = defaultDir;
    }
  }

  if (!options.outputDir) {
    options.outputDir = path.resolve(__dirname, "..", "cnxgpt-performance-test", "pdf-reports");
  }

  return options;
}

// ---------------------------------------------------------------------------
// Resolve JSON files to process
// ---------------------------------------------------------------------------
function resolveJsonFiles(options) {
  if (options.jsonFile) {
    if (!fs.existsSync(options.jsonFile)) {
      throw new Error(`JSON file not found: ${options.jsonFile}`);
    }
    return [options.jsonFile];
  }

  if (options.jsonDir) {
    if (!fs.existsSync(options.jsonDir)) {
      throw new Error(`JSON directory not found: ${options.jsonDir}`);
    }
    return fs
      .readdirSync(options.jsonDir)
      .filter((f) => f.startsWith("summary_") && f.endsWith(".json"))
      .map((f) => path.join(options.jsonDir, f));
  }

  return [];
}

// ---------------------------------------------------------------------------
// Derive test window from k6 summary JSON
// ---------------------------------------------------------------------------
function deriveTestWindow(summaryData) {
  const meta = summaryData._meta || {};
  const metrics = summaryData.metrics || {};
  const bufferMs = parseInt(process.env.TEST_WINDOW_BUFFER_MIN || "5") * 60 * 1000;

  const startMs = meta.timestamp ? new Date(meta.timestamp).getTime() : null;
  if (!startMs) {
    throw new Error("_meta.timestamp missing from summary JSON. Cannot derive test window.");
  }

  const durationMs = metrics.test_duration?.max || metrics.iteration_duration?.max || 5 * 60 * 1000; // fallback: 5 minutes

  const startTime = new Date(startMs - bufferMs).toISOString().replace(".000Z", "Z");
  const endTime = new Date(startMs + durationMs + bufferMs).toISOString().replace(".000Z", "Z");

  return { startTime, endTime };
}

// ---------------------------------------------------------------------------
// Resolve endpoint name from script name
// ---------------------------------------------------------------------------
function resolveEndpoint(meta) {
  const customMap = process.env.ENDPOINT_MAP ? JSON.parse(process.env.ENDPOINT_MAP) : {};
  const map = { ...DEFAULT_ENDPOINT_MAP, ...customMap };
  const script = meta.script || "";
  const matched = map[script] || map[path.basename(script)];

  if (!matched) {
    console.warn(`  ⚠️  No endpoint mapping for script: "${script}".`);
  }
  return matched || null;
}

// ---------------------------------------------------------------------------
// Process a single summary JSON file
// ---------------------------------------------------------------------------
async function processFile(jsonPath, outputDir, envOverride) {
  const fileName = path.basename(jsonPath, ".json");
  console.log(`\n  📄 Processing: ${fileName}`);

  const summaryData = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
  const meta = summaryData._meta || {};

  // Resolve environment — use CLI override, then _meta.environment
  const environmentUrl = envOverride || meta.environment;
  let envConfig;
  try {
    envConfig = resolveEnvironmentConfig(environmentUrl);
  } catch (err) {
    console.error(`  ❌ Skipping ${fileName}: ${err.message}`);
    return null;
  }

  // Derive test window
  let testWindow;
  try {
    testWindow = deriveTestWindow(summaryData);
  } catch (err) {
    console.error(`  ❌ Skipping ${fileName}: ${err.message}`);
    return null;
  }

  const endpointName = resolveEndpoint(meta);
  if (!endpointName) {
    console.warn(`  ⚠️  Skipping ${fileName}: no endpoint mapping found.`);
    return null;
  }

  // Each file gets its own collector scoped to its environment
  const collector = new AppInsightsCollector(envConfig);
  await collector.init();

  // Poll until data is available, checking every 5s up to 75s
  const pollIntervalMs = 5000;
  const pollLimitMs = 75000;
  const pollStart = Date.now();
  let data;
  let attempt = 0;

  while (true) {
    attempt++;
    data = await collector.collect({
      startTime: testWindow.startTime,
      endTime: testWindow.endTime,
      endpointName,
      k6Metrics: summaryData.metrics,
      k6Meta: meta,
    });

    const totalRequests = data?.requestSummary?.totalRequests ?? 0;
    const elapsed = Date.now() - pollStart;

    if (totalRequests > 0) {
      if (attempt > 1) {
        console.log(`  ✅ Data found after ${(elapsed / 1000).toFixed(0)}s (attempt ${attempt})`);
      }
      break;
    }

    if (elapsed + pollIntervalMs > pollLimitMs) {
      console.log(`  ⚠️  No data after ${(elapsed / 1000).toFixed(0)}s — proceeding with available data`);
      break;
    }

    console.log(`  ⏳ No data yet, retrying in 5s... (${(elapsed / 1000).toFixed(0)}s elapsed)`);
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }

  // Generate PDF
  const timestamp = new Date(meta.timestamp || Date.now())
    .toISOString()
    .substring(0, 16)
    .replace("T", "_")
    .replace(/:/g, "-");
  const pdfName = `app-insights-report_${fileName}_${timestamp}.pdf`;
  const pdfPath = path.join(outputDir, pdfName);

  // Save the raw collected data as JSON first (for inline rendering in HTML report)
  // This is done before PDF generation so the HTML report gets data even if PDF fails.
  const jsonName = `app-insights-data_${fileName}.json`;
  const dataJsonPath = path.join(outputDir, jsonName);
  const inlineData = {
    endpointName: data.endpointName,
    testWindow: data.testWindow,
    appInsightsName: data.appInsightsName,
    appServiceName: data.appServiceName,
    requestSummary: data.requestSummary,
    requestTimeline: data.requestTimeline,
    cpuMemoryTimeline: data.cpuMemoryTimeline,
  };
  fs.writeFileSync(dataJsonPath, JSON.stringify(inlineData));
  console.log(`  💾 Data JSON saved: ${jsonName}`);

  // Generate PDF
  console.log(`  📝 Generating PDF: ${pdfName}`);
  const generator = new AppInsightsPdfGenerator(data, pdfPath);
  await generator.generate();

  console.log(`  ✅ PDF saved: ${pdfPath}`);
  return { pdfPath, jsonPath: dataJsonPath, data };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  console.log("🤖 App Insights Report Agent starting...\n");

  const options = parseArgs();
  const jsonFiles = resolveJsonFiles(options);

  if (jsonFiles.length === 0) {
    console.error("❌ No summary JSON files found. Run k6 tests first or provide --json-file.");
    process.exit(1);
  }

  console.log(`📂 Found ${jsonFiles.length} summary file(s) to process.`);
  fs.mkdirSync(options.outputDir, { recursive: true });

  const generated = [];
  for (const jsonFile of jsonFiles) {
    try {
      const result = await processFile(jsonFile, options.outputDir, options.environment);
      if (result) {
        generated.push(result);
      }
    } catch (err) {
      console.error(`  ❌ Failed to process ${path.basename(jsonFile)}: ${err.message}`);
    }
  }

  // Generate combined PDF if there is at least one successful report
  let combinedPdfPath = null;
  if (generated.length >= 1) {
    try {
      const allData = generated.map((r) => r.data);
      const combinedPdfName = `app-insights-combined-report.pdf`;
      combinedPdfPath = path.join(options.outputDir, combinedPdfName);
      console.log(`\n  📋 Generating combined PDF: ${combinedPdfName}`);
      const combinedGenerator = new AppInsightsCombinedPdfGenerator(allData, combinedPdfPath);
      await combinedGenerator.generate();
      console.log(`  ✅ Combined PDF saved: ${combinedPdfPath}`);
    } catch (err) {
      console.error(`  ❌ Failed to generate combined PDF: ${err.message}`);
    }
  }

  console.log(`\n✅ App Insights Report Agent complete.`);
  console.log(`   Generated ${generated.length} report(s):`);
  generated.forEach((r) => {
    console.log(`   - PDF:  ${r.pdfPath}`);
    console.log(`   - Data: ${r.jsonPath}`);
  });
  if (combinedPdfPath) {
    console.log(`   - Combined PDF: ${combinedPdfPath}`);
  }
}

module.exports = { processFile, resolveEnvironmentConfig, resolveEndpoint, deriveTestWindow };

if (require.main === module) {
  main().catch((err) => {
    console.error("💥 Agent crashed:", err.message);
    process.exit(1);
  });
}
