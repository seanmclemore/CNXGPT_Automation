/**
 * @module Flaky Test Analysis Agent
 *
 * Analyzes Playwright test execution results, identifies flaky tests,
 * classifies failure root causes using AI, and generates actionable fix suggestions.
 *
 * Usage:
 *   node agents/analyze-results.js
 *   node agents/analyze-results.js --report path/to/results.json
 *   node agents/analyze-results.js --no-ai    (skip AI analysis, just show parsed failures)
 *
 * @author Automation Team
 */

import { resolve } from "path";
import * as dotenv from "dotenv";
import { ReportParser } from "./lib/report-parser.js";
import { ContextCollector } from "./lib/context-collector.js";
import { AIAnalyzer } from "./lib/ai-analyzer.js";
import { ReportGenerator } from "./lib/report-generator.js";

dotenv.config();

const PROJECT_ROOT = resolve(import.meta.dirname, "..");
const DEFAULT_REPORT = resolve(PROJECT_ROOT, "test-results/results.json");
const REPORTS_DIR = resolve(import.meta.dirname, "reports");

/**
 * Parse command-line arguments.
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    reportPath: DEFAULT_REPORT,
    noAi: false,
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--report" && args[i + 1]) {
      options.reportPath = resolve(args[i + 1]);
      i++;
    } else if (args[i] === "--no-ai") {
      options.noAi = true;
    }
  }

  return options;
}

/**
 * Main execution flow.
 */
async function main() {
  const options = parseArgs();

  console.log("🤖 Flaky Test Analysis Agent starting...\n");

  // Step 1: Parse the report
  console.log(`📂 Reading report: ${options.reportPath}`);
  let parser;
  try {
    parser = new ReportParser(options.reportPath);
  } catch (err) {
    console.error(`\n❌ ${err.message}`);
    console.error(`\n💡 Make sure the JSON reporter is enabled in playwright.config.js:`);
    console.error(`   ["json", { outputFile: "test-results/results.json" }]`);
    console.error(`\n   Then run your tests before running this agent.`);
    process.exit(1);
  }

  const results = parser.parse();
  console.log(parser.getOverview());

  const allIssues = [...results.failures, ...results.flaky];

  if (allIssues.length === 0) {
    console.log("\n🎉 All tests passed! Nothing to analyze.");
  }

  // Step 2: Collect source code context
  let analyzedFailures = results.failures;
  let analyzedFlaky = results.flaky;

  if (allIssues.length > 0) {
    console.log(`\n📝 Collecting source code context for ${allIssues.length} issue(s)...`);
    const collector = new ContextCollector(PROJECT_ROOT);
    const enrichedFailures = collector.collectContext(results.failures);
    const enrichedFlaky = collector.collectContext(results.flaky);

    // Step 3: AI analysis (if enabled)
    analyzedFailures = enrichedFailures;
    analyzedFlaky = enrichedFlaky;

    if (!options.noAi) {
      const apiKey = process.env.OPENAI_API_KEY;

      if (!apiKey) {
        console.warn("\n⚠️  OPENAI_API_KEY not found in .env — skipping AI analysis.");
        console.warn("   Add OPENAI_API_KEY=sk-... to your .env file to enable AI suggestions.\n");
        console.warn("   Running in parse-only mode...\n");
      } else {
        console.log(`\n🧠 Running AI analysis on ${allIssues.length} issue(s)...`);
        const analyzer = new AIAnalyzer(apiKey);

        if (enrichedFailures.length > 0) {
          console.log(`\n  Analyzing ${enrichedFailures.length} failure(s):`);
          analyzedFailures = await analyzer.analyzeFailures(enrichedFailures, results.summary);
        }

        if (enrichedFlaky.length > 0) {
          console.log(`\n  Analyzing ${enrichedFlaky.length} flaky test(s):`);
          analyzedFlaky = await analyzer.analyzeFailures(enrichedFlaky, results.summary);
        }
      }
    } else {
      console.log("\n⏭️  AI analysis skipped (--no-ai flag).");
    }
  }

  // Step 4: Generate reports
  const reporter = new ReportGenerator(REPORTS_DIR);

  // Terminal output
  reporter.printToTerminal(analyzedFailures, analyzedFlaky, results.summary);

  // Markdown file
  const mdPath = reporter.generateMarkdown(analyzedFailures, analyzedFlaky, results.summary);
  console.log(`\n📄 Full report saved to: ${mdPath}`);
  console.log("🤖 Analysis complete.\n");
}

main().catch((err) => {
  console.error("💥 Agent crashed:", err.message);
  process.exit(1);
});
