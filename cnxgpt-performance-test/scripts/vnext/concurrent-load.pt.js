/**
 * K6 Performance Test – VNext Concurrent Users & Tool Execution Validation
 * ========================================================================
 * Sub-task : IXHS-7489
 * Target   : qa-02 (https://qa-02-employee.ixplatform.ai/)
 *
 * Part A – Concurrent User Load:
 *   Three stepped stages of concurrency: 5, 10, and 25 simultaneous VUs.
 *   Each VU sends a single VNext chat message and measures TTFT + E2E.
 *
 * Part B – Tool Execution RTT (integrated):
 *   Specific prompts designed to trigger tool calls (1, 2, 3+).
 *   Measures round-trip time for the full request including tool execution.
 *
 * Metrics:
 *   vnext_ttft / vnext_e2e / vnext_token_count   – from shared metrics
 *   concurrent_ttft_5vu / concurrent_ttft_10vu / concurrent_ttft_25vu
 *   concurrent_e2e_5vu  / concurrent_e2e_10vu  / concurrent_e2e_25vu
 *   tool_rtt_single / tool_rtt_multi            – tool call round-trip
 *   error_rate_5vu / error_rate_10vu / error_rate_25vu
 *
 * Usage (local):
 *   k6 run \
 *     --env ENVIRONMENT=https://qa-02-employee.ixplatform.ai/ \
 *     --env COOKIES="ai_user=...; access_token=...; refresh_token=..." \
 *     --env ASSISTANT_ID=068a1456-3985-4a16-ae20-06910a619847 \
 *     --env DEBUG_MODE=true \
 *     --summary-export=results/vnext-concurrent-load-summary.json \
 *     scripts/vnext/concurrent-load.pt.js
 */

import {
  concurrentThresholds,
  toolPromptsFull,
  handleConcurrent5VU,
  handleConcurrent10VU,
  handleConcurrent25VU,
  handleToolExecution,
} from "./concurrent-load-shared.js";
import { setup as commonSetup } from "../../config/setup.js";

export { commonSetup as setup };

// ── K6 Options ──────────────────────────────────────────────────────────────
export const options = {
  scenarios: {
    concurrent_5vu: {
      executor: "per-vu-iterations",
      exec: "concurrent_5vu",
      vus: 5,
      iterations: 2,
      startTime: "0s",
      maxDuration: "5m",
      tags: { concurrency: "5" },
    },
    concurrent_10vu: {
      executor: "per-vu-iterations",
      exec: "concurrent_10vu",
      vus: 10,
      iterations: 2,
      startTime: "5m30s",
      maxDuration: "7m",
      tags: { concurrency: "10" },
    },
    concurrent_25vu: {
      executor: "per-vu-iterations",
      exec: "concurrent_25vu",
      vus: 25,
      iterations: 1,
      startTime: "13m",
      maxDuration: "10m",
      tags: { concurrency: "25" },
    },
    tool_execution: {
      executor: "per-vu-iterations",
      exec: "tool_execution",
      vus: 1,
      iterations: 5,
      startTime: "24m",
      maxDuration: "10m",
      tags: { test_type: "tool_execution" },
    },
  },
  thresholds: concurrentThresholds,
};

// ── Scenario Handlers ───────────────────────────────────────────────────────

export function concurrent_5vu() {
  handleConcurrent5VU(1);
}

export function concurrent_10vu() {
  handleConcurrent10VU(1);
}

export function concurrent_25vu() {
  handleConcurrent25VU(0.5);
}

export function tool_execution() {
  handleToolExecution(toolPromptsFull);
}
