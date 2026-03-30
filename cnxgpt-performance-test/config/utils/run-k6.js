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

// For breakpointTest, also export detailed JSON logs for per-stage analysis
if (scenario === "breakpointTest") {
  k6Args.splice(k6Args.indexOf(scriptPath), 0, "--out", `json=${detailFile}`);
}

console.log(`🚀 Running: k6 run ${scriptName}`);
try {
  execFileSync("k6", k6Args, { stdio: "inherit", cwd: process.cwd() });
} catch {
  // k6 exits non-zero when thresholds fail, but summary is still exported
}

// Inject metadata (scenario, script, timestamp) into the JSON summary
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

    summary._meta = {
      script: scriptName,
      scenario: scenario,
      timestamp: new Date().toISOString(),
      runId: getRunId(),
      buildUrl: process.env.BUILD_URL || "Local Run",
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

          // Auto-generate HTML report after AI analysis
          const { generateReport } = require("./generate-report.js");
          generateReport();
        })
        .catch((err) => {
          console.error(`  ⚠️  AI analysis skipped: ${err.message}`);
          const { generateReport } = require("./generate-report.js");
          generateReport();
        });
    } else {
      // Auto-generate HTML report without AI
      const { generateReport } = require("./generate-report.js");
      generateReport();
    }
  } else {
    // No summary file — still generate report from existing files
    const { generateReport } = require("./generate-report.js");
    generateReport();
  }
})();
