import { test, expect } from "../../../../fixtures/api.fixture";

/**
 * IXHS-7503: E2E Validation — 429 Retry/Backoff & Circuit Breaker
 *
 * Validates that the Azure OpenAI retry/backoff and circuit breaker
 * features prevent 429 errors from propagating to end users.
 *
 * Prerequisites:
 *   - Target environment has retry/backoff logic deployed (IXHS-7503)
 *   - Environment: EU staging (stg-02) or EU QA
 *
 * Run:
 *   API_BASE_URL=https://stg-02-employee.ixplatform.ai \
 *   npx playwright test tests/api/cnxgpt/Endpoints/emea-retry-resilience.spec.js
 */

const CONCURRENT_MESSAGES = 5;
const RESPONSE_TIME_THRESHOLD_MS = 5000;
const ASSISTANT_ID = process.env.TEST_ASSISTANT_ID || "asst_xQQAXZtPzvoRixOc5nKB9DTr";

test.describe("IXHS-7503: Retry/Backoff & Circuit Breaker Validation", { tag: ["@api", "@api-emea"] }, () => {
  test(
    "IXHS-7503: should respond successfully for sequential requests under normal load",
    {
      tag: ["@IXHS-7503"],
    },
    async ({ assistantClient }) => {
      const responseTimes = [];

      for (let i = 0; i < 5; i++) {
        const start = Date.now();
        const response = await assistantClient.chatWithAssistant({
          text: "What is 1+1?",
          assistant_id: ASSISTANT_ID,
        });
        const elapsed = Date.now() - start;
        responseTimes.push(elapsed);

        expect(response.status).toBe(200);
      }

      const avgTime = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
      console.log(`Sequential response times: ${responseTimes.map((t) => `${t}ms`).join(", ")}`);
      console.log(`Average response time: ${Math.round(avgTime)}ms`);

      // No regression in happy-path latency (IXHS-7503 acceptance criteria)
      expect(avgTime).toBeLessThan(RESPONSE_TIME_THRESHOLD_MS);
    }
  );

  test(
    "IXHS-7503: should absorb 429s internally when handling concurrent requests",
    {
      tag: ["@IXHS-7503"],
    },
    async ({ assistantClient }) => {
      const promises = [];

      for (let i = 0; i < CONCURRENT_MESSAGES; i++) {
        promises.push(
          assistantClient.chatWithAssistant({
            text: `Concurrent test ${i}: What is ${i}+${i}?`,
            assistant_id: ASSISTANT_ID,
          })
        );
      }

      const results = await Promise.allSettled(promises);
      const statuses = results.map((r) => (r.status === "fulfilled" ? r.value.status : "rejected"));
      const rejectedCount = results.filter((r) => r.status === "rejected").length;
      const status429Count = statuses.filter((s) => s === 429).length;

      console.log(`Concurrent results: ${JSON.stringify(statuses)}`);
      console.log(`429 errors propagated to client: ${status429Count}, Rejected: ${rejectedCount}`);

      // IXHS-7503: retry/backoff should absorb 429s — none should reach the client
      expect(status429Count).toBe(0);

      // At least 80% success — retries handle the rest transparently
      const successCount = statuses.filter((s) => s === 200).length;
      expect(successCount).toBeGreaterThanOrEqual(Math.ceil(CONCURRENT_MESSAGES * 0.8));
    }
  );

  test(
    "IXHS-7503: should not expose rate limit errors in streamed response content",
    {
      tag: ["@IXHS-7503"],
    },
    async ({ assistantClient }) => {
      const response = await assistantClient.chatWithAssistant({
        text: "Say hello in one word.",
        assistant_id: ASSISTANT_ID,
      });

      expect(response.status).toBe(200);

      const data = response.data;
      if (typeof data === "string") {
        // SSE stream — should not contain raw rate limit errors
        expect(data).not.toContain("rate limit");
        expect(data).not.toContain('"code":429');
        expect(data).not.toContain('"code":"429"');
      } else if (data && typeof data === "object") {
        expect(data.error).toBeFalsy();
      }
    }
  );

  test(
    "IXHS-7503: should sustain throughput during burst without leaking 429s",
    {
      tag: ["@IXHS-7503"],
    },
    async ({ assistantClient }) => {
      const BURST_SIZE = 10;
      const results = [];

      for (let i = 0; i < BURST_SIZE; i++) {
        const start = Date.now();
        try {
          const response = await assistantClient.chatWithAssistant({
            text: `Burst test ${i}: What is ${i * 2}?`,
            assistant_id: ASSISTANT_ID,
          });
          results.push({
            index: i,
            status: response.status,
            elapsed: Date.now() - start,
            error: null,
          });
        } catch (err) {
          results.push({
            index: i,
            status: "error",
            elapsed: Date.now() - start,
            error: err.message,
          });
        }
      }

      const successful = results.filter((r) => r.status === 200);
      const failed = results.filter((r) => r.status !== 200);
      const avgTime = successful.length > 0 ? successful.reduce((a, b) => a + b.elapsed, 0) / successful.length : 0;

      console.log(`Burst test: ${successful.length}/${BURST_SIZE} succeeded`);
      console.log(`Average response time: ${Math.round(avgTime)}ms`);
      if (failed.length > 0) {
        console.log(`Failed requests: ${JSON.stringify(failed)}`);
      }

      // At least 90% success — exponential backoff should handle transient 429s
      expect(successful.length).toBeGreaterThanOrEqual(Math.ceil(BURST_SIZE * 0.9));

      // No raw 429s should reach the user
      const user429s = results.filter((r) => r.status === 429);
      expect(user429s.length).toBe(0);
    }
  );

  test(
    "IXHS-7503: should recover after a burst of rapid requests (circuit breaker recovery)",
    {
      tag: ["@IXHS-7503"],
    },
    async ({ assistantClient }) => {
      // Send a rapid burst to potentially trigger rate limiting / circuit breaker
      const burstPromises = [];
      for (let i = 0; i < 8; i++) {
        burstPromises.push(
          assistantClient
            .chatWithAssistant({
              text: `Rapid ${i}: Reply with OK`,
              assistant_id: ASSISTANT_ID,
            })
            .catch((err) => ({ status: "error", error: err.message }))
        );
      }
      await Promise.allSettled(burstPromises);

      // Allow circuit breaker / backoff to settle
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // Post-burst request should succeed — circuit breaker should recover
      const recoveryResponse = await assistantClient.chatWithAssistant({
        text: "Are you available? Reply with yes.",
        assistant_id: ASSISTANT_ID,
      });

      expect(recoveryResponse.status).toBe(200);
      console.log("Recovery request after burst: succeeded");
    }
  );
});
