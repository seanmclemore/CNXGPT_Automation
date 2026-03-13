import { writeFileSync, mkdirSync, existsSync } from "fs";
import { resolve } from "path";

/**
 * Generates formatted analysis reports in both terminal and markdown formats.
 */
export class ReportGenerator {
  constructor(outputDir) {
    this.outputDir = resolve(outputDir);

    if (!existsSync(this.outputDir)) {
      mkdirSync(this.outputDir, { recursive: true });
    }
  }

  /**
   * Print the analysis results to the terminal with colors.
   * @param {Array} analyzedFailures - Failures with AI analysis
   * @param {Array} flakyTests - Flaky tests with AI analysis
   * @param {object} summary - Test run summary
   */
  printToTerminal(analyzedFailures, flakyTests, summary) {
    console.log("\n" + "=".repeat(80));
    console.log("🤖 FLAKY TEST ANALYSIS AGENT — REPORT");
    console.log("=".repeat(80));

    // Summary
    console.log(`\n📊 Execution Summary:`);
    console.log(
      `   Total: ${summary.total} | ✅ Passed: ${summary.passed} | ❌ Failed: ${summary.failed} | ⚠️  Flaky: ${summary.flaky} | ⏭️  Skipped: ${summary.skipped}`
    );
    console.log(`   ⏱️  Duration: ${(summary.duration / 1000).toFixed(1)}s`);

    // Failures
    if (analyzedFailures.length > 0) {
      console.log(`\n${"─".repeat(80)}`);
      console.log(`❌ FAILURES (${analyzedFailures.length})`);
      console.log(`${"─".repeat(80)}`);

      for (const f of analyzedFailures) {
        this._printFailure(f);
      }
    }

    // Flaky tests
    if (flakyTests.length > 0) {
      console.log(`\n${"─".repeat(80)}`);
      console.log(`⚠️  FLAKY TESTS (${flakyTests.length})`);
      console.log(`${"─".repeat(80)}`);

      for (const f of flakyTests) {
        this._printFailure(f);
      }
    }

    if (analyzedFailures.length === 0 && flakyTests.length === 0) {
      console.log("\n🎉 All tests passed! No issues to analyze.\n");
    }

    console.log("\n" + "=".repeat(80));
  }

  /**
   * Print a single failure analysis to the terminal.
   */
  _printFailure(failure) {
    const a = failure.analysis || {};
    const categoryIcon = this._getCategoryIcon(a.category);

    console.log(`\n  ${categoryIcon} ${failure.fullTitle}`);
    console.log(`     File: ${failure.file}:${failure.line || "?"}`);
    console.log(`     Category: ${a.category || "unknown"} | Confidence: ${a.confidence || "?"}`);
    console.log(`     Root Cause: ${a.rootCause || "Unknown"}`);
    console.log(`     Suggestion: ${a.suggestion || "Manual review required"}`);

    if (a.codeSnippet) {
      console.log(`     Fix:`);
      const lines = a.codeSnippet.split("\n");
      for (const line of lines) {
        console.log(`       ${line}`);
      }
    }

    // Show error excerpt
    if (failure.errors?.length > 0) {
      const errorMsg = failure.errors[0].message || "";
      const truncated = errorMsg.length > 200 ? errorMsg.substring(0, 200) + "..." : errorMsg;
      console.log(`     Error: ${truncated}`);
    }
  }

  /**
   * Generate a markdown report file.
   * @param {Array} analyzedFailures
   * @param {Array} flakyTests
   * @param {object} summary
   * @returns {string} Path to the generated report
   */
  generateMarkdown(analyzedFailures, flakyTests, summary) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filename = `analysis-${timestamp}.md`;
    const filePath = resolve(this.outputDir, filename);

    const md = [];

    md.push("# 🤖 Flaky Test Analysis Report");
    md.push(`\n**Generated:** ${new Date().toLocaleString()}`);
    md.push(`**Duration:** ${(summary.duration / 1000).toFixed(1)}s\n`);

    // Summary table
    md.push("## 📊 Summary\n");
    md.push("| Metric | Count |");
    md.push("|--------|-------|");
    md.push(`| Total | ${summary.total} |`);
    md.push(`| ✅ Passed | ${summary.passed} |`);
    md.push(`| ❌ Failed | ${summary.failed} |`);
    md.push(`| ⚠️ Flaky | ${summary.flaky} |`);
    md.push(`| ⏭️ Skipped | ${summary.skipped} |`);

    // Failures
    if (analyzedFailures.length > 0) {
      md.push("\n## ❌ Failures\n");
      for (const f of analyzedFailures) {
        md.push(this._formatFailureMarkdown(f));
      }
    }

    // Flaky
    if (flakyTests.length > 0) {
      md.push("\n## ⚠️ Flaky Tests\n");
      for (const f of flakyTests) {
        md.push(this._formatFailureMarkdown(f));
      }
    }

    if (analyzedFailures.length === 0 && flakyTests.length === 0) {
      md.push("\n## 🎉 All tests passed!\n\nNo issues to analyze.\n");
    }

    writeFileSync(filePath, md.join("\n"), "utf-8");
    return filePath;
  }

  /**
   * Format a single failure for markdown output.
   */
  _formatFailureMarkdown(failure) {
    const a = failure.analysis || {};
    const lines = [];

    lines.push(`### ${this._getCategoryIcon(a.category)} ${failure.fullTitle}\n`);
    lines.push(`| Property | Value |`);
    lines.push(`|----------|-------|`);
    lines.push(`| **File** | \`${failure.file}:${failure.line || "?"}\` |`);
    lines.push(`| **Category** | \`${a.category || "unknown"}\` |`);
    lines.push(`| **Confidence** | ${a.confidence || "?"} |`);
    lines.push(`| **Retries** | ${failure.retries} |`);
    lines.push(`| **Duration** | ${failure.duration}ms |`);

    lines.push(`\n**Root Cause:** ${a.rootCause || "Unknown"}\n`);
    lines.push(`**Suggestion:** ${a.suggestion || "Manual review required"}\n`);

    if (a.codeSnippet) {
      lines.push("**Suggested Fix:**\n");
      lines.push("```javascript");
      lines.push(a.codeSnippet);
      lines.push("```\n");
    }

    if (failure.errors?.length > 0) {
      lines.push("<details>");
      lines.push("<summary>Error Details</summary>\n");
      lines.push("```");
      lines.push(failure.errors[0].message || "No error message");
      if (failure.errors[0].stack) {
        lines.push("\n" + failure.errors[0].stack.substring(0, 2000));
      }
      lines.push("```");
      lines.push("</details>\n");
    }

    return lines.join("\n");
  }

  /**
   * Get the emoji icon for a failure category.
   */
  _getCategoryIcon(category) {
    const icons = {
      "strict-mode": "🔴",
      timing: "🟡",
      "backend-delay": "🟠",
      locator: "🔵",
      "test-data": "🟣",
      "real-bug": "🟢",
      infrastructure: "⚪",
      unknown: "❓",
    };
    return icons[category] || "❓";
  }
}
