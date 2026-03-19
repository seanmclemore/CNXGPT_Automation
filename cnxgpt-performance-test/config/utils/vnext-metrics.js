/**
 * VNext-specific K6 custom metrics for cold-start / warm-start latency validation.
 *
 * Metrics captured:
 *   - vnext_ttft        : Time To First Token (ms) — elapsed from request send
 *                         until the first SSE event containing response content.
 *   - vnext_e2e         : End-to-end latency (ms) — elapsed from request send
 *                         until the final SSE event is received.
 *   - vnext_token_count : Number of SSE content events (proxy for token count).
 *   - vnext_cold_start  : Counter for cold-start iterations.
 *   - vnext_warm_start  : Counter for warm-start iterations.
 */
// eslint-disable-next-line import/no-unresolved
import { Trend, Counter } from "k6/metrics";

// ── Latency Trends ──────────────────────────────────────────────────────────
export const vnextTTFT = new Trend("vnext_ttft", true); // ms
export const vnextE2E = new Trend("vnext_e2e", true); // ms
export const vnextTokenCount = new Trend("vnext_token_count");

// ── Iteration Counters ──────────────────────────────────────────────────────
export const vnextColdStarts = new Counter("vnext_cold_starts");
export const vnextWarmStarts = new Counter("vnext_warm_starts");
export const vnextErrors = new Counter("vnext_errors");

// ── Shared Base Thresholds ──────────────────────────────────────────────────
// Single source of truth for thresholds on shared metrics (vnext_ttft, vnext_e2e,
// http_req_failed). Scripts spread these into their own thresholds and add
// script-specific entries on top.
export const vnextBaseThresholds = {
  vnext_ttft: ["p(50)<5000", "p(95)<10000", "p(99)<15000"],
  vnext_e2e: ["p(50)<15000", "p(95)<30000", "p(99)<45000"],
  http_req_failed: ["rate<0.05"],
};
