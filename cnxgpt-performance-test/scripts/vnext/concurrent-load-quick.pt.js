/**
 * K6 Performance Test – VNext Concurrent Users & Tool Execution (Quick Run)
 * =========================================================================
 * Compressed variant of concurrent-load.pt.js
 * All scenarios start at t=0 with reduced iterations to fit within
 * a 10-minute token window.
 *
 * Part A – Concurrent User Load:
 *   5 VU, 10 VU, 25 VU – all start simultaneously
 *
 * Part B – Tool Execution RTT:
 *   Runs in parallel with Part A (1 VU × 3 tool prompts)
 *
 * Usage:
 *   k6 run --env ENVIRONMENT=https://qa-02-employee.ixplatform.ai/ \
 *     --env COOKIES="ai_user=...; access_token=...; refresh_token=..." \
 *     --env ASSISTANT_ID=068a1456-3985-4a16-ae20-06910a619847 \
 *     --env DEBUG_MODE=true \
 *     --summary-export=results/vnext-concurrent-load-summary.json \
 *     scripts/vnext/concurrent-load-quick.pt.js
 */

import {
  concurrentThresholds,
  toolPromptsQuick,
  handleConcurrent5VU,
  handleConcurrent10VU,
  handleConcurrent25VU,
  handleToolExecution,
} from "./concurrent-load-shared.js";
import { setup as commonSetup } from "../../config/setup.js";

export { commonSetup as setup };

// ── K6 Options – COMPRESSED: all start at t=0, fit within 10 min ────────────
export const options = {
  scenarios: {
    concurrent_5vu: {
      executor: "per-vu-iterations",
      exec: "concurrent_5vu",
      vus: 5,
      iterations: 1,
      startTime: "0s",
      maxDuration: "5m",
      tags: { concurrency: "5" },
    },
    concurrent_10vu: {
      executor: "per-vu-iterations",
      exec: "concurrent_10vu",
      vus: 10,
      iterations: 1,
      startTime: "0s",
      maxDuration: "7m",
      tags: { concurrency: "10" },
    },
    concurrent_25vu: {
      executor: "per-vu-iterations",
      exec: "concurrent_25vu",
      vus: 25,
      iterations: 1,
      startTime: "0s",
      maxDuration: "10m",
      tags: { concurrency: "25" },
    },
    tool_execution: {
      executor: "per-vu-iterations",
      exec: "tool_execution",
      vus: 1,
      iterations: 3,
      startTime: "0s",
      maxDuration: "10m",
      tags: { test_type: "tool_execution" },
    },
  },
  thresholds: concurrentThresholds,
};

// ── Scenario Handlers ───────────────────────────────────────────────────────

export function concurrent_5vu() {
  handleConcurrent5VU(0.5);
}

export function concurrent_10vu() {
  handleConcurrent10VU(0.5);
}

export function concurrent_25vu() {
  handleConcurrent25VU(0.5);
}

export function tool_execution() {
  handleToolExecution(toolPromptsQuick);
}
