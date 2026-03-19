/**
 * K6 Performance Test – VNext Long Conversation & Error Recovery
 * ==============================================================
 * Sub-task : IXHS-7490
 * Target   : qa-02 (https://qa-02-employee.ixplatform.ai/)
 *
 * Builds a single long conversation with 50+ messages, measuring how
 * latency evolves as the conversation context grows.  Also documents
 * any errors (WebSocket disconnect, session_not_found, timeouts) that
 * surface during the run, including recovery behaviour.
 *
 * Approach:
 *   1 VU sends messages sequentially inside ONE conversation.
 *   Each iteration = 1 message (conversationId + parentMessageId carried forward).
 *   We tag each request with the message_number so the latency profile
 *   can be plotted as latency-vs-message-count.
 *
 * Metrics captured:
 *   long_conv_ttft        – TTFT per message (tagged with msg #)
 *   long_conv_e2e         – E2E per message
 *   long_conv_token_count – tokens per message
 *   vnext_errors          – counter for any non-200 / error events
 *
 * Usage:
 *   k6 run \
 *     --env ENVIRONMENT=https://qa-02-employee.ixplatform.ai/ \
 *     --env COOKIES="ai_user=...; access_token=...; refresh_token=..." \
 *     --env MESSAGE_COUNT=55 \
 *     --env DEBUG_MODE=true \
 *     --summary-export=results/vnext-long-conv-summary.json \
 *     scripts/vnext/long-conversation.pt.js
 */

// eslint-disable-next-line import/no-unresolved
import { check, sleep } from "k6";
// eslint-disable-next-line import/no-unresolved
import http from "k6/http";
// eslint-disable-next-line import/no-unresolved
import { Trend, Counter } from "k6/metrics";

import { createChatPayload, generateRandomId } from "../../config/utils/chat-utils.js";
import {
  vnextTTFT,
  vnextE2E,
  vnextTokenCount,
  vnextErrors,
  vnextBaseThresholds,
} from "../../config/utils/vnext-metrics.js";
import { extractConversationContext } from "../../config/utils/vnext-sse-utils.js";
import { sendVNextChatWithJar, baseUrl, cookieParams } from "../../config/utils/vnext-request.js";
import { setup as commonSetup } from "../../config/setup.js";

export { commonSetup as setup };

// ── Per-phase custom metrics ────────────────────────────────────────────────
const longConvTTFT = new Trend("long_conv_ttft", true);
const longConvE2E = new Trend("long_conv_e2e", true);
const longConvTokens = new Trend("long_conv_token_count");
const longConvErrors = new Counter("long_conv_errors");
// Phase metrics to see degradation: early (1-15), mid (16-35), late (36+)
const earlyTTFT = new Trend("phase_early_ttft", true);
const midTTFT = new Trend("phase_mid_ttft", true);
const lateTTFT = new Trend("phase_late_ttft", true);
const earlyE2E = new Trend("phase_early_e2e", true);
const midE2E = new Trend("phase_mid_e2e", true);
const lateE2E = new Trend("phase_late_e2e", true);

// ── Configuration ───────────────────────────────────────────────────────────
const messageCount = parseInt(__ENV.MESSAGE_COUNT) || 55;
const maxDuration = __ENV.MAX_DURATION || "30m";

// VNext assistant ID — prefer env var, fall back to qa-02 default
const VNEXT_ASSISTANT_ID = __ENV.ASSISTANT_ID || "068a1456-3985-4a16-ae20-06910a619847";

// ── Conversation prompts (cycled) ───────────────────────────────────────────
const conversationPrompts = [
  // Opening (1-5): broad questions
  "What are microservices and why are they popular?",
  "How do microservices compare with a monolithic architecture?",
  "What are the main benefits of microservices?",
  "What are the main drawbacks or challenges of microservices?",
  "Can you summarize the trade-offs we just discussed?",
  // Drilling down (6-10): deeper questions
  "How do services communicate in a microservices architecture?",
  "What is the difference between synchronous and asynchronous communication?",
  "What is an API gateway and what role does it play?",
  "What patterns are used for service discovery?",
  "How does event-driven architecture fit into microservices?",
  // Specific patterns (11-15)
  "Explain the Circuit Breaker pattern with an example.",
  "What is the Saga pattern for distributed transactions?",
  "How does CQRS work with microservices?",
  "What is the Strangler Fig pattern for migration?",
  "Summarize the patterns we discussed so far.",
  // Data and persistence (16-20)
  "How should databases be managed in microservices?",
  "What is the Database-per-Service pattern?",
  "How do you handle data consistency across services?",
  "What is eventual consistency and when is it acceptable?",
  "Compare the data strategies you mentioned.",
  // Deployment and DevOps (21-25)
  "How are microservices typically deployed?",
  "What is containerization and how does Docker help?",
  "How does Kubernetes orchestrate microservices?",
  "What CI/CD practices work best for microservices?",
  "Describe a typical deployment pipeline for microservices.",
  // Observability (26-30)
  "What is observability and why is it critical for microservices?",
  "How does distributed tracing work?",
  "What metrics should be monitored for microservices?",
  "Explain structured logging in a microservices context.",
  "Compare Prometheus, Grafana, and Jaeger for observability.",
  // Security (31-35)
  "What are the security challenges with microservices?",
  "How does service-to-service authentication work?",
  "What is a service mesh and how does it improve security?",
  "Explain mutual TLS in microservices communication.",
  "Summarize the security best practices for microservices.",
  // Testing (36-40)
  "How should microservices be tested?",
  "What is contract testing between services?",
  "How do you perform integration testing with microservices?",
  "What is chaos engineering and how does it help?",
  "Describe a comprehensive testing strategy for microservices.",
  // Scaling and performance (41-45)
  "How do you scale microservices horizontally?",
  "What is auto-scaling based on metrics?",
  "How do you handle rate limiting across services?",
  "What caching strategies work well with microservices?",
  "Explain back-pressure and how to handle it.",
  // Synthesis and wrap-up (46-55)
  "Looking back at our entire conversation, what are the top 5 most important microservices concepts?",
  "If I were starting a new project, would you recommend microservices or a monolith?",
  "What team size and organizational structure supports microservices?",
  "What are the most common mistakes teams make when adopting microservices?",
  "How do you decide when to split a monolith into microservices?",
  "What is domain-driven design and how does it relate to microservices?",
  "Compare serverless functions with traditional microservices.",
  "How will microservices evolve in the next 5 years?",
  "Give me a one-paragraph executive summary of everything we discussed.",
  "Thank you! Can you create a bullet-point cheat sheet of the key takeaways from our conversation?",
];

// ── K6 Options ──────────────────────────────────────────────────────────────
export const options = {
  scenarios: {
    long_conversation: {
      executor: "per-vu-iterations",
      exec: "long_conversation",
      vus: 1,
      iterations: 1,
      maxDuration: maxDuration,
      gracefulStop: "1m",
    },
  },
  thresholds: {
    ...vnextBaseThresholds,
    long_conv_ttft: ["p(50)<8000", "p(95)<20000"],
    long_conv_e2e: ["p(50)<30000", "p(95)<90000"],
    phase_early_ttft: ["p(50)<5000", "p(95)<10000"],
    phase_mid_ttft: ["p(50)<8000", "p(95)<15000"],
    phase_late_ttft: ["p(50)<12000", "p(95)<25000"],
  },
};

// ── Helper: build chat request payload ──────────────────────────────────────
function buildPayload(text, conversationId, parentMessageId) {
  return JSON.stringify(
    createChatPayload({
      assistant_id: VNEXT_ASSISTANT_ID,
      text,
      conversationId: conversationId || null,
      parentMessageId: parentMessageId || "00000000-0000-0000-0000-000000000000",
      messageId: generateRandomId(),
      overrideConvoId: conversationId || null,
    })
  );
}

// ── Helper: send one message and collect metrics ────────────────────────────
function sendMessage(msgNum, prompt, conversationId, parentMessageId, jar) {
  const payload = buildPayload(prompt, conversationId, parentMessageId);
  const startTime = Date.now();
  const result = sendVNextChatWithJar(payload, jar, String(msgNum));
  const elapsed = Date.now() - startTime;

  // ── Check status ──────────────────────────────────────────────────────
  const statusOk = check(result.response, {
    [`msg${msgNum}: status 200`]: (r) => r.status === 200,
  });

  if (!statusOk) {
    longConvErrors.add(1);
    vnextErrors.add(1);
    const errorInfo = {
      msg_num: msgNum,
      status: result.response.status,
      body_snippet: (result.response.body || "").substring(0, 300),
      error: result.response.error || "none",
      elapsed_ms: elapsed,
    };
    console.error(`  ✗ msg${msgNum}: HTTP ${result.response.status} after ${elapsed}ms — ${JSON.stringify(errorInfo)}`);
    return { ok: false, conversationId, parentMessageId, error: errorInfo };
  }

  // ── Parse context from SSE events ─────────────────────────────────────
  const context = extractConversationContext(result.events);
  const ttft = result.ttftMs;

  // ── Record metrics ────────────────────────────────────────────────────
  longConvTTFT.add(ttft);
  longConvE2E.add(elapsed);
  longConvTokens.add(result.contentTokens);
  vnextTTFT.add(ttft);
  vnextE2E.add(elapsed);
  vnextTokenCount.add(result.contentTokens);

  // Phase-specific metrics
  if (msgNum <= 15) {
    earlyTTFT.add(ttft);
    earlyE2E.add(elapsed);
  } else if (msgNum <= 35) {
    midTTFT.add(ttft);
    midE2E.add(elapsed);
  } else {
    lateTTFT.add(ttft);
    lateE2E.add(elapsed);
  }

  // ── Check for error events in SSE stream ──────────────────────────────
  const errorEvents = result.events.filter((e) => e.event === "error" || (e.data && e.data.error));
  if (errorEvents.length > 0) {
    longConvErrors.add(1);
    console.warn(`  ⚠ msg${msgNum}: SSE error events detected: ${JSON.stringify(errorEvents.map((e) => e.data))}`);
  }

  // ── Log progress ──────────────────────────────────────────────────────
  const phase = msgNum <= 15 ? "EARLY" : msgNum <= 35 ? "MID" : "LATE";
  console.log(
    `  ✓ msg${String(msgNum).padStart(2, "0")} [${phase}]: ` +
      `TTFT=${ttft.toFixed(1)}ms  E2E=${elapsed}ms  ` +
      `tokens=${result.contentTokens}  status=${result.response.status}` +
      (context.conversationId ? `  convId=...${context.conversationId.slice(-8)}` : "")
  );

  return {
    ok: true,
    conversationId: context.conversationId || conversationId,
    parentMessageId: context.parentMessageId || parentMessageId,
    ttft,
    e2e: elapsed,
    tokenCount: result.contentTokens,
  };
}

// ── Main scenario function ──────────────────────────────────────────────────
export function long_conversation() {
  // Set up cookie jar using shared cookieParams from basetest.js
  const jar = http.cookieJar();
  const urlObj = baseUrl.replace(/\/+$/, "");
  for (const [name, value] of Object.entries(cookieParams)) {
    if (value) {
      jar.set(urlObj, name, value);
    }
  }

  console.log(`\n${"=".repeat(70)}`);
  console.log(`  VNext Long Conversation Test — Target: ${messageCount} messages`);
  console.log(`  Environment: ${baseUrl}`);
  console.log(`${"=".repeat(70)}\n`);

  let conversationId = null;
  let parentMessageId = null;
  let consecutiveErrors = 0;
  const maxConsecutiveErrors = 3;
  const results = [];

  for (let i = 0; i < messageCount; i++) {
    const msgNum = i + 1;
    const prompt = conversationPrompts[i % conversationPrompts.length];

    // ── Send message ────────────────────────────────────────────────────
    const result = sendMessage(msgNum, prompt, conversationId, parentMessageId, jar);
    results.push(result);

    if (result.ok) {
      conversationId = result.conversationId;
      parentMessageId = result.parentMessageId;
      consecutiveErrors = 0;
    } else {
      consecutiveErrors++;

      // ── Error Recovery ────────────────────────────────────────────────
      if (consecutiveErrors >= maxConsecutiveErrors) {
        console.error(`\n  ✗✗✗ ${consecutiveErrors} consecutive errors — aborting at msg ${msgNum}`);
        break;
      }

      console.warn(`  ↻ msg${msgNum}: Retrying after 5s pause (error recovery)...`);
      sleep(5);

      const retryResult = sendMessage(msgNum, prompt, conversationId, parentMessageId, jar);
      results.push(retryResult);

      if (retryResult.ok) {
        conversationId = retryResult.conversationId;
        parentMessageId = retryResult.parentMessageId;
        consecutiveErrors = 0;
        console.log(`  ✓ msg${msgNum}: Recovery successful on retry`);
      } else {
        console.error(`  ✗ msg${msgNum}: Retry also failed`);
      }
    }

    // Small pause between messages (realistic user think time)
    if (msgNum < messageCount) {
      sleep(1);
    }

    // ── Periodic progress summary ───────────────────────────────────────
    if (msgNum % 10 === 0) {
      const recent10 = results.slice(-10).filter((r) => r.ok);
      if (recent10.length > 0) {
        const avgTTFT = recent10.reduce((s, r) => s + r.ttft, 0) / recent10.length;
        const avgE2E = recent10.reduce((s, r) => s + r.e2e, 0) / recent10.length;
        const avgTokens = recent10.reduce((s, r) => s + r.tokenCount, 0) / recent10.length;
        console.log(
          `\n  ── Progress: ${msgNum}/${messageCount} messages ──\n` +
            `     Last 10 avg: TTFT=${avgTTFT.toFixed(0)}ms  E2E=${avgE2E.toFixed(0)}ms  tokens=${avgTokens.toFixed(0)}\n`
        );
      }
    }
  }

  // ── Final Summary ───────────────────────────────────────────────────────
  const successful = results.filter((r) => r.ok);
  const failed = results.filter((r) => !r.ok);

  console.log(`\n${"=".repeat(70)}`);
  console.log(`  LONG CONVERSATION SUMMARY`);
  console.log(`${"=".repeat(70)}`);
  console.log(`  Total messages attempted: ${results.length}`);
  console.log(`  Successful:              ${successful.length}`);
  console.log(`  Failed:                  ${failed.length}`);

  if (successful.length > 0) {
    const ttfts = successful.map((r) => r.ttft);
    const e2es = successful.map((r) => r.e2e);

    const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
    const pct = (arr, p) => {
      const sorted = [...arr].sort((a, b) => a - b);
      const idx = Math.ceil((p / 100) * sorted.length) - 1;
      return sorted[Math.max(0, idx)];
    };

    console.log(
      `\n  TTFT: avg=${avg(ttfts).toFixed(0)}ms  p50=${pct(ttfts, 50).toFixed(0)}ms  p95=${pct(ttfts, 95).toFixed(0)}ms  max=${Math.max(...ttfts).toFixed(0)}ms`
    );
    console.log(
      `  E2E:  avg=${avg(e2es).toFixed(0)}ms  p50=${pct(e2es, 50).toFixed(0)}ms  p95=${pct(e2es, 95).toFixed(0)}ms  max=${Math.max(...e2es).toFixed(0)}ms`
    );

    // Phase breakdown
    const early = successful.filter((_, i) => i < 15);
    const mid = successful.filter((_, i) => i >= 15 && i < 35);
    const late = successful.filter((_, i) => i >= 35);

    if (early.length) {
      console.log(
        `  Early (1-15):  avg TTFT=${avg(early.map((r) => r.ttft)).toFixed(0)}ms  avg E2E=${avg(early.map((r) => r.e2e)).toFixed(0)}ms`
      );
    }
    if (mid.length) {
      console.log(
        `  Mid   (16-35): avg TTFT=${avg(mid.map((r) => r.ttft)).toFixed(0)}ms  avg E2E=${avg(mid.map((r) => r.e2e)).toFixed(0)}ms`
      );
    }
    if (late.length) {
      console.log(
        `  Late  (36+):   avg TTFT=${avg(late.map((r) => r.ttft)).toFixed(0)}ms  avg E2E=${avg(late.map((r) => r.e2e)).toFixed(0)}ms`
      );
    }
  }

  if (failed.length > 0) {
    console.log(`\n  ERROR DETAILS:`);
    failed.forEach((f) => {
      console.log(`    msg${f.error?.msg_num}: HTTP ${f.error?.status} — ${f.error?.body_snippet?.substring(0, 100)}`);
    });
  }

  console.log(`${"=".repeat(70)}\n`);
}
