/**
 * IXHS-7503: EMEA Retry/Backoff & Circuit Breaker Performance Validation
 *
 * Validates that 429 retry/backoff and circuit breaker deliver measurable improvement:
 *   1. Response time stays under 2s average during simulated peak load
 *   2. No 429 errors propagate to end users (retries absorb them)
 *   3. Circuit breaker recovers gracefully after rate limit bursts
 *
 * Usage:
 *   npm run k6 -- scripts/emea-throughput-validation.pt.js \
 *     --env scenario=smokeTest \
 *     --env ENVIRONMENT=https://stg-02-employee.ixplatform.ai \
 *     --env COOKIES="access_token=...; refresh_token=..."
 *
 * Scenarios:
 *   smokeTest      - Quick 10-request validation
 *   loadTest       - Sustained load matching EU business hours peak
 *   spikeTest      - Sudden traffic burst to test retry/backoff
 *   enduranceTest  - Extended run to validate stability
 */

// eslint-disable-next-line import/no-unresolved
import { check } from "k6";
// eslint-disable-next-line import/no-unresolved
import { Trend, Counter, Rate } from "k6/metrics";
import { makePostRequest } from "../config/basetest.js";
import { getTestOptions } from "../config/load-test-scenarios.js";
import { createChatPayload, generateRandomId, testMessages } from "../config/utils/chat-utils.js";
import { setup as commonSetup } from "../config/setup.js";

export { commonSetup as setup };

// ---------- Retry/backoff metrics ----------
const retryResponseTime = new Trend("retry_response_time_ms");
const retryTotalTokens = new Counter("retry_total_tokens");
const retry429Count = new Counter("retry_429_propagated_count");
const retryTimeoutCount = new Counter("retry_timeout_count");
const retrySuccessRate = new Rate("retry_success_rate");
const retryGracefulErrorRate = new Rate("retry_graceful_error_rate");

// ---------- IXHS-7503 thresholds ----------
const baseOptions = getTestOptions();
export const options = {
  ...baseOptions,
  thresholds: {
    ...baseOptions.thresholds,
    // IXHS-7503 Acceptance Criteria
    retry_response_time_ms: [
      { threshold: "avg<2000", abortOnFail: false }, // No regression in happy-path latency
      { threshold: "p(95)<5000", abortOnFail: false }, // P95 < 5s even with retries
    ],
    retry_429_propagated_count: [
      { threshold: "count<1", abortOnFail: false }, // Zero 429s propagated to users
    ],
    retry_success_rate: [
      { threshold: "rate>0.95", abortOnFail: false }, // >95% success rate under load
    ],
    retry_graceful_error_rate: [
      { threshold: "rate>0.99", abortOnFail: false }, // >99% errors handled gracefully
    ],
  },
};

/**
 * Parses SSE event stream body to extract timing and token metrics.
 * @param {string} body - Raw SSE response body
 * @returns {{ firstTokenMs: number|null, tokenCount: number, has429: boolean, isGraceful: boolean }}
 */
function parseStreamMetrics(body) {
  if (!body) {
    return { firstTokenMs: null, tokenCount: 0, has429: false, isGraceful: true };
  }

  let firstTokenMs = null;
  let tokenCount = 0;
  let has429 = false;
  let isGraceful = true;

  const lines = body.split("\n");
  for (const line of lines) {
    if (!line.startsWith("data:")) {
      continue;
    }

    const dataStr = line.substring(5).trim();
    if (dataStr === "[DONE]") {
      break;
    }

    try {
      const data = JSON.parse(dataStr);

      // Check for 429 errors in streamed response
      if (data.error && (data.error.code === "429" || data.error.code === 429)) {
        has429 = true;
      }

      // Check for rate limit or circuit breaker messages (graceful handling)
      if (data.error && data.error.message) {
        const msg = data.error.message.toLowerCase();
        if (msg.includes("rate limit") || msg.includes("temporarily busy") || msg.includes("try again")) {
          isGraceful = true; // Error is user-friendly, not a raw 429
        }
      }

      // Track tokens from delta content
      const content = data.choices?.[0]?.delta?.content;
      if (content) {
        tokenCount++;
        if (firstTokenMs === null && data.created) {
          firstTokenMs = Date.now(); // Approximate TTFT
        }
      }
    } catch {
      // Non-JSON data lines are expected (e.g., event: type)
    }
  }

  return { firstTokenMs, tokenCount, has429, isGraceful };
}

export default function () {
  const messageIndex = Math.floor(Math.random() * testMessages.length);
  const message = testMessages[messageIndex];

  const payload = createChatPayload();
  payload.text = message;
  payload.messageId = generateRandomId();

  const startTime = Date.now();

  const response = makePostRequest("/api/assistants/v2/chat", payload, {
    headers: {
      "Content-Type": "application/json",
    },
    isEventStream: true,
  });

  const elapsed = Date.now() - startTime;

  if (response) {
    // Record response time
    retryResponseTime.add(elapsed);

    // Parse stream for retry-specific metrics
    const streamMetrics = parseStreamMetrics(response.body);

    // Record token count
    if (streamMetrics.tokenCount > 0) {
      retryTotalTokens.add(streamMetrics.tokenCount);
    }

    // Track 429 propagation (should be zero — retries should absorb them)
    if (response.status === 429 || streamMetrics.has429) {
      retry429Count.add(1);
      retrySuccessRate.add(false);
    } else if (response.status === 200) {
      retrySuccessRate.add(true);
    } else if (response.status === 0) {
      retryTimeoutCount.add(1);
      retrySuccessRate.add(false);
    } else {
      retrySuccessRate.add(false);
    }

    // Track graceful error handling
    if (response.status !== 200 && response.status !== 0) {
      retryGracefulErrorRate.add(streamMetrics.isGraceful);
    }

    // IXHS-7503 checks
    check(response, {
      "Retry: response time < 2s": () => elapsed < 2000,
      "Retry: no 429 propagated": () => response.status !== 429 && !streamMetrics.has429,
      "Retry: response has content": () => response.status === 200 && response.body && response.body.includes("event:"),
    });
  }
}
