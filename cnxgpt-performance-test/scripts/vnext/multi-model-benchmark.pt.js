/**
 * K6 Performance Test – Multi-Model TTFB & E2E Benchmark
 * =======================================================
 * Story   : IXHS-8162 (Chat Response Time Performance Optimization)
 * Target  : Any iX Hello environment (dev-01, qa-02, etc.)
 *
 * Benchmarks TTFB (Time To First Byte) and total response time across
 * all available models using three prompt complexity tiers:
 *   1. Simple   – "hello"
 *   2. Medium   – 100-word creative writing prompt
 *   3. Complex  – multi-sentence summarization task
 *
 * The script auto-discovers available models from /api/models in setup()
 * and iterates model × prompt combinations sequentially.
 *
 * Metrics captured per request (tagged by model and prompt tier):
 *   bench_ttfb_simple/medium/complex – Time To First Byte (ms) [response.timings.waiting]
 *   bench_e2e_simple/medium/complex  – End-to-end request duration (ms)
 *   vnext_ttft        – Shared TTFB metric (ms) [compatible with existing vnext dashboards]
 *   vnext_e2e         – Shared E2E metric (ms)
 *   vnext_token_count – Number of SSE content events (proxy for token count)
 *   bench_char_count  – Response character count
 *
 * Note: TTFB (Time To First Byte) is measured via response.timings.waiting — the
 * time from sending the request until the first byte of the HTTP response arrives.
 * This differs from TTFT (Time To First Token), which would require parsing the
 * SSE stream for the first content event timestamp.
 *
 * Usage:
 *   k6 run \
 *     --env ENVIRONMENT=https://dev-01-employee.ixplatform.ai/ \
 *     --env COOKIES="ai_user=...; access_token=...; refresh_token=..." \
 *     --env ITERATIONS_PER_COMBO=3 \
 *     --env MODEL_FILTER=gpt-4o \
 *     --env SLEEP_BETWEEN_REQUESTS=1 \
 *     --env DEBUG_MODE=true \
 *     --summary-export=results/multi-model-benchmark-summary.json \
 *     scripts/vnext/multi-model-benchmark.pt.js
 *
 * Environment variables:
 *   ENVIRONMENT              – Target base URL (default: qa-01)
 *   COOKIES                  – Full browser cookie string
 *   ITERATIONS_PER_COMBO     – Runs per model×prompt combination (default: 3)
 *   MODEL_FILTER             – Comma-separated model IDs to test (default: all discovered)
 *   ASSISTANT_ID             – Override assistant ID (default: from chat-utils.js default)
 *   SLEEP_BETWEEN_REQUESTS   – Seconds to sleep between requests (default: 1)
 *   DEBUG_MODE               – Enable verbose logging (default: false)
 */
// eslint-disable-next-line import/no-unresolved
import { check, sleep } from "k6";
// eslint-disable-next-line import/no-unresolved
import http from "k6/http";
// eslint-disable-next-line import/no-unresolved
import { Trend, Counter } from "k6/metrics";

import { setup as commonSetup } from "../../config/setup.js";
import { createChatPayload, generateRandomId } from "../../config/utils/chat-utils.js";
import {
  vnextTTFT,
  vnextE2E,
  vnextTokenCount,
  vnextErrors,
  vnextBaseThresholds,
} from "../../config/utils/vnext-metrics.js";
import { sendVNextChat, baseUrl, cookieParams, debugMode } from "../../config/utils/vnext-request.js";
import { getCommonHeader } from "../../config/headers.js";

// ── Custom Metrics ──────────────────────────────────────────────────────────
const benchCharCount = new Trend("bench_char_count", false);
const benchErrors = new Counter("bench_errors");

// Per-prompt-tier TTFB metrics
const ttfbSimple = new Trend("bench_ttfb_simple", true);
const ttfbMedium = new Trend("bench_ttfb_medium", true);
const ttfbComplex = new Trend("bench_ttfb_complex", true);

// Per-prompt-tier E2E metrics
const e2eSimple = new Trend("bench_e2e_simple", true);
const e2eMedium = new Trend("bench_e2e_medium", true);
const e2eComplex = new Trend("bench_e2e_complex", true);

// ── Prompt Tiers ────────────────────────────────────────────────────────────
const PROMPT_TIERS = [
  {
    tier: "simple",
    text: "hello",
    ttfbTrend: ttfbSimple,
    e2eTrend: e2eSimple,
  },
  {
    tier: "medium",
    text: "Write a 100-word story about a robot learning to paint.",
    ttfbTrend: ttfbMedium,
    e2eTrend: e2eMedium,
  },
  {
    tier: "complex",
    text:
      "Summarize the following in 3 bullet points: Artificial intelligence has transformed " +
      "numerous industries from healthcare to finance. In healthcare, AI assists with " +
      "diagnostic imaging, drug discovery, and patient monitoring. Financial institutions " +
      "leverage AI for fraud detection, algorithmic trading, and risk assessment. The " +
      "technology continues to evolve with advances in large language models, multimodal " +
      "systems, and autonomous agents. However, challenges remain around bias, transparency, " +
      "interpretability, and the environmental cost of training large models.",
    ttfbTrend: ttfbComplex,
    e2eTrend: e2eComplex,
  },
];

// ── Configuration ───────────────────────────────────────────────────────────
const iterationsPerCombo = parseInt(__ENV.ITERATIONS_PER_COMBO) || 3;
const sleepBetweenRequests = parseInt(__ENV.SLEEP_BETWEEN_REQUESTS) || 1;

// Models the benchmark looks for — filtered against what's actually available in setup()
const TARGET_MODELS = [
  "gpt-4o",
  "gpt-4o-mini",
  "gpt-4.1",
  "gpt-4.1-mini",
  "gpt-5",
  "gpt-5-mini",
  "gpt-5.3-chat",
  "gpt-5.4-mini",
  "gpt-5.4",
  "gpt-5.4-pro",
  "claude-haiku-4-5",
  "claude-sonnet-4-5",
  "claude-sonnet-4-6",
  "claude-opus-4-5",
  "claude-opus-4-6",
];

// ── K6 Options ──────────────────────────────────────────────────────────────
// Total iterations are calculated dynamically after model discovery.
// We set a high upper bound here; the VU function returns early once all
// combinations are exhausted.
const maxIterations = TARGET_MODELS.length * PROMPT_TIERS.length * iterationsPerCombo;

export const options = {
  scenarios: {
    multi_model_benchmark: {
      executor: "per-vu-iterations",
      vus: 1,
      iterations: maxIterations,
      tags: {
        testid: `multi-model-bench-${new Date().toISOString().slice(0, 19)}`,
      },
    },
  },
  thresholds: {
    ...vnextBaseThresholds,
    bench_ttfb_simple: ["p(50)<5000", "p(95)<10000"],
    bench_ttfb_medium: ["p(50)<8000", "p(95)<15000"],
    bench_ttfb_complex: ["p(50)<8000", "p(95)<15000"],
    bench_e2e_simple: ["p(50)<15000", "p(95)<30000"],
    bench_e2e_medium: ["p(50)<20000", "p(95)<40000"],
    bench_e2e_complex: ["p(50)<25000", "p(95)<50000"],
  },
};

// ── Setup: Discover Models ───────────────────────────────────────────────────

export function setup() {
  const base = commonSetup(); // { runId }

  // Discover available models from /api/models
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  let discoveredModels = [];

  try {
    const modelsRes = http.get(`${normalizedBase}/api/models`, {
      headers: { ...getCommonHeader(), "Content-Type": "application/json" },
      cookies: cookieParams,
      timeout: "30s",
    });

    if (modelsRes.status === 200 && modelsRes.body) {
      const data = JSON.parse(modelsRes.body);
      // Response is keyed: { assistants, azureAssistants, openAI, vnextRuntime }
      const allIds = [];
      for (const key of Object.keys(data)) {
        const arr = data[key];
        if (Array.isArray(arr)) {
          for (const m of arr) {
            if (m.id) {
              allIds.push(m.id);
            }
          }
        }
      }
      discoveredModels = [...new Set(allIds)];
      console.log(`[setup] Discovered ${discoveredModels.length} models: ${discoveredModels.join(", ")}`);
    } else {
      console.warn(`[setup] /api/models returned status ${modelsRes.status}`);
    }
  } catch (err) {
    console.warn(`[setup] Could not fetch models: ${err}`);
  }

  // Filter to TARGET_MODELS that exist, or use MODEL_FILTER env var
  let modelsToTest;
  if (__ENV.MODEL_FILTER) {
    const filterList = __ENV.MODEL_FILTER.split(",").map((m) => m.trim());
    const missing = filterList.filter((m) => discoveredModels.length > 0 && !discoveredModels.includes(m));
    if (missing.length > 0) {
      console.warn(`[setup] MODEL_FILTER: models not found in discovery: ${missing.join(", ")}`);
    }
    modelsToTest = filterList;
    console.log(`[setup] Using MODEL_FILTER: ${modelsToTest.join(", ")}`);
  } else if (discoveredModels.length > 0) {
    modelsToTest = TARGET_MODELS.filter((m) => discoveredModels.includes(m));
    if (modelsToTest.length === 0) {
      // Fall back to first few discovered models
      modelsToTest = discoveredModels.slice(0, 5);
    }
  } else {
    modelsToTest = TARGET_MODELS;
    console.warn("[setup] Could not discover models, using full TARGET_MODELS list");
  }

  console.log(`[setup] Models to test: ${modelsToTest.join(", ")}`);

  const totalCombos = modelsToTest.length * PROMPT_TIERS.length * iterationsPerCombo;
  console.log(
    `[setup] Benchmark plan: ${modelsToTest.length} models × ${PROMPT_TIERS.length} prompts × ${iterationsPerCombo} iterations = ${totalCombos} requests`
  );

  return {
    ...base,
    models: modelsToTest,
    totalCombos,
  };
}

// ── Default VU Function ─────────────────────────────────────────────────────

export default function (data) {
  const { models, totalCombos, runId } = data;
  const iteration = __ITER;

  // Stop early once all combinations are exhausted
  if (iteration >= totalCombos) {
    return;
  }

  // Map iteration index to (model, prompt, run) triple
  const promptCount = PROMPT_TIERS.length;
  const runsPerModel = promptCount * iterationsPerCombo;
  const modelIndex = Math.floor(iteration / runsPerModel);
  const withinModel = iteration % runsPerModel;
  const promptIndex = Math.floor(withinModel / iterationsPerCombo);
  const runNumber = (withinModel % iterationsPerCombo) + 1;

  if (modelIndex >= models.length) {
    return;
  }

  const model = models[modelIndex];
  const promptConfig = PROMPT_TIERS[promptIndex];
  const tier = promptConfig.tier;

  const progress = `[${iteration + 1}/${totalCombos}]`;

  if (debugMode) {
    console.log(`${progress} ${model} / ${tier} (run ${runNumber}) runId=${runId}`);
  }

  // ── Build payload ──────────────────────────────────────────────────
  // assistant_id falls back to createChatPayload's default (ASSISTANT_ID env or hardcoded)
  const payload = createChatPayload({ model });
  payload.text = promptConfig.text;
  payload.messageId = generateRandomId();
  payload.parentMessageId = "00000000-0000-0000-0000-000000000000";
  delete payload.conversationId;

  const tag = `bench-${model}-${tier}`;
  const result = sendVNextChat(payload, tag, { timeout: "180s" });

  // ── Check status and SSE events separately for attributable failures ──
  const statusOk = result.response.status === 200;
  check(result.response, {
    [`${model}/${tier}: status 200`]: (r) => r.status === 200,
    [`${model}/${tier}: has SSE events`]: () => result.events.length > 0,
  });

  if (statusOk) {
    // Global metrics (compatible with shared vnext dashboards)
    vnextTTFT.add(result.ttftMs, { model, tier });
    vnextE2E.add(result.durationMs, { model, tier });
    vnextTokenCount.add(result.contentTokens, { model, tier });

    // Per-tier TTFB and E2E metrics
    promptConfig.ttfbTrend.add(result.ttftMs);
    promptConfig.e2eTrend.add(result.durationMs);

    // Response size
    const bodyLen = result.response.body ? result.response.body.length : 0;
    benchCharCount.add(bodyLen, { model, tier });

    console.log(
      `  ${progress} ${model} / ${tier} (run ${runNumber}): ` +
        `TTFB=${result.ttftMs.toFixed(0)}ms  E2E=${result.durationMs.toFixed(0)}ms  ` +
        `tokens=${result.contentTokens}  chars=${bodyLen}`
    );
  } else {
    vnextErrors.add(1);
    benchErrors.add(1);
    console.error(
      `  ${progress} ${model} / ${tier} (run ${runNumber}): ` +
        `FAILED status=${result.response.status} body=${(result.response.body || "").slice(0, 200)}`
    );
  }

  sleep(sleepBetweenRequests);
}
