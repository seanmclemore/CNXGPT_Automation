/**
 * Reads K6_COOKIES from .env and runs k6 with --env COOKIES="<value>"
 * Exports JSON summary to cnxgpt-performance-test/reports/ for HTML report generation.
 */
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const reportsDir = path.resolve(__dirname, "..", "..", "reports");
const runIdFile = path.join(reportsDir, ".run-id");

// Get or create a run ID for this batch.
// The run ID expires after 3 hours so a new batch gets a new ID.
function getRunId() {
  if (fs.existsSync(runIdFile)) {
    const content = JSON.parse(fs.readFileSync(runIdFile, "utf-8"));
    const age = Date.now() - new Date(content.created).getTime();
    if (age < 3 * 60 * 60 * 1000) {
      return content.id;
    }
  }
  const id = new Date().toISOString().replace(/:/g, "-").slice(0, 19);
  fs.writeFileSync(runIdFile, JSON.stringify({ id, created: new Date().toISOString() }));
  return id;
}

function readK6CookiesFromEnv() {
  const envPath = path.resolve(__dirname, "..", "..", "..", ".env");
  if (!fs.existsSync(envPath)) {
    return null;
  }
  const content = fs.readFileSync(envPath, "utf-8");
  const lines = content.split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("#") || !trimmed.startsWith("K6_COOKIES=")) {
      continue;
    }
    let value = trimmed.substring("K6_COOKIES=".length);
    // Strip surrounding quotes if present
    if ((value.startsWith("'") && value.endsWith("'")) || (value.startsWith('"') && value.endsWith('"'))) {
      value = value.slice(1, -1);
    }
    return value;
  }
  return null;
}

const args = process.argv.slice(2);
if (!args.length) {
  console.error("Usage: npm run k6 -- <script-name> [k6 flags]");
  console.error("Example: npm run k6 -- list-assistants.pt.js --env scenario=loadTest");
  process.exit(1);
}

const scriptName = args[0];
const extraFlags = args.slice(1);
const cookies = readK6CookiesFromEnv();

if (!cookies) {
  console.error("❌ K6_COOKIES is not set in your .env file.");
  console.error("   Add it like: K6_COOKIES=ai_user=abc; access_token=xyz; ...");
  process.exit(1);
}

if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

const ts = new Date().toISOString().replace(/:/g, "-").slice(0, 19);
const summaryFile = path.join(reportsDir, `${scriptName.replace(".pt.js", "")}_${ts}.json`);
const detailFile = path.join(reportsDir, `${scriptName.replace(".pt.js", "")}_${ts}.jsonl`);
const scriptPath = `cnxgpt-performance-test/scripts/${scriptName}`;

// Detect if this is a breakpointTest
const scenario = extraFlags.reduce((found, flag, i) => {
  if (flag === "--env" && extraFlags[i + 1] && extraFlags[i + 1].startsWith("scenario=")) {
    return extraFlags[i + 1].split("=")[1];
  }
  return found;
}, "smokeTest");

const k6Args = ["run", "--env", `COOKIES=${cookies}`, "--summary-export", summaryFile, ...extraFlags, scriptPath];

// For breakpointTest, stressTest, and journeyTest, also export detailed JSON logs for per-stage analysis
if (scenario === "breakpointTest" || scenario === "stressTest" || scenario === "journeyTest") {
  k6Args.splice(k6Args.indexOf(scriptPath), 0, "--out", `json=${detailFile}`);
}

console.log(`🚀 Running: k6 run ${scriptName}`);
try {
  execFileSync("k6", k6Args, { stdio: "inherit", cwd: process.cwd() });
} catch {
  // k6 exits non-zero when thresholds fail, but summary is still exported
}

// Inject metadata (scenario, script, timestamp) into the JSON summary

// Static description map for known scripts
function generateDescription(script) {
  const descriptions = {
    "list-assistants.pt.js": "User fetches the list of available AI assistants",
    "conversations.pt.js": "User retrieves their conversation history",
    "models.pt.js": "User loads the list of available AI models",
    "endpoints.pt.js": "User fetches the configured API endpoints",
    "user.pt.js": "User retrieves their profile information",
    "access-level.pt.js": "User checks their access level permissions",
    "get-message.pt.js": "User retrieves messages from a conversation",
    "tools.pt.js": "User loads the list of available tools",
    "chat-with-assistant.pt.js": "User sends a chat message to an AI assistant",
    "user-journey.pt.js":
      "Full user journey: 1) browse assistants → 2) load conversation history → 3) read latest conversation messages → 4) send a new chat message → 5) read the response",
  };
  return descriptions[script] || "";
}

(async () => {
  if (fs.existsSync(summaryFile)) {
    const summary = JSON.parse(fs.readFileSync(summaryFile, "utf-8"));

    // Extract breakpoint stage config from env flags
    const getEnvVal = (name, def) =>
      extraFlags.reduce((found, flag, i) => {
        if (flag === "--env" && extraFlags[i + 1] && extraFlags[i + 1].startsWith(`${name}=`)) {
          return parseInt(extraFlags[i + 1].split("=")[1]);
        }
        return found;
      }, def);

    // Resolve the environment URL from --env ENVIRONMENT=... or .env CNXCHAT_URL or default
    const envDefault = (() => {
      const envPath = path.resolve(__dirname, "..", "..", "..", ".env");
      if (fs.existsSync(envPath)) {
        const lines = fs.readFileSync(envPath, "utf-8").split("\n");
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("#") && trimmed.startsWith("CNXCHAT_URL=")) {
            return trimmed.substring("CNXCHAT_URL=".length).replace(/^['"]|['"]$/g, "");
          }
        }
      }
      return "https://qa-01-employee.ixplatform.ai";
    })();
    const environment = extraFlags
      .reduce((found, flag, i) => {
        if (flag === "--env" && extraFlags[i + 1] && extraFlags[i + 1].startsWith("ENVIRONMENT=")) {
          return extraFlags[i + 1].split("=")[1];
        }
        return found;
      }, envDefault)
      .replace(/\/+$/, "");

    summary._meta = {
      script: scriptName,
      scenario: scenario,
      timestamp: new Date().toISOString(),
      runId: getRunId(),
      buildUrl: process.env.BUILD_URL || "Local Run",
      environment: environment,
      description: generateDescription(scriptName),
    };

    // Inject configured VUs from stress-config when running stressTest
    if (scenario === "stressTest") {
      try {
        const stressConfig = require("../../config/stress-config.js");
        if (stressConfig[scriptName]) {
          summary._meta.configuredVUs = stressConfig[scriptName].vus;
        }
      } catch {
        // stress-config not available, skip
      }

      // Inject stress stage metadata
      const vus = summary._meta.configuredVUs || getEnvVal("VUS", 1);
      summary._meta.stressStages = [
        { duration: "2m", targetVUs: Math.round(vus * 0.25), label: "Stage 1 — Ramp to 25%" },
        { duration: "3m", targetVUs: Math.round(vus * 0.25), label: "Stage 2 — Hold at 25%" },
        { duration: "2m", targetVUs: Math.round(vus * 0.75), label: "Stage 3 — Ramp to 75%" },
        { duration: "3m", targetVUs: Math.round(vus * 0.75), label: "Stage 4 — Hold at 75%" },
        { duration: "2m", targetVUs: vus, label: "Stage 5 — Ramp to 100%" },
        { duration: "5m", targetVUs: vus, label: "Stage 6 — Hold at peak" },
        { duration: "2m", targetVUs: 0, label: "Stage 7 — Ramp down" },
      ];
    }

    // Inject journey stage metadata (same shape as stressTest with longer hold times)
    if (scenario === "journeyTest") {
      const vus = summary._meta.configuredVUs || getEnvVal("VUS", 1);
      summary._meta.stressStages = [
        { duration: "2m", targetVUs: Math.round(vus * 0.25), label: "Stage 1 — Ramp to 25%" },
        { duration: "4m", targetVUs: Math.round(vus * 0.25), label: "Stage 2 — Hold at 25%" },
        { duration: "2m", targetVUs: Math.round(vus * 0.75), label: "Stage 3 — Ramp to 75%" },
        { duration: "4m", targetVUs: Math.round(vus * 0.75), label: "Stage 4 — Hold at 75%" },
        { duration: "2m", targetVUs: vus, label: "Stage 5 — Ramp to 100%" },
        { duration: "6m", targetVUs: vus, label: "Stage 6 — Hold at peak" },
        { duration: "2m", targetVUs: 0, label: "Stage 7 — Ramp down" },
      ];
    }

    // Extract env string values
    const getEnvStr = (name, def) =>
      extraFlags.reduce((found, flag, i) => {
        if (flag === "--env" && extraFlags[i + 1] && extraFlags[i + 1].startsWith(`${name}=`)) {
          return extraFlags[i + 1].split("=")[1];
        }
        return found;
      }, def);

    if (scenario === "breakpointTest") {
      summary._meta.stages = [
        {
          duration: getEnvStr("BP_STAGE_1_DURATION", "2m"),
          targetRate: getEnvVal("START_RATE", 10),
          label: "Stage 1 — Warm up",
        },
        {
          duration: getEnvStr("BP_STAGE_2_DURATION", "5m"),
          targetRate: getEnvVal("STAGE_2_RATE", 50),
          label: "Stage 2 — Ramp",
        },
        {
          duration: getEnvStr("BP_STAGE_3_DURATION", "5m"),
          targetRate: getEnvVal("STAGE_3_RATE", 100),
          label: "Stage 3 — Push",
        },
        {
          duration: getEnvStr("BP_STAGE_4_DURATION", "5m"),
          targetRate: getEnvVal("STAGE_4_RATE", 200),
          label: "Stage 4 — Break",
        },
        { duration: getEnvStr("BP_STAGE_5_DURATION", "2m"), targetRate: 0, label: "Stage 5 — Ramp down" },
      ];
      summary._meta.detailFile = detailFile;
    }

    // For breakpointTest, pre-compute per-stage metrics from JSONL and embed in JSON
    if (scenario === "breakpointTest" && fs.existsSync(detailFile) && summary._meta.stages) {
      try {
        const stageBoundaries = [];
        let cumulative = 0;
        for (const stage of summary._meta.stages) {
          const durationSec = parseInt(stage.duration) * (stage.duration.includes("m") ? 60 : 1);
          stageBoundaries.push({ start: cumulative, end: cumulative + durationSec, ...stage });
          cumulative += durationSec;
        }

        const lines = fs.readFileSync(detailFile, "utf-8").split("\n");
        let testStartTime = null;
        const durationPoints = [];
        const failPoints = [];

        for (const line of lines) {
          if (!line.trim()) {
            continue;
          }
          try {
            const entry = JSON.parse(line);
            if (entry.type === "Point" && entry.metric === "http_req_duration") {
              const ts = new Date(entry.data.time).getTime();
              if (!testStartTime) {
                testStartTime = ts;
              }
              durationPoints.push({ elapsed: (ts - testStartTime) / 1000, duration: entry.data.value });
            }
            if (entry.type === "Point" && entry.metric === "http_req_failed") {
              const ts = new Date(entry.data.time).getTime();
              if (!testStartTime) {
                testStartTime = ts;
              }
              failPoints.push({ elapsed: (ts - testStartTime) / 1000, failed: entry.data.value === 1 });
            }
          } catch {
            // skip malformed lines
          }
        }

        if (durationPoints.length > 0) {
          const stageResults = stageBoundaries.map((stage) => {
            const stagePoints = durationPoints.filter((p) => p.elapsed >= stage.start && p.elapsed < stage.end);
            const durations = stagePoints.map((p) => p.duration);
            if (durations.length === 0) {
              return {
                label: stage.label,
                duration: stage.duration,
                targetRate: stage.targetRate,
                requests: 0,
                avg: 0,
                min: 0,
                max: 0,
                p95: 0,
                errors: 0,
                errorRate: "0.0",
                reqPerSec: "0.0",
              };
            }
            durations.sort((a, b) => a - b);
            const sum = durations.reduce((a, b) => a + b, 0);
            const durationSec = stage.end - stage.start;
            const stageFails = failPoints.filter((p) => p.elapsed >= stage.start && p.elapsed < stage.end);
            const failCount = stageFails.filter((p) => p.failed).length;
            return {
              label: stage.label,
              duration: stage.duration,
              targetRate: stage.targetRate,
              requests: durations.length,
              avg: sum / durations.length,
              min: durations[0],
              max: durations[durations.length - 1],
              p95: durations[Math.floor(durations.length * 0.95)],
              errors: failCount,
              errorRate: stageFails.length > 0 ? ((failCount / stageFails.length) * 100).toFixed(1) : "0.0",
              reqPerSec: (durations.length / durationSec).toFixed(1),
            };
          });

          let breakpointStage = null;
          for (const stage of stageResults) {
            if (parseFloat(stage.errorRate) > 5 || stage.avg > 10000) {
              breakpointStage = stage.label;
              break;
            }
          }

          summary._meta.breakpoint = { stageResults, breakpointStage };
          console.log(
            breakpointStage
              ? `  ⚠️  Breakpoint identified at: ${breakpointStage}`
              : "  ✅ No breakpoint detected — all stages within thresholds"
          );
        }
      } catch (err) {
        console.error(`  ⚠️  Breakpoint analysis skipped: ${err.message}`);
      }
    }

    // For stressTest and journeyTest, pre-compute per-stage metrics from JSONL and embed in JSON
    if (
      (scenario === "stressTest" || scenario === "journeyTest") &&
      fs.existsSync(detailFile) &&
      summary._meta.stressStages
    ) {
      try {
        const stageBoundaries = [];
        let cumulative = 0;
        for (const stage of summary._meta.stressStages) {
          const durationSec = parseInt(stage.duration) * (stage.duration.includes("m") ? 60 : 1);
          stageBoundaries.push({ start: cumulative, end: cumulative + durationSec, ...stage });
          cumulative += durationSec;
        }

        const lines = fs.readFileSync(detailFile, "utf-8").split("\n");
        let testStartTime = null;
        const durationPoints = [];
        const failPoints = [];

        for (const line of lines) {
          if (!line.trim()) {
            continue;
          }
          try {
            const entry = JSON.parse(line);
            if (entry.type === "Point" && entry.metric === "http_req_duration") {
              const ts = new Date(entry.data.time).getTime();
              if (!testStartTime) {
                testStartTime = ts;
              }
              durationPoints.push({ elapsed: (ts - testStartTime) / 1000, duration: entry.data.value });
            }
            if (entry.type === "Point" && entry.metric === "http_req_failed") {
              const ts = new Date(entry.data.time).getTime();
              if (!testStartTime) {
                testStartTime = ts;
              }
              failPoints.push({ elapsed: (ts - testStartTime) / 1000, failed: entry.data.value === 1 });
            }
          } catch {
            // skip
          }
        }

        if (durationPoints.length > 0) {
          const stageResults = stageBoundaries.map((stage) => {
            const stagePoints = durationPoints.filter((p) => p.elapsed >= stage.start && p.elapsed < stage.end);
            const durations = stagePoints.map((p) => p.duration);
            if (durations.length === 0) {
              return {
                label: stage.label,
                duration: stage.duration,
                targetVUs: stage.targetVUs,
                requests: 0,
                avg: 0,
                min: 0,
                max: 0,
                p95: 0,
                errors: 0,
                errorRate: "0.0",
                reqPerSec: "0.0",
              };
            }
            durations.sort((a, b) => a - b);
            const sum = durations.reduce((a, b) => a + b, 0);
            const durationSec = stage.end - stage.start;
            const stageFails = failPoints.filter((p) => p.elapsed >= stage.start && p.elapsed < stage.end);
            const failCount = stageFails.filter((p) => p.failed).length;
            return {
              label: stage.label,
              duration: stage.duration,
              targetVUs: stage.targetVUs,
              requests: durations.length,
              avg: sum / durations.length,
              min: durations[0],
              max: durations[durations.length - 1],
              p95: durations[Math.floor(durations.length * 0.95)],
              errors: failCount,
              errorRate: stageFails.length > 0 ? ((failCount / stageFails.length) * 100).toFixed(1) : "0.0",
              reqPerSec: (durations.length / durationSec).toFixed(1),
            };
          });

          let failedStage = null;
          for (const stage of stageResults) {
            if (parseFloat(stage.errorRate) > 5 || stage.avg > 10000) {
              failedStage = stage.label;
              break;
            }
          }

          // Determine max supported VUs: the highest stage target that didn't fail
          let maxSupportedVUs = 0;
          for (const stage of stageResults) {
            const isFail = parseFloat(stage.errorRate) > 5 || stage.avg > 10000;
            if (!isFail && stage.targetVUs > 0 && stage.requests > 0) {
              maxSupportedVUs = stage.targetVUs;
            }
          }

          summary._meta.stress = { stageResults, failedStage, maxSupportedVUs };
          console.log(
            failedStage
              ? `  ⚠️  Stress failure at: ${failedStage} (max supported: ${maxSupportedVUs} VUs)`
              : `  ✅ No stress failure — all stages passed (up to ${maxSupportedVUs} VUs)`
          );
        }
      } catch (err) {
        console.error(`  ⚠️  Stress analysis skipped: ${err.message}`);
      }
    }

    fs.writeFileSync(summaryFile, JSON.stringify(summary));

    // Run AI analysis on this test result
    const { PerformanceAnalyzer } = require("../../../agents/lib/ai-performance-analyzer.js");
    const apiKey = process.env.OPENAI_API_KEY;
    if (apiKey) {
      console.log("🧠 Running AI analysis...");
      const analyzer = new PerformanceAnalyzer(apiKey);
      await analyzer
        .analyzeResult(summary)
        .then((analysis) => {
          summary._meta.analysis = analysis;
          fs.writeFileSync(summaryFile, JSON.stringify(summary));
          console.log(`  ✅ AI: [${analysis.severity}] ${analysis.observation}`);
        })
        .catch((err) => {
          console.error(`  ⚠️  AI analysis skipped: ${err.message}`);
        });
    }

    // Generate App Insights PDF + data JSON (requires Azure CLI auth: az login)
    try {
      const { processFile } = require("../../../agents/app-insights-report.js");

      if (summary._meta.environment) {
        console.log("📊 Generating App Insights report...");
        const outputDir = path.join(reportsDir, "pdf");
        if (!fs.existsSync(outputDir)) {
          fs.mkdirSync(outputDir, { recursive: true });
        }

        const result = await processFile(summaryFile, outputDir);
        if (result) {
          const runId = summary._meta.runId || getRunId();
          const pdfName = path.basename(result.pdfPath);
          const dataName = path.basename(result.jsonPath);
          summary._meta.appInsightsPdf = `${runId}/pdf/${pdfName}`;
          summary._meta.appInsightsData = `${runId}/app-insights/${dataName}`;
          fs.writeFileSync(summaryFile, JSON.stringify(summary));
          console.log(`  ✅ PDF: ${result.pdfPath}`);
          console.log(`  ✅ Data: ${result.jsonPath}`);
        }
      }
    } catch (err) {
      console.error(`  ⚠️  App Insights report skipped: ${err.message}`);
    }

    // Auto-generate HTML report
    const { generateReport } = require("./generate-report.js");
    generateReport();
  } else {
    // No summary file — still generate report from existing files
    const { generateReport } = require("./generate-report.js");
    generateReport();
  }
})();
