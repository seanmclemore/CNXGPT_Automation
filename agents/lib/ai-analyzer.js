import OpenAI from "openai";

/**
 * AI-powered analyzer that uses OpenAI (ChatGPT) to classify test failures
 * and generate actionable fix suggestions.
 */
export class AIAnalyzer {
  constructor(apiKey) {
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is required. Add it to your .env file:\nOPENAI_API_KEY=sk-...");
    }

    this.client = new OpenAI({ apiKey });
    this.model = "gpt-4o";
  }

  /**
   * Analyze an array of enriched failure objects and return AI-generated analysis.
   * @param {Array} enrichedFailures - Failures with source/component context
   * @param {{ total: number, passed: number, failed: number, flaky: number }} summary
   * @returns {Promise<Array>} Analysis results for each failure
   */
  async analyzeFailures(enrichedFailures, summary) {
    if (enrichedFailures.length === 0) {
      return [];
    }

    const results = [];

    for (const failure of enrichedFailures) {
      try {
        console.log(`  🔍 Analyzing: ${failure.title}...`);
        const analysis = await this._analyzeSingleFailure(failure, summary);
        results.push({
          ...failure,
          analysis,
        });
      } catch (err) {
        const isQuotaError = err.status === 429 || err.message?.includes("429");
        if (isQuotaError) {
          console.error("\n  🚫 OpenAI quota exceeded — stopping AI analysis for remaining tests.");
          console.error("     Check your plan at: https://platform.openai.com/settings/organization/billing\n");
          results.push({ ...failure, analysis: this._fallbackAnalysis(err.message) });
          // Push remaining failures without AI analysis
          const remaining = enrichedFailures.slice(results.length);
          for (const r of remaining) {
            results.push({ ...r, analysis: this._fallbackAnalysis("Skipped — quota exceeded") });
          }
          return results;
        }
        console.error(`  ⚠️  Failed to analyze "${failure.title}": ${err.message}`);
        results.push({ ...failure, analysis: this._fallbackAnalysis(err.message) });
      }
    }

    return results;
  }

  /**
   * Return a default analysis object when AI is unavailable.
   */
  _fallbackAnalysis(reason) {
    return {
      category: "unknown",
      rootCause: `AI analysis unavailable: ${reason}`,
      suggestion: "Manual review required.",
      confidence: "low",
      codeSnippet: null,
    };
  }

  /**
   * Analyze a single test failure using OpenAI ChatGPT.
   */
  async _analyzeSingleFailure(failure, summary) {
    const prompt = this._buildPrompt(failure, summary);

    const response = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: 2000,
      messages: [
        { role: "system", content: this._getSystemPrompt() },
        { role: "user", content: prompt },
      ],
    });

    const text = response.choices?.[0]?.message?.content || "";
    return this._parseAnalysisResponse(text);
  }

  /**
   * System prompt that defines the AI's role and output format.
   */
  _getSystemPrompt() {
    return `You are an expert Playwright test automation engineer. You analyze test failures and provide actionable fixes.

You have deep knowledge of:
- Playwright's locator strategies, strict mode, auto-waiting
- Common flaky test patterns (race conditions, timing issues, strict mode violations)
- Page Object Model patterns
- Browser automation best practices

When analyzing a failure, you must respond in EXACTLY this JSON format (no markdown, no backticks, just raw JSON):

{
  "category": "strict-mode | timing | backend-delay | locator | test-data | real-bug | infrastructure",
  "rootCause": "Clear explanation of what caused the failure",
  "suggestion": "Step-by-step fix instructions",
  "confidence": "high | medium | low",
  "codeSnippet": "The exact code fix if applicable, or null"
}

Category definitions:
- strict-mode: Locator matched multiple elements (e.g., missing .first())
- timing: Element not ready/visible when interacted with (missing waitFor, premature action)
- backend-delay: Data not available after create/update/reload (API propagation delay)
- locator: Selector doesn't match any element (wrong ID, changed DOM structure)
- test-data: Shared/conflicting test data between parallel tests
- real-bug: Actual application bug, not a test issue
- infrastructure: Network, auth, environment issues`;
  }

  /**
   * Build the analysis prompt for a specific failure.
   */
  _buildPrompt(failure, summary) {
    const errorDetails = failure.errors
      .map(
        (e, i) =>
          `Error ${i + 1}:\nMessage: ${e.message}\n${e.stack ? `Stack:\n${e.stack.substring(0, 1500)}` : ""}${e.snippet ? `\nCode snippet:\n${e.snippet}` : ""}`
      )
      .join("\n\n");

    const sourceCode = failure.sourceContext?.content
      ? `\nTest source code (lines ${failure.sourceContext.startLine}-${failure.sourceContext.endLine}):\n${failure.sourceContext.content}`
      : "";

    const componentCode = failure.componentContext
      ?.map((c) => `\nComponent: ${c.file} (lines ${c.startLine}-${c.endLine}):\n${c.content}`)
      .join("\n");

    return `Analyze this Playwright test failure:

Test: ${failure.fullTitle}
File: ${failure.file}
Status: ${failure.status}
Retries attempted: ${failure.retries}
Duration: ${failure.duration}ms
Tags: ${failure.tags?.join(", ") || "none"}

Error details:
${errorDetails}
${sourceCode}
${componentCode || ""}

Context: This is part of a test suite with ${summary.total} tests, ${summary.failed} failed, ${summary.flaky} flaky.

Analyze the root cause and provide a specific fix. Respond with only the JSON object.`;
  }

  /**
   * Parse the AI response into a structured analysis object.
   */
  _parseAnalysisResponse(text) {
    try {
      // Try to extract JSON from the response
      const jsonMatch = text.match(/\{[\s\S]*}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch {
      // Fall through to default
    }

    return {
      category: "unknown",
      rootCause: text.substring(0, 500),
      suggestion: "Could not parse AI response. Manual review required.",
      confidence: "low",
      codeSnippet: null,
    };
  }
}
