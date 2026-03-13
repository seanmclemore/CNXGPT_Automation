import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

/**
 * Collects source code context around test failures to provide
 * the AI analyzer with enough information to suggest fixes.
 */
export class ContextCollector {
  constructor(projectRoot) {
    this.projectRoot = resolve(projectRoot);
  }

  /**
   * For each failure, collect relevant source code context.
   * @param {Array} failures - Array of failure objects from ReportParser
   * @returns {Array} Enriched failure objects with source code context
   */
  collectContext(failures) {
    return failures.map((failure) => ({
      ...failure,
      sourceContext: this._getSourceContext(failure),
      componentContext: this._getComponentContext(failure),
    }));
  }

  /**
   * Read source code around the failing test.
   */
  _getSourceContext(failure) {
    const filePath = this._resolveTestFile(failure.file);

    if (!filePath || !existsSync(filePath)) {
      return { file: failure.file, content: null, error: "File not found" };
    }

    try {
      const content = readFileSync(filePath, "utf-8");
      const lines = content.split("\n");
      const errorLine = failure.line || this._findErrorLine(failure);

      // Get surrounding context (30 lines before and after)
      const start = Math.max(0, errorLine - 30);
      const end = Math.min(lines.length, errorLine + 30);
      const contextLines = lines.slice(start, end);

      return {
        file: filePath,
        startLine: start + 1,
        endLine: end,
        content: contextLines.join("\n"),
      };
    } catch (err) {
      return { file: filePath, content: null, error: err.message };
    }
  }

  /**
   * Extract component/page object code referenced in the error stack.
   */
  _getComponentContext(failure) {
    const contexts = [];
    const stackFiles = this._extractFilesFromStack(failure);

    for (const { file, line } of stackFiles) {
      const fullPath = this._resolveProjectFile(file);
      if (!fullPath || !existsSync(fullPath)) {
        continue;
      }

      try {
        const content = readFileSync(fullPath, "utf-8");
        const lines = content.split("\n");
        const start = Math.max(0, line - 15);
        const end = Math.min(lines.length, line + 15);

        contexts.push({
          file: fullPath.replace(this.projectRoot + "/", ""),
          startLine: start + 1,
          endLine: end,
          content: lines.slice(start, end).join("\n"),
        });
      } catch {
        // Skip files that can't be read
      }
    }

    return contexts;
  }

  /**
   * Extract file paths and line numbers from error stack traces.
   */
  _extractFilesFromStack(failure) {
    const files = [];
    const stackPattern = /at\s+.*?\(?((?:\/|\.\.\/|\.\/)[^:)]+):(\d+):\d+\)?/g;

    for (const error of failure.errors || []) {
      const stack = error.stack || "";
      let match;

      while ((match = stackPattern.exec(stack)) !== null) {
        const file = match[1];
        const line = parseInt(match[2], 10);

        // Skip node_modules and playwright internals
        if (file.includes("node_modules") || file.includes("playwright")) {
          continue;
        }

        files.push({ file, line });
      }
    }

    // Deduplicate
    const seen = new Set();
    return files.filter((f) => {
      const key = `${f.file}:${f.line}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  /**
   * Resolve a test file path relative to the project.
   */
  _resolveTestFile(file) {
    if (!file) {
      return null;
    }

    // Try direct path
    const direct = resolve(this.projectRoot, file);
    if (existsSync(direct)) {
      return direct;
    }

    // Try under tests/
    const underTests = resolve(this.projectRoot, "tests", file);
    if (existsSync(underTests)) {
      return underTests;
    }

    return null;
  }

  /**
   * Resolve a project file from a stack trace path.
   */
  _resolveProjectFile(file) {
    if (!file) {
      return null;
    }

    // Handle relative paths from stack traces
    const candidates = [
      resolve(this.projectRoot, file),
      resolve(this.projectRoot, file.replace(/^\.\.\//, "")),
      resolve(this.projectRoot, file.replace(/^\.\//, "")),
    ];

    for (const candidate of candidates) {
      if (existsSync(candidate)) {
        return candidate;
      }
    }

    return null;
  }

  /**
   * Try to find the error line from error messages.
   */
  _findErrorLine(failure) {
    for (const error of failure.errors || []) {
      const lineMatch = error.message?.match(/:(\d+):\d+/);
      if (lineMatch) {
        return parseInt(lineMatch[1], 10);
      }
    }
    return 1;
  }
}
