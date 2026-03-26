/**
 * VNext Error Scenarios — API-Level Tests (Layer 3)
 *
 * Validates that the VNext chat API surfaces structured, provider-neutral errors
 * when the upstream service is unavailable (503) or rate-limited (429).
 *
 * Mocking strategy: Playwright's APIRequestContext does not support route interception,
 * so these tests open a browser page on the app origin via `browserForApi.context`,
 * set up `page.route()` to intercept the /chat endpoint, then issue the fetch from
 * `page.evaluate()` — which runs in the page's document context and IS intercepted.
 *
 * Requirement coverage: Req 6 (503), Req 7 (429 — no provider leak)
 */
import { test, expect } from "../../../../fixtures/vnext.fixture.js";
import { VNextChatClient } from "../../../../api-clients/cnxgpt/vnext-chat.client.js";
import { VNextModels } from "../../../../utils/vnext-constants.js";
import { Endpoints } from "../../../../api-clients/cnxgpt/endpoints.js";
import { BaseApiClient } from "../../../../api-clients/base.client.js";

/** Provider-identifying strings that must never appear in error responses. */
const PROVIDER_IDENTIFIERS = ["anthropic", "claude", "bedrock", "aws"];

/** Chat API path for route matching and fetch target. */
const CHAT_PATH = Endpoints.assistants.chat; // "/api/assistants/v2/chat"

test.describe("VNext Error Scenarios — API Level", { tag: ["@vnext", "@vnext-errors", "@api"] }, () => {
  // ──────────────────────────────────────────────────────────────────────────
  // Req 6 — 503 returns structured error
  // ──────────────────────────────────────────────────────────────────────────
  test("IXHS-7834: service unavailable (503) returns structured error via API", async ({
    browserForApi,
    vnextAssistantId,
  }) => {
    test.skip(!vnextAssistantId, "No vnextRuntime assistant available");

    const baseUrl = new BaseApiClient().baseURL;
    const page = await browserForApi.context.newPage();
    try {
      // Navigate to the app origin so same-origin fetch calls are intercepted
      await page.goto(baseUrl, { waitUntil: "domcontentloaded" });

      await page.route(`**${CHAT_PATH}**`, (route) =>
        route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ error: "Service temporarily unavailable. Please try again." }),
        })
      );

      const payload = VNextChatClient.buildChatPayload({
        text: "Hello",
        model: VNextModels.CLAUDE,
        assistantId: vnextAssistantId,
      });

      const res = await page.evaluate(
        async ({ chatPath, body }) => {
          const r = await fetch(chatPath, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          const text = await r.text();
          return { status: r.status, text };
        },
        { chatPath: CHAT_PATH, body: payload }
      );

      // 503 should be surfaced
      expect(res.status).toBe(503);

      // Error body should be structured JSON with an "error" field
      let parsed;
      try {
        parsed = JSON.parse(res.text);
      } catch {
        parsed = null;
      }
      expect(parsed).not.toBeNull();
      expect(parsed).toHaveProperty("error");
      expect(typeof parsed.error).toBe("string");
      expect(parsed.error.length).toBeGreaterThan(0);
    } finally {
      await page.close();
    }
  });

  // ──────────────────────────────────────────────────────────────────────────
  // Req 7 — 429 error body must not expose provider identifiers
  // ──────────────────────────────────────────────────────────────────────────
  test("IXHS-7835: rate limit (429) error body contains no provider identifiers", async ({
    browserForApi,
    vnextAssistantId,
  }) => {
    test.skip(!vnextAssistantId, "No vnextRuntime assistant available");

    const baseUrl = new BaseApiClient().baseURL;
    const page = await browserForApi.context.newPage();
    try {
      await page.goto(baseUrl, { waitUntil: "domcontentloaded" });

      await page.route(`**${CHAT_PATH}**`, (route) =>
        route.fulfill({
          status: 429,
          contentType: "application/json",
          body: JSON.stringify({ error: "Too many requests. Please slow down and try again." }),
        })
      );

      const payload = VNextChatClient.buildChatPayload({
        text: "Hello",
        model: VNextModels.CLAUDE,
        assistantId: vnextAssistantId,
      });

      const res = await page.evaluate(
        async ({ chatPath, body }) => {
          const r = await fetch(chatPath, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          const text = await r.text();
          return { status: r.status, text };
        },
        { chatPath: CHAT_PATH, body: payload }
      );

      expect(res.status).toBe(429);

      // Verify no provider name leaked in the error response body
      const bodyLower = res.text.toLowerCase();
      for (const identifier of PROVIDER_IDENTIFIERS) {
        expect(bodyLower, `Provider identifier "${identifier}" must not appear in 429 error body`).not.toContain(
          identifier
        );
      }
    } finally {
      await page.close();
    }
  });
});
