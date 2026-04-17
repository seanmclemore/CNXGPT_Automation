/**
 * Refreshes App Insights data for all recent local test summary files.
 * Run this 2-3 minutes after completing tests to get server-side metrics.
 *
 * Usage:
 *   npm run k6:insights
 */
const fs = require("fs");
const path = require("path");

const reportsDir = path.resolve(__dirname, "..", "..", "reports");
const { processFile } = require("../../../agents/app-insights-report.js");
const { generateReport } = require("./generate-report.js");

async function main() {
  const summaryFiles = fs
    .readdirSync(reportsDir)
    .filter((f) => f.endsWith(".json") && !f.startsWith("."))
    .map((f) => path.join(reportsDir, f))
    .sort()
    .reverse();

  if (!summaryFiles.length) {
    console.error("❌ No summary files found in reports/");
    process.exit(1);
  }

  // Only refresh files from the current run (last 3 hours)
  const cutoff = Date.now() - 3 * 60 * 60 * 1000;
  const recent = summaryFiles.filter((f) => fs.statSync(f).mtimeMs > cutoff);

  if (!recent.length) {
    console.log("⚠️  No test files from the last 3 hours. Run tests first.");
    process.exit(0);
  }

  console.log(`📊 Refreshing App Insights for ${recent.length} test(s)...\n`);

  const outputDir = path.join(reportsDir, "pdf");
  fs.mkdirSync(outputDir, { recursive: true });

  for (const summaryFile of recent) {
    const name = path.basename(summaryFile, ".json");
    try {
      const result = await processFile(summaryFile, outputDir);
      if (result) {
        const summary = JSON.parse(fs.readFileSync(summaryFile, "utf-8"));
        const runId = summary._meta?.runId || "local";
        summary._meta.appInsightsPdf = `${runId}/pdf/${path.basename(result.pdfPath)}`;
        summary._meta.appInsightsData = `${runId}/app-insights/${path.basename(result.jsonPath)}`;
        fs.writeFileSync(summaryFile, JSON.stringify(summary));
        console.log(`  ✅ ${name}`);
      } else {
        console.log(`  ⚠️  ${name} — no data`);
      }
    } catch (err) {
      console.error(`  ❌ ${name}: ${err.message}`);
    }
  }

  generateReport();
  console.log("\n✅ Report refreshed with App Insights data.");
}

main().catch((err) => {
  console.error("💥", err.message);
  process.exit(1);
});
