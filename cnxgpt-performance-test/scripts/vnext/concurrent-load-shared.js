/**
 * Shared helpers for concurrent-load and concurrent-load-quick scripts.
 *
 * Extracts the duplicated metrics, prompt pools, payload builder,
 * response processor, and scenario handler logic so both the full
 * and quick variants only need to define their own `options` object.
 */
// eslint-disable-next-line import/no-unresolved
import { check, sleep } from "k6";
// eslint-disable-next-line import/no-unresolved
import { Trend, Counter, Rate } from "k6/metrics";

import { createChatPayload } from "../../config/utils/chat-utils.js";
import {
  vnextTTFT,
  vnextE2E,
  vnextTokenCount,
  vnextErrors,
  vnextBaseThresholds,
} from "../../config/utils/vnext-metrics.js";
import { sendVNextChat, debugMode } from "../../config/utils/vnext-request.js";

// ── Per-concurrency-level metrics ───────────────────────────────────────────
export const concurrentTTFT5 = new Trend("concurrent_ttft_5vu", true);
export const concurrentTTFT10 = new Trend("concurrent_ttft_10vu", true);
export const concurrentTTFT25 = new Trend("concurrent_ttft_25vu", true);

export const concurrentE2E5 = new Trend("concurrent_e2e_5vu", true);
export const concurrentE2E10 = new Trend("concurrent_e2e_10vu", true);
export const concurrentE2E25 = new Trend("concurrent_e2e_25vu", true);

export const toolRttSingle = new Trend("tool_rtt_single", true);
export const toolRttMulti = new Trend("tool_rtt_multi", true);

export const errorRate5 = new Rate("error_rate_5vu");
export const errorRate10 = new Rate("error_rate_10vu");
export const errorRate25 = new Rate("error_rate_25vu");

export const concurrentErrors = new Counter("concurrent_errors");

// ── Configuration ───────────────────────────────────────────────────────────
const ASSISTANT_ID = __ENV.ASSISTANT_ID || "068a1456-3985-4a16-ae20-06910a619847";

// ── Prompt pools ────────────────────────────────────────────────────────────
export const generalPrompts = [
  "What is machine learning in simple terms?",
  "How does HTTP/2 differ from HTTP/1.1?",
  "Explain the concept of recursion with an example.",
  "What are the SOLID principles in software engineering?",
  "Describe the differences between SQL and NoSQL databases.",
];

export const toolPromptsFull = [
  { text: "What is the current date and time?", expectedTools: 1 },
  { text: "Search for the latest Node.js LTS version.", expectedTools: 1 },
  { text: "Look up the weather forecast for New York.", expectedTools: 1 },
  {
    text: "Search for the top 3 JavaScript frameworks in 2025 and compare their performance benchmarks.",
    expectedTools: 2,
  },
  {
    text: "Find information about Azure App Service pricing tiers and compare them with AWS Lambda pricing.",
    expectedTools: 3,
  },
];

export const toolPromptsQuick = [
  { text: "What is the current date and time?", expectedTools: 1 },
  { text: "Search for the latest Node.js LTS version.", expectedTools: 1 },
  {
    text: "Search for the top 3 JavaScript frameworks in 2025 and compare their performance benchmarks.",
    expectedTools: 2,
  },
];

// ── Shared thresholds ───────────────────────────────────────────────────────
export const concurrentThresholds = {
  ...vnextBaseThresholds,
  concurrent_ttft_5vu: ["p(50)<5000", "p(95)<12000"],
  concurrent_ttft_10vu: ["p(50)<7000", "p(95)<15000"],
  concurrent_ttft_25vu: ["p(50)<10000", "p(95)<25000"],
  concurrent_e2e_5vu: ["p(50)<30000", "p(95)<60000"],
  concurrent_e2e_10vu: ["p(50)<45000", "p(95)<90000"],
  concurrent_e2e_25vu: ["p(50)<60000", "p(95)<120000"],
  error_rate_5vu: ["rate<0.10"],
  error_rate_10vu: ["rate<0.15"],
  error_rate_25vu: ["rate<0.25"],
};

// ── Helpers ─────────────────────────────────────────────────────────────────

export function buildConcurrentPayload(prompt) {
  const payload = createChatPayload();
  payload.assistant_id = ASSISTANT_ID;
  payload.text = prompt;
  return payload;
}

export function processResponse(result, tag) {
  const isOk = result.response.status === 200;

  check(result.response, {
    [`${tag}: status 200`]: (r) => r.status === 200,
  });

  if (isOk) {
    check(result.events, {
      [`${tag}: has SSE events`]: (e) => e.length > 0,
    });
  }

  if (debugMode) {
    const status = isOk ? "✓" : "✗";
    console.log(
      `  ${status} ${tag}: TTFT=${result.ttftMs.toFixed(1)}ms  E2E=${result.durationMs.toFixed(1)}ms  ` +
        `tokens=${result.contentTokens}  status=${result.response.status}`
    );
  }

  return isOk;
}

// ── Scenario handler factory ────────────────────────────────────────────────

function runConcurrentScenario(vuLabel, ttftMetric, e2eMetric, errorRateMetric, sleepBase) {
  const prompt = generalPrompts[(__VU + __ITER) % generalPrompts.length];

  if (debugMode) {
    console.log(`[${vuLabel} | VU ${__VU} | Iter ${__ITER}] → "${prompt.substring(0, 60)}..."`);
  }

  const result = sendVNextChat(buildConcurrentPayload(prompt), `${vuLabel.toLowerCase()}-chat`, { timeout: "180s" });
  const isOk = processResponse(result, vuLabel.toLowerCase());

  ttftMetric.add(result.ttftMs);
  e2eMetric.add(result.durationMs);
  vnextTTFT.add(result.ttftMs);
  vnextE2E.add(result.durationMs);
  vnextTokenCount.add(result.contentTokens);
  errorRateMetric.add(!isOk);

  if (!isOk) {
    vnextErrors.add(1);
    concurrentErrors.add(1);
  }

  sleep(sleepBase + Math.random());
}

export function handleConcurrent5VU(sleepBase) {
  runConcurrentScenario("5VU", concurrentTTFT5, concurrentE2E5, errorRate5, sleepBase);
}

export function handleConcurrent10VU(sleepBase) {
  runConcurrentScenario("10VU", concurrentTTFT10, concurrentE2E10, errorRate10, sleepBase);
}

export function handleConcurrent25VU(sleepBase) {
  runConcurrentScenario("25VU", concurrentTTFT25, concurrentE2E25, errorRate25, sleepBase);
}

export function handleToolExecution(toolPrompts) {
  const toolPrompt = toolPrompts[__ITER % toolPrompts.length];

  if (debugMode) {
    console.log(
      `[TOOL | Iter ${__ITER}] expectedTools=${toolPrompt.expectedTools} → "${toolPrompt.text.substring(0, 70)}..."`
    );
  }

  const tag = toolPrompt.expectedTools >= 2 ? "tool-multi" : "tool-single";
  const result = sendVNextChat(buildConcurrentPayload(toolPrompt.text), tag, { timeout: "180s" });
  const isOk = processResponse(result, tag);

  if (toolPrompt.expectedTools >= 2) {
    toolRttMulti.add(result.durationMs);
  } else {
    toolRttSingle.add(result.durationMs);
  }

  vnextTTFT.add(result.ttftMs);
  vnextE2E.add(result.durationMs);
  vnextTokenCount.add(result.contentTokens);

  if (!isOk) {
    vnextErrors.add(1);
    concurrentErrors.add(1);
  }

  sleep(2);
}
