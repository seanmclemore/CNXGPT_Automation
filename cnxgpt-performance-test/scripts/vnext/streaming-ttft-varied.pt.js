/**
 * K6 Performance Test – VNext Streaming & TTFT with Varied Prompts
 * =================================================================
 * Sub-task : IXHS-7488
 * Target   : qa-02 (https://qa-02-employee.ixplatform.ai/)
 *
 * Measures streaming performance across three prompt complexity tiers:
 *   1. Simple  – short greeting / arithmetic (< 10 words)
 *   2. Medium  – factual question (~20-30 words)
 *   3. Complex – multi-part RAG-style query (~50+ words)
 *
 * Per prompt type × iteration the script captures:
 *   vnext_ttft          – Time To First Token (ms)  [response.timings.waiting]
 *   vnext_e2e           – End-to-end request duration (ms)
 *   vnext_token_count   – Number of SSE content events
 *   streaming_throughput – tokens / second (derived)
 *   streaming_bytes_sec – bytes / second  (derived)
 *
 * Usage:
 *   k6 run \
 *     --env ENVIRONMENT=https://qa-02-employee.ixplatform.ai/ \
 *     --env COOKIES="ai_user=...; access_token=...; refresh_token=..." \
 *     --env ITERATIONS_PER_TYPE=10 \
 *     --env DEBUG_MODE=true \
 *     --summary-export=results/vnext-streaming-ttft-summary.json \
 *     scripts/vnext/streaming-ttft-varied.pt.js
 */
// eslint-disable-next-line import/no-unresolved
import { check, sleep } from "k6";
// eslint-disable-next-line import/no-unresolved
import { Trend } from "k6/metrics";

import { createChatPayload, generateRandomId } from "../../config/utils/chat-utils.js";
import {
  vnextTTFT,
  vnextE2E,
  vnextTokenCount,
  vnextErrors,
  vnextBaseThresholds,
} from "../../config/utils/vnext-metrics.js";
import { sendVNextChat, debugMode } from "../../config/utils/vnext-request.js";
import { setup as commonSetup } from "../../config/setup.js";

export { commonSetup as setup };

// ── Custom Metrics for Streaming Throughput ─────────────────────────────────
const streamingThroughput = new Trend("streaming_tokens_per_sec", false);
const streamingBytesSec = new Trend("streaming_bytes_per_sec", false);

// per-tier TTFT trends
const ttftSimple = new Trend("ttft_simple", true);
const ttftMedium = new Trend("ttft_medium", true);
const ttftComplex = new Trend("ttft_complex", true);

const e2eSimple = new Trend("e2e_simple", true);
const e2eMedium = new Trend("e2e_medium", true);
const e2eComplex = new Trend("e2e_complex", true);

// ── Configuration ───────────────────────────────────────────────────────────
const iterationsPerType = parseInt(__ENV.ITERATIONS_PER_TYPE) || 10;

// Total iterations = 3 prompt types × iterationsPerType
const totalIterations = 3 * iterationsPerType;

// ── Prompt Tiers ────────────────────────────────────────────────────────────
const PROMPT_TIERS = [
  {
    tier: "simple",
    prompts: [
      "Hello!",
      "Hi there, how are you?",
      "1+1?",
      "What is 2 times 3?",
      "Say hello",
      "Good morning",
      "Tell me a joke",
      "What day is it?",
      "Thank you",
      "Ping",
    ],
    ttftTrend: ttftSimple,
    e2eTrend: e2eSimple,
  },
  {
    tier: "medium",
    prompts: [
      "What is the capital of France and what is it known for?",
      "Explain the difference between TCP and UDP protocols.",
      "What are the main benefits of using TypeScript over JavaScript?",
      "Describe how a binary search algorithm works step by step.",
      "What is the difference between REST and GraphQL APIs?",
      "Explain the concept of microservices architecture briefly.",
      "What are the key differences between SQL and NoSQL databases?",
      "How does HTTPS ensure secure communication between client and server?",
      "What is the purpose of a load balancer in web applications?",
      "Explain what containerization means in the context of Docker.",
    ],
    ttftTrend: ttftMedium,
    e2eTrend: e2eMedium,
  },
  {
    tier: "complex",
    prompts: [
      "I'm building a Node.js application that needs to handle real-time streaming data from multiple WebSocket connections simultaneously. The data comes in as JSON events at a rate of approximately 500 messages per second. I need to process, validate, and store these events in MongoDB while maintaining low latency. Can you design an architecture for this, including error handling, back-pressure management, and connection pooling strategies?",
      "Compare and contrast the VNext Runtime approach for AI assistants versus the traditional OpenAI Assistants API approach. Consider factors like session management, WebSocket pooling, streaming performance, error recovery, scalability to concurrent users, and the implications for client-side SSE event handling. What are the tradeoffs of each approach for enterprise deployments?",
      "Design a comprehensive performance testing strategy for a chat application that uses Server-Sent Events for streaming responses. The strategy should cover cold-start latency, warm-start latency, concurrent user scenarios, long conversation degradation, and error recovery. Include specific K6 test configurations, thresholds, and metrics to capture. How would you establish a performance baseline and set up regression testing?",
      "Explain the complete lifecycle of an HTTP request in a Node.js Express application that uses OpenAI's streaming API. Start from the client's browser making a fetch request, through the Express middleware chain, authentication, rate limiting, the OpenAI API call with streaming, SSE event formatting, and finally the response reaching the client's browser. Include error handling at each step and explain how back-pressure works in this pipeline.",
      "I need to implement a robust caching strategy for an AI chat application. The requirements are: 1) Cache frequently asked questions and their responses, 2) Support semantic similarity matching so near-duplicate questions hit the cache, 3) Handle conversation context so cached responses are contextually appropriate, 4) Implement cache invalidation when the underlying AI model is updated, 5) Support multi-tenant isolation, and 6) Maintain sub-100ms cache lookup latency. Design this system using Redis and a vector database.",
      "Analyze the security implications of using cookie-based authentication for a Server-Sent Events streaming endpoint versus using bearer tokens. Consider scenarios including cross-site request forgery, token expiration during long-running streams, session fixation attacks, concurrent session limits, and the handling of expired or revoked tokens mid-stream. Propose a secure authentication architecture that supports long-lived streaming connections.",
      "Describe how to implement a circuit breaker pattern for an application that connects to multiple AI providers (OpenAI, Azure OpenAI, and a custom VNext runtime). The circuit breaker should handle different failure modes: timeout, rate limiting (429), server errors (5xx), and malformed responses. Include fallback strategies, health check mechanisms, and metrics collection. How would you test this circuit breaker under various failure scenarios?",
      "Design a monitoring and observability strategy for a production AI chat application deployed on Azure App Service. Include application-level metrics (TTFT, E2E latency, token throughput), infrastructure metrics (CPU, memory, connection pool utilization), business metrics (user engagement, conversation completion rate), and operational metrics (error rates, deployment frequency). Specify the tools, dashboards, and alerting rules you would implement.",
      "Explain how to implement a progressive rollout strategy for deploying a new AI runtime (VNext) alongside an existing one (OpenAI Assistants) in a production environment. Cover traffic splitting, feature flags, A/B testing for response quality, automated rollback triggers based on performance metrics, data migration considerations, and user experience continuity. How would you measure success and decide when to complete the migration?",
      "Create a detailed technical specification for implementing WebSocket connection pooling in a Node.js server that manages AI chat sessions. The pool should support: maximum 1000 concurrent connections, idle timeout of 25 minutes, max 50 requests per session, automatic reconnection with exponential backoff, health monitoring, graceful shutdown, and connection affinity for multi-turn conversations. Include the data structures, algorithms, and error handling for each feature.",
    ],
    ttftTrend: ttftComplex,
    e2eTrend: e2eComplex,
  },
];

// ── K6 Options ──────────────────────────────────────────────────────────────
export const options = {
  scenarios: {
    vnext_streaming_ttft: {
      executor: "per-vu-iterations",
      vus: 1,
      iterations: totalIterations,
      tags: {
        testid: `vnext-streaming-ttft-${new Date().toISOString().slice(0, 19)}`,
      },
    },
  },
  thresholds: {
    ...vnextBaseThresholds,

    // Per-tier TTFT thresholds
    ttft_simple: ["p(50)<3000", "p(95)<6000"],
    ttft_medium: ["p(50)<5000", "p(95)<10000"],
    ttft_complex: ["p(50)<8000", "p(95)<15000"],
  },
};

// ── Default VU Function ─────────────────────────────────────────────────────
export default function () {
  const iteration = __ITER;

  // Determine which tier and which prompt to use based on iteration number
  const tierIndex = Math.floor(iteration / iterationsPerType);
  const promptIndex = iteration % iterationsPerType;

  // Guard against overflow (shouldn't happen with correct totalIterations)
  if (tierIndex >= PROMPT_TIERS.length) {
    console.warn(`[VU ${__VU} | Iter ${iteration}] Tier index ${tierIndex} out of bounds, skipping`);
    return;
  }

  const tierConfig = PROMPT_TIERS[tierIndex];
  const tier = tierConfig.tier;
  const prompt = tierConfig.prompts[promptIndex % tierConfig.prompts.length];

  if (debugMode) {
    console.log(
      `[VU ${__VU} | Iter ${iteration}] Tier="${tier}" → "${prompt.slice(0, 80)}${prompt.length > 80 ? "..." : ""}"`
    );
  }

  // ── Build payload ──────────────────────────────────────────────────
  const payload = createChatPayload();
  payload.text = prompt;
  payload.messageId = generateRandomId();
  payload.parentMessageId = "00000000-0000-0000-0000-000000000000";
  delete payload.conversationId;

  const tag = `${tier}-chat`;
  const result = sendVNextChat(payload, tag, { timeout: "180s" });

  // ── Record metrics ─────────────────────────────────────────────────
  const success = check(result.response, {
    [`${tier}: status 200`]: (r) => r.status === 200,
    [`${tier}: has SSE events`]: () => result.events.length > 0,
  });

  if (success) {
    // Global metrics
    vnextTTFT.add(result.ttftMs);
    vnextE2E.add(result.durationMs);
    vnextTokenCount.add(result.contentTokens);

    // Per-tier metrics
    tierConfig.ttftTrend.add(result.ttftMs);
    tierConfig.e2eTrend.add(result.durationMs);

    // Streaming throughput
    if (result.durationMs > 0 && result.contentTokens > 0) {
      const durationSec = result.durationMs / 1000;
      const tokensPerSec = result.contentTokens / durationSec;
      streamingThroughput.add(tokensPerSec);

      const bodyBytes = result.response.body ? result.response.body.length : 0;
      const bytesPerSec = bodyBytes / durationSec;
      streamingBytesSec.add(bytesPerSec);
    }

    if (debugMode) {
      console.log(
        `  ✓ ${tier}: TTFT=${result.ttftMs}ms  E2E=${result.durationMs}ms  tokens=${result.contentTokens}  throughput=${result.contentTokens > 0 && result.durationMs > 0 ? (result.contentTokens / (result.durationMs / 1000)).toFixed(1) : "N/A"} tok/s`
      );
    }
  } else {
    vnextErrors.add(1);
    console.error(
      `  ✗ ${tier}: FAILED status=${result.response.status} body=${(result.response.body || "").slice(0, 200)}`
    );
  }

  // Brief pause between requests to avoid back-pressure
  sleep(1);
}
