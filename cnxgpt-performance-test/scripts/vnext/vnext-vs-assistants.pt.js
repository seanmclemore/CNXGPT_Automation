/**
 * K6 Performance Test – VNext vs Standard Assistants Comparative Benchmark
 * ========================================================================
 * Sub-task : IXHS-7491
 *
 * Compares VNEXTRuntime flow (qa-02) against standard OpenAI Assistants
 * flow (qa-01) using identical prompts.
 *
 * This script runs ONE side at a time (controlled by FLOW env var).
 * Run twice — once per environment — then compare the JSON summaries.
 *
 *   FLOW=vnext     → hits qa-02 (VNEXTRuntime)
 *   FLOW=assistants → hits qa-01 (standard Assistants)
 *
 * 3 prompt tiers tested, N iterations each:
 *   1. Simple   – short greeting / math
 *   2. Moderate – multi-sentence explanation
 *   3. Complex  – detailed analysis / reasoning
 *
 * Metrics captured:
 *   comp_ttft_simple   / comp_ttft_moderate   / comp_ttft_complex
 *   comp_e2e_simple    / comp_e2e_moderate    / comp_e2e_complex
 *   comp_token_simple  / comp_token_moderate  / comp_token_complex
 *
 * Usage:
 *   # VNext run (qa-02)
 *   k6 run \
 *     --env ENVIRONMENT=https://qa-02-employee.ixplatform.ai/ \
 *     --env COOKIES="ai_user=...; access_token=...; refresh_token=..." \
 *     --env FLOW=vnext \
 *     --summary-export=results/vnext-comparative-vnext.json \
 *     scripts/vnext/vnext-vs-assistants.pt.js
 *
 *   # Assistants run (qa-01)
 *   k6 run \
 *     --env ENVIRONMENT=https://qa-01-employee.ixplatform.ai/ \
 *     --env COOKIES="ai_user=...; access_token=...; refresh_token=..." \
 *     --env FLOW=assistants \
 *     --summary-export=results/vnext-comparative-assistants.json \
 *     scripts/vnext/vnext-vs-assistants.pt.js
 */
// eslint-disable-next-line import/no-unresolved
import { check, sleep } from "k6";
// eslint-disable-next-line import/no-unresolved
import { Trend, Counter } from "k6/metrics";

import { createChatPayload } from "../../config/utils/chat-utils.js";
import { vnextBaseThresholds } from "../../config/utils/vnext-metrics.js";
import { sendVNextChat, baseUrl } from "../../config/utils/vnext-request.js";
import { setup as commonSetup } from "../../config/setup.js";

export { commonSetup as setup };

// ── Configuration ───────────────────────────────────────────────────────────
const flow = __ENV.FLOW || "vnext"; // "vnext" or "assistants"
const iterations = parseInt(__ENV.ITERATIONS) || 5;

// Assistant IDs — both resolve to gpt-4o assistants
const ASSISTANT_ID =
  flow === "vnext"
    ? __ENV.ASSISTANT_ID || "asst_lFRPul8qACOT89zEqCc26t5i"
    : __ENV.ASSISTANT_ID || "asst_xQQAXZtPzvoRixOc5nKB9DTr";

// ── Custom Metrics ──────────────────────────────────────────────────────────
const compTtftSimple = new Trend("comp_ttft_simple", true);
const compTtftModerate = new Trend("comp_ttft_moderate", true);
const compTtftComplex = new Trend("comp_ttft_complex", true);

const compE2eSimple = new Trend("comp_e2e_simple", true);
const compE2eModerate = new Trend("comp_e2e_moderate", true);
const compE2eComplex = new Trend("comp_e2e_complex", true);

const compTokenSimple = new Trend("comp_token_simple");
const compTokenModerate = new Trend("comp_token_moderate");
const compTokenComplex = new Trend("comp_token_complex");

const compTtftAll = new Trend("comp_ttft_all", true);
const compE2eAll = new Trend("comp_e2e_all", true);
const compErrors = new Counter("comp_errors");

// ── Prompt Tiers ────────────────────────────────────────────────────────────
const prompts = {
  simple: [
    "What is 15 multiplied by 23?",
    "Say hello in French, Spanish, and Japanese.",
    "What is the capital of Australia?",
    "Convert 72 degrees Fahrenheit to Celsius.",
    "List the first 5 prime numbers.",
  ],
  moderate: [
    "Explain the difference between REST and GraphQL APIs in 3-4 sentences.",
    "What are the key benefits and drawbacks of microservices architecture?",
    "Describe how JWT authentication works step by step.",
    "Compare SQL and NoSQL databases — when would you use each?",
    "Explain the CAP theorem and its practical implications.",
  ],
  complex: [
    "Design a rate-limiting strategy for a high-traffic API. Cover token bucket vs sliding window approaches, distributed rate limiting across multiple instances, and how to handle burst traffic gracefully.",
    "Explain how a modern CI/CD pipeline should be structured for a containerized microservices application. Include stages for testing, security scanning, canary deployments, and rollback strategies.",
    "Analyze the trade-offs between event-driven architecture and request-response patterns for a real-time e-commerce platform handling 10,000 orders per minute. Consider consistency, scalability, and failure recovery.",
    "Describe a comprehensive observability strategy for a Kubernetes-based application. Cover metrics, logs, distributed tracing, alerting thresholds, and how to correlate signals across services.",
    "Design a data pipeline for processing 1TB of daily user interaction logs. Cover ingestion, transformation, storage, and real-time analytics requirements with specific technology recommendations.",
  ],
};

// ── K6 Options ──────────────────────────────────────────────────────────────
export const options = {
  scenarios: {
    comparative_benchmark: {
      executor: "per-vu-iterations",
      vus: 1,
      iterations: 1,
      maxDuration: "15m",
      exec: "comparative_benchmark",
      tags: {
        testid: `comp-${flow}-${new Date().toISOString().slice(0, 19)}`,
        flow: flow,
      },
    },
  },
  thresholds: {
    ...vnextBaseThresholds,
    comp_ttft_simple: ["p(50)<5000", "p(95)<10000"],
    comp_ttft_moderate: ["p(50)<5000", "p(95)<12000"],
    comp_ttft_complex: ["p(50)<8000", "p(95)<15000"],
    comp_e2e_simple: ["p(50)<10000", "p(95)<20000"],
    comp_e2e_moderate: ["p(50)<15000", "p(95)<30000"],
    comp_e2e_complex: ["p(50)<30000", "p(95)<60000"],
  },
};

// ── Helpers ─────────────────────────────────────────────────────────────────

function buildPayload(text) {
  return createChatPayload({
    assistant_id: ASSISTANT_ID,
    text,
  });
}

function hasSSEError(events) {
  return events.some((e) => {
    try {
      const d = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
      return d && d.error === true;
    } catch {
      return false;
    }
  });
}

// ── Main Test Function ──────────────────────────────────────────────────────
export function comparative_benchmark() {
  const flowLabel = flow === "vnext" ? "VNext (qa-02)" : "Assistants (qa-01)";

  console.log(`
======================================================================`);
  console.log(`  Comparative Benchmark — ${flowLabel}`);
  console.log(`  Assistant: ${ASSISTANT_ID}`);
  console.log(`  Environment: ${baseUrl}`);
  console.log(`  Iterations per tier: ${iterations}`);
  console.log(`======================================================================`);

  const results = { simple: [], moderate: [], complex: [] };

  for (const tier of ["simple", "moderate", "complex"]) {
    const tierPrompts = prompts[tier];
    const ttftMetric = tier === "simple" ? compTtftSimple : tier === "moderate" ? compTtftModerate : compTtftComplex;
    const e2eMetric = tier === "simple" ? compE2eSimple : tier === "moderate" ? compE2eModerate : compE2eComplex;
    const tokenMetric =
      tier === "simple" ? compTokenSimple : tier === "moderate" ? compTokenModerate : compTokenComplex;

    console.log(`\n  ── Tier: ${tier.toUpperCase()} (${iterations} iterations) ──`);

    for (let i = 0; i < iterations; i++) {
      const prompt = tierPrompts[i % tierPrompts.length];
      const payload = buildPayload(prompt);
      const tag = `${flow}-${tier}-${i + 1}`;

      const result = sendVNextChat(payload, tag);

      const ok = check(result.response, {
        [`${tier}[${i + 1}]: status 200`]: (r) => r.status === 200,
      });

      if (ok && !hasSSEError(result.events)) {
        const ttft = result.ttftMs;
        const e2e = result.durationMs;
        const tokens = result.contentTokens;

        ttftMetric.add(ttft);
        e2eMetric.add(e2e);
        tokenMetric.add(tokens);
        compTtftAll.add(ttft);
        compE2eAll.add(e2e);

        results[tier].push({ ttft, e2e, tokens });

        console.log(
          `    ✓ ${tier}[${i + 1}]: TTFT=${ttft.toFixed(0)}ms  E2E=${e2e.toFixed(0)}ms  tokens=${tokens}  status=200`
        );
      } else if (ok && hasSSEError(result.events)) {
        const ttft = result.ttftMs;
        const e2e = result.durationMs;

        ttftMetric.add(ttft);
        e2eMetric.add(e2e);
        tokenMetric.add(0);
        compTtftAll.add(ttft);
        compE2eAll.add(e2e);
        compErrors.add(1);

        results[tier].push({ ttft, e2e, tokens: 0, sseError: true });

        console.warn(
          `    ⚠ ${tier}[${i + 1}]: TTFT=${ttft.toFixed(0)}ms  E2E=${e2e.toFixed(0)}ms  SSE_ERROR  status=200`
        );
      } else {
        compErrors.add(1);
        results[tier].push({ ttft: 0, e2e: 0, tokens: 0, failed: true });

        console.error(
          `    ✗ ${tier}[${i + 1}]: HTTP ${result.response.status} — ${(result.response.body || "").substring(0, 100)}`
        );
      }

      sleep(2);
    }

    // Tier summary
    const tierResults = results[tier].filter((r) => !r.failed && !r.sseError);
    if (tierResults.length > 0) {
      const avgTtft = tierResults.reduce((s, r) => s + r.ttft, 0) / tierResults.length;
      const avgE2e = tierResults.reduce((s, r) => s + r.e2e, 0) / tierResults.length;
      const avgTokens = tierResults.reduce((s, r) => s + r.tokens, 0) / tierResults.length;

      console.log(
        `    ── ${tier} summary: avgTTFT=${avgTtft.toFixed(0)}ms  avgE2E=${avgE2e.toFixed(0)}ms  avgTokens=${avgTokens.toFixed(0)}  (${tierResults.length}/${iterations} clean)`
      );
    }
  }

  // ── Final Summary ─────────────────────────────────────────────────────────
  console.log(`
======================================================================`);
  console.log(`  ${flowLabel.toUpperCase()} — COMPARATIVE BENCHMARK SUMMARY`);
  console.log(`======================================================================`);

  for (const tier of ["simple", "moderate", "complex"]) {
    const clean = results[tier].filter((r) => !r.failed && !r.sseError);
    const errors = results[tier].filter((r) => r.failed || r.sseError);
    if (clean.length > 0) {
      const ttfts = clean.map((r) => r.ttft).sort((a, b) => a - b);
      const e2es = clean.map((r) => r.e2e).sort((a, b) => a - b);
      const p50 = (arr) => arr[Math.floor(arr.length * 0.5)];
      const p95 = (arr) => arr[Math.floor(arr.length * 0.95)] || arr[arr.length - 1];
      const avg = (arr) => arr.reduce((s, v) => s + v, 0) / arr.length;

      console.log(
        `  ${tier.toUpperCase().padEnd(10)} TTFT: avg=${avg(ttfts).toFixed(0)}ms p50=${p50(ttfts).toFixed(0)}ms p95=${p95(ttfts).toFixed(0)}ms  |  E2E: avg=${avg(e2es).toFixed(0)}ms p50=${p50(e2es).toFixed(0)}ms p95=${p95(e2es).toFixed(0)}ms  |  errors=${errors.length}`
      );
    } else {
      console.log(`  ${tier.toUpperCase().padEnd(10)} ALL FAILED (${errors.length} errors)`);
    }
  }

  console.log(`======================================================================\n`);
}
