/**
 * K6 Performance Test – VNext Cold-Start & Warm-Start Latency Validation
 * ======================================================================
 * Sub-task : IXHS-7487
 * Target   : qa-02 (https://qa-02-employee.ixplatform.ai/)
 *
 * Cold-start: First message in a brand-new conversation.
 *   → Server creates a new VNext session + WS connection before streaming.
 *   → Measures full latency including session bootstrapping.
 *
 * Warm-start: Immediate follow-up message in the same conversation.
 *   → Server reuses the existing session / WS connection.
 *   → Measures latency without session creation overhead.
 *
 * Metrics captured per iteration:
 *   vnext_ttft          – Time To First (content) Token (ms)
 *   vnext_e2e           – Full end-to-end request duration (ms)
 *   vnext_token_count   – Number of SSE content events
 *
 * Usage (local):
 *   k6 run \
 *     --env ENVIRONMENT=https://qa-02-employee.ixplatform.ai/ \
 *     --env COOKIES="ai_user=...; access_token=...; refresh_token=..." \
 *     --env ITERATIONS=10 \
 *     --env DEBUG_MODE=true \
 *     --summary-export=vnext-cold-warm-summary.json \
 *     scripts/vnext/cold-warm-start.pt.js
 */
// eslint-disable-next-line import/no-unresolved
import { check, sleep } from "k6";

import { defaults } from "../../config/load-test-scenarios.js";
import { setup as commonSetup } from "../../config/setup.js";
import { createChatPayload, generateRandomId, testMessages } from "../../config/utils/chat-utils.js";
import {
  vnextTTFT,
  vnextE2E,
  vnextTokenCount,
  vnextColdStarts,
  vnextWarmStarts,
  vnextErrors,
  vnextBaseThresholds,
} from "../../config/utils/vnext-metrics.js";
import { extractConversationContext } from "../../config/utils/vnext-sse-utils.js";
import { sendVNextChat, debugMode } from "../../config/utils/vnext-request.js";

// ── Configuration ───────────────────────────────────────────────────────────
const iterations = parseInt(__ENV.ITERATIONS) || 10;

export { commonSetup as setup };

// ── K6 Options ──────────────────────────────────────────────────────────────
export const options = {
  scenarios: {
    vnext_cold_warm: {
      executor: "per-vu-iterations",
      vus: 1,
      iterations: iterations,
      tags: {
        testid: `vnext-cold-warm-${new Date().toISOString().slice(0, 19)}`,
      },
    },
  },
  thresholds: {
    ...vnextBaseThresholds,
  },
};

// ── Default VU Function ─────────────────────────────────────────────────────
export default function () {
  // ──────────────────────────────────────────────────────────────────────────
  // PHASE 1 — COLD START  (new conversation)
  // ──────────────────────────────────────────────────────────────────────────
  const coldMessage = testMessages[Math.floor(Math.random() * testMessages.length)];

  const coldPayload = createChatPayload();
  coldPayload.text = coldMessage;
  coldPayload.messageId = generateRandomId();

  if (debugMode) {
    console.log(`[VU ${__VU} | Iter ${__ITER}] Cold-start → "${coldMessage}"`);
  }

  const cold = sendVNextChat(coldPayload, "cold-start");

  const coldOk = check(cold.response, {
    "cold-start: status 200": (r) => r.status === 200,
    "cold-start: has SSE events": (r) => r.body && r.body.includes("event:"),
  });

  if (coldOk) {
    vnextColdStarts.add(1);
    vnextE2E.add(cold.durationMs);
    vnextTTFT.add(cold.ttftMs);
    vnextTokenCount.add(cold.contentTokens);

    if (debugMode) {
      console.log(
        `  ✓ Cold-start: TTFT=${cold.ttftMs.toFixed(0)}ms  E2E=${cold.durationMs.toFixed(0)}ms  tokens=${cold.contentTokens}  events=${cold.events.length}`
      );
    }
  } else {
    vnextErrors.add(1);
    console.error(
      `  ✗ Cold-start FAILED: status=${cold.response.status} body=${(cold.response.body || "").slice(0, 300)}`
    );
  }

  // Brief pause between cold and warm to let the session stabilize
  sleep(2);

  // ──────────────────────────────────────────────────────────────────────────
  // PHASE 2 — WARM START  (follow-up in same conversation)
  // ──────────────────────────────────────────────────────────────────────────
  const ctx = extractConversationContext(cold.events);

  if (!ctx.conversationId || !ctx.parentMessageId) {
    console.warn(
      `[VU ${__VU} | Iter ${__ITER}] Skipping warm-start: no conversationId/parentMessageId from cold-start response`
    );
    sleep(defaults.SLEEP_DURATION);
    return;
  }

  const warmPayload = createChatPayload();
  warmPayload.text = "Can you elaborate on that?";
  warmPayload.messageId = generateRandomId();
  warmPayload.conversationId = ctx.conversationId;
  warmPayload.parentMessageId = ctx.parentMessageId;

  if (debugMode) {
    console.log(`[VU ${__VU} | Iter ${__ITER}] Warm-start → conv=${ctx.conversationId}`);
  }

  const warm = sendVNextChat(warmPayload, "warm-start");

  const warmOk = check(warm.response, {
    "warm-start: status 200": (r) => r.status === 200,
    "warm-start: has SSE events": (r) => r.body && r.body.includes("event:"),
  });

  if (warmOk) {
    vnextWarmStarts.add(1);
    vnextE2E.add(warm.durationMs);
    vnextTTFT.add(warm.ttftMs);
    vnextTokenCount.add(warm.contentTokens);

    if (debugMode) {
      console.log(
        `  ✓ Warm-start: TTFT=${warm.ttftMs.toFixed(0)}ms  E2E=${warm.durationMs.toFixed(0)}ms  tokens=${warm.contentTokens}  events=${warm.events.length}`
      );
    }
  } else {
    vnextErrors.add(1);
    console.error(
      `  ✗ Warm-start FAILED: status=${warm.response.status} body=${(warm.response.body || "").slice(0, 300)}`
    );
  }

  sleep(defaults.SLEEP_DURATION);
}
