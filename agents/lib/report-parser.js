import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

/**
 * Parses Playwright JSON test results into a structured format.
 * Extracts failed, flaky, and passed test details.
 */
export class ReportParser {
  constructor(reportPath) {
    this.reportPath = resolve(reportPath);

    if (!existsSync(this.reportPath)) {
      throw new Error(`Report file not found: ${this.reportPath}`);
    }

    this.rawReport = JSON.parse(readFileSync(this.reportPath, "utf-8"));
  }

  /**
   * Parse the Playwright JSON report and return structured results.
   * @returns {{ summary: object, failures: Array, flaky: Array, passed: Array }}
   */
  parse() {
    const results = {
      summary: {
        total: 0,
        passed: 0,
        failed: 0,
        flaky: 0,
        skipped: 0,
        duration: 0,
      },
      failures: [],
      flaky: [],
      passed: [],
    };

    const suites = this.rawReport.suites || [];
    this._traverseSuites(suites, results);

    results.summary.duration = this.rawReport.stats?.duration || 0;

    return results;
  }

  /**
   * Recursively traverse test suites and extract test results.
   */
  _traverseSuites(suites, results) {
    for (const suite of suites) {
      if (suite.specs) {
        for (const spec of suite.specs) {
          this._processSpec(spec, suite, results);
        }
      }

      if (suite.suites) {
        this._traverseSuites(suite.suites, results);
      }
    }
  }

  /**
   * Process a single test spec and categorize it.
   */
  _processSpec(spec, suite, results) {
    for (const test of spec.tests || []) {
      results.summary.total++;

      const testResult = this._extractTestResult(spec, suite, test);

      if (test.status === "expected") {
        results.summary.passed++;
        results.passed.push(testResult);
      } else if (test.status === "flaky") {
        results.summary.flaky++;
        results.flaky.push(testResult);
      } else if (test.status === "unexpected") {
        results.summary.failed++;
        results.failures.push(testResult);
      } else if (test.status === "skipped") {
        results.summary.skipped++;
      }
    }
  }

  /**
   * Extract detailed test result information.
   */
  _extractTestResult(spec, suite, test) {
    const lastResult = test.results?.[test.results.length - 1] || {};
    const allResults = test.results || [];

    // Collect errors from all attempts
    const errors = allResults
      .filter((r) => r.status === "failed" || r.status === "timedOut")
      .map((r) => ({
        message: r.error?.message || "Unknown error",
        stack: r.error?.stack || "",
        snippet: r.error?.snippet || "",
      }));

    // Collect attachments (screenshots, traces)
    const attachments = allResults.flatMap(
      (r) =>
        r.attachments?.map((a) => ({
          name: a.name,
          contentType: a.contentType,
          path: a.path || null,
        })) || []
    );

    return {
      title: spec.title,
      fullTitle: `${suite.title} › ${spec.title}`,
      file: spec.file || suite.file || "unknown",
      line: spec.line || 0,
      status: test.status,
      duration: lastResult.duration || 0,
      retries: allResults.length - 1,
      errors,
      attachments,
      tags: spec.tags || [],
      projectName: test.projectName || "",
    };
  }

  /**
   * Get a quick overview string of the results.
   */
  getOverview() {
    const r = this.parse();
    const lines = [
      `📊 Test Execution Summary`,
      `   Total: ${r.summary.total}`,
      `   ✅ Passed: ${r.summary.passed}`,
      `   ❌ Failed: ${r.summary.failed}`,
      `   ⚠️  Flaky: ${r.summary.flaky}`,
      `   ⏭️  Skipped: ${r.summary.skipped}`,
      `   ⏱️  Duration: ${(r.summary.duration / 1000).toFixed(1)}s`,
    ];
    return lines.join("\n");
  }
}
