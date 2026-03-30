/**
 * Per-endpoint configuration for breakpoint tests.
 * Define the request rate stages and VU limits for each test script.
 * Used by: npm run k6:breakpoint
 *
 * Stages ramp the request rate (requests/second) through 5 phases:
 *   Stage 1 (2m)  — Warm up at START_RATE
 *   Stage 2 (5m)  — Ramp to STAGE_2_RATE
 *   Stage 3 (5m)  — Push to STAGE_3_RATE
 *   Stage 4 (5m)  — Break at STAGE_4_RATE
 *   Stage 5 (2m)  — Ramp down to 0
 *
 * k6 auto-allocates VUs (up to MAX_VUS) to meet the target rate.
 * Total duration per endpoint: 19 minutes.
 */
module.exports = {
  "list-assistants.pt.js": { startRate: 5, stage2: 20, stage3: 50, stage4: 100, preAllocatedVUs: 30, maxVUs: 200 },
  "user.pt.js": { startRate: 10, stage2: 50, stage3: 100, stage4: 200, preAllocatedVUs: 50, maxVUs: 500 },
  "balance.pt.js": { startRate: 5, stage2: 20, stage3: 50, stage4: 100, preAllocatedVUs: 30, maxVUs: 200 },
  "conversations.pt.js": { startRate: 5, stage2: 30, stage3: 75, stage4: 150, preAllocatedVUs: 40, maxVUs: 300 },
  "endpoints.pt.js": { startRate: 10, stage2: 50, stage3: 100, stage4: 200, preAllocatedVUs: 50, maxVUs: 500 },
  "models.pt.js": { startRate: 10, stage2: 50, stage3: 100, stage4: 200, preAllocatedVUs: 50, maxVUs: 500 },
  "tools.pt.js": { startRate: 5, stage2: 20, stage3: 50, stage4: 100, preAllocatedVUs: 30, maxVUs: 200 },
  "access-level.pt.js": { startRate: 5, stage2: 20, stage3: 50, stage4: 100, preAllocatedVUs: 30, maxVUs: 200 },
  "get-message.pt.js": { startRate: 5, stage2: 30, stage3: 75, stage4: 150, preAllocatedVUs: 40, maxVUs: 300 },
  "chat-with-assistant.pt.js": { startRate: 5, stage2: 20, stage3: 50, stage4: 100, preAllocatedVUs: 30, maxVUs: 200 },

  // --- Quick test config (low rates, short durations) — uncomment for testing ---
  // "user.pt.js": { startRate: 2, stage2: 5, stage3: 10, stage4: 15, preAllocatedVUs: 5, maxVUs: 30, durations: ["30s", "1m", "1m", "1m", "30s"] },
  // "endpoints.pt.js": { startRate: 2, stage2: 5, stage3: 10, stage4: 15, preAllocatedVUs: 5, maxVUs: 30, durations: ["30s", "1m", "1m", "1m", "30s"] },
};
