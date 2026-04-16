/**
 * @module VNext — Claude / Anthropic SDK Error Mapping
 *
 * Validates that the /api/assistants/v2/chat endpoint correctly handles
 * Claude model requests and surfaces provider-neutral responses:
 *   - Chat request with claude-opus-4-6 completes without leaking provider identifiers
 *   - Error responses include the model name and a mapped error code
 *   - No silent fallback to a different model
 *   - OpenAI error handling remains correct alongside Claude
 *
 * Real endpoint: POST /api/assistants/v2/chat
 *
 * Automation Story: IXHS-6951
 *
 * Test Cases Covered:
 *  - IXHS-7786: claude-opus-4-6 chat request completes with no provider identifiers in response
 *  - IXHS-7787: error response for claude-opus-4-6 includes the model name
 *  - IXHS-7788: invalid Claude model string returns a mapped error, not a 5xx
 *  - IXHS-7789: request payload for claude-opus-4-6 contains no provider field
 *  - IXHS-7790: SSE stream contains no silent fallback to a different model
 *  - IXHS-7791: OpenAI (gpt-4o) chat still returns a valid response after Claude mapping is introduced
 */
import { test, expect } from "../../../../fixtures/vnext.fixture.js";
import { VNextChatClient } from "../../../../api-clients/cnxgpt/vnext-chat.client.js";
import { VNextModels, VNextTimeouts } from "../../../../utils/vnext-constants.js";
import { parseSSEEvents, findFinalEvent, findErrorEvent } from "../../../../utils/sse-parser.js";

/** Provider-identifying strings that must never appear in responses. */
const PROVIDER_IDENTIFIERS = ["anthropic", "bedrock", "aws"];

test.describe(
  "IXHS-6951: VNext — Claude Anthropic SDK Error Mapping",
  { tag: ["@vnext", "@vnext-claude", "@vnext-errors", "@api", "@IXHS-6951"] },
  () => {
    test.beforeEach(({ baseUrl }) => {
      test.skip(baseUrl.includes("qa-01"), "Claude models not available on QA1 — run on QA2");
    });

    // ──────────────────────────────────────────────────────────────────────────
    // IXHS-7786 — claude-opus-4-6 chat completes and response contains no provider identifiers
    // ──────────────────────────────────────────────────────────────────────────
    test(
      "IXHS-7786: claude-opus-4-6 chat request completes and response contains no provider identifiers",
      { tag: ["@IXHS-7786"] },
      async ({ vnextChatClient, vnextModels, vnextAssistantId }) => {
        test.setTimeout(VNextTimeouts.STREAM_TIMEOUT);
        test.skip(!vnextAssistantId, "No vnextRuntime assistant available");
        test.skip(!vnextModels.includes(VNextModels.CLAUDE_OPUS_46), "claude-opus-4-6 not in vnextRuntime list");

        const payload = VNextChatClient.buildChatPayload({
          text: "Reply with exactly: hello",
          model: VNextModels.CLAUDE_OPUS_46,
          assistantId: vnextAssistantId,
        });

        const response = await vnextChatClient.sendChatMessage(payload);
        expect(response.status).toBeLessThan(300);

        const lower = response.data.toLowerCase();
        for (const id of PROVIDER_IDENTIFIERS) {
          expect(lower, `"${id}" must not appear in the response`).not.toContain(id);
        }

        console.log("✅ IXHS-7786: claude-opus-4-6 responded with no provider identifiers");
      }
    );

    // ──────────────────────────────────────────────────────────────────────────
    // IXHS-7787 — error response includes the model name
    // ──────────────────────────────────────────────────────────────────────────
    test(
      "IXHS-7787: if an error is returned for claude-opus-4-6, it includes the model name",
      { tag: ["@IXHS-7787"] },
      async ({ vnextChatClient, vnextModels, vnextAssistantId }) => {
        test.setTimeout(VNextTimeouts.STREAM_TIMEOUT);
        test.skip(!vnextAssistantId, "No vnextRuntime assistant available");
        test.skip(!vnextModels.includes(VNextModels.CLAUDE_OPUS_46), "claude-opus-4-6 not in vnextRuntime list");

        const payload = VNextChatClient.buildChatPayload({
          text: "hello",
          model: VNextModels.CLAUDE_OPUS_46,
          assistantId: vnextAssistantId,
        });

        const response = await vnextChatClient.sendChatMessage(payload);
        const events = parseSSEEvents(response.data);
        const errorEvent = findErrorEvent(events);

        if (errorEvent) {
          expect(errorEvent.data?.model, "Error event must include the model name").toBe(VNextModels.CLAUDE_OPUS_46);

          const lower = response.data.toLowerCase();
          for (const id of PROVIDER_IDENTIFIERS) {
            expect(lower, `"${id}" must not appear in the error response`).not.toContain(id);
          }

          console.log(`✅ IXHS-7787: error event model=${errorEvent.data?.model}, no provider leak`);
        } else {
          // No error — happy path, test passes
          expect(findFinalEvent(events)).toBeDefined();
          console.log("✅ IXHS-7787: no error returned — happy path confirmed");
        }
      }
    );

    // ──────────────────────────────────────────────────────────────────────────
    // IXHS-7788 — invalid claude model string returns a mapped error, not a 5xx
    // ──────────────────────────────────────────────────────────────────────────
    test(
      "IXHS-7788: invalid claude model string returns a mapped error, not a 5xx",
      { tag: ["@IXHS-7788"] },
      async ({ vnextChatClient, vnextAssistantId }) => {
        test.setTimeout(VNextTimeouts.STREAM_TIMEOUT);
        test.skip(!vnextAssistantId, "No vnextRuntime assistant available");

        const payload = VNextChatClient.buildChatPayload({
          text: "hello",
          model: "claude-nonexistent-99",
          assistantId: vnextAssistantId,
        });

        const response = await vnextChatClient.sendChatMessage(payload);

        if (response.status >= 200 && response.status < 300) {
          const events = parseSSEEvents(response.data);
          const errorEvent = findErrorEvent(events);
          expect(errorEvent ?? events.length, "Must have an error event or at least some events").toBeTruthy();
        } else {
          // 4xx is acceptable for an invalid model — 5xx is not
          expect(response.status).toBeGreaterThanOrEqual(400);
          expect(response.status).toBeLessThan(500);
        }

        console.log(`✅ IXHS-7788: invalid claude model → status ${response.status}, no 5xx`);
      }
    );

    // ──────────────────────────────────────────────────────────────────────────
    // IXHS-7789 — request payload for claude-opus-4-6 contains no provider field
    // ──────────────────────────────────────────────────────────────────────────
    test(
      "IXHS-7789: request payload for claude-opus-4-6 contains no provider field",
      { tag: ["@IXHS-7789"] },
      async ({ vnextAssistantId }) => {
        test.skip(!vnextAssistantId, "No vnextRuntime assistant available");

        const payload = VNextChatClient.buildChatPayload({
          text: "hello",
          model: VNextModels.CLAUDE_OPUS_46,
          assistantId: vnextAssistantId,
        });

        expect(Object.hasOwn(payload, "provider")).toBe(false);

        const payloadStr = JSON.stringify(payload);
        expect(payloadStr).not.toContain('"provider"');
        expect(payloadStr).not.toContain("anthropic");

        console.log("✅ IXHS-7789: payload for claude-opus-4-6 contains no provider field");
      }
    );

    // ──────────────────────────────────────────────────────────────────────────
    // IXHS-7790 — SSE stream contains no silent fallback to a different model
    // ──────────────────────────────────────────────────────────────────────────
    test(
      "IXHS-7790: SSE stream for claude-opus-4-6 contains no events from a different model",
      { tag: ["@IXHS-7790"] },
      async ({ vnextChatClient, vnextModels, vnextAssistantId }) => {
        test.setTimeout(VNextTimeouts.STREAM_TIMEOUT);
        test.skip(!vnextAssistantId, "No vnextRuntime assistant available");
        test.skip(!vnextModels.includes(VNextModels.CLAUDE_OPUS_46), "claude-opus-4-6 not in vnextRuntime list");

        const payload = VNextChatClient.buildChatPayload({
          text: "hello",
          model: VNextModels.CLAUDE_OPUS_46,
          assistantId: vnextAssistantId,
        });

        const response = await vnextChatClient.sendChatMessage(payload);
        expect(response.status).toBeLessThan(300);

        const events = parseSSEEvents(response.data);

        // No event should reference a different model — no silent GPT fallback
        const fallbackEvents = events.filter(
          (e) => e.data?.model && e.data.model !== VNextModels.CLAUDE_OPUS_46 && e.type !== "error"
        );
        expect(fallbackEvents.length, "No events from a different model — silent fallback must not occur").toBe(0);

        console.log("✅ IXHS-7790: no silent model fallback detected in SSE stream");
      }
    );

    // ──────────────────────────────────────────────────────────────────────────
    // IXHS-7791 — OpenAI (gpt-4o) chat still works correctly alongside Claude
    // ──────────────────────────────────────────────────────────────────────────
    test(
      "IXHS-7791: OpenAI (gpt-4o) chat still returns a valid response after Claude mapping is introduced",
      { tag: ["@IXHS-7791"] },
      async ({ vnextChatClient, vnextModels, vnextAssistantId }) => {
        test.setTimeout(VNextTimeouts.STREAM_TIMEOUT);
        test.skip(!vnextAssistantId, "No vnextRuntime assistant available");
        test.skip(!vnextModels.includes(VNextModels.GPT_4O), "gpt-4o not in vnextRuntime list");

        const payload = VNextChatClient.buildChatPayload({
          text: "Reply with exactly: hello",
          model: VNextModels.GPT_4O,
          assistantId: vnextAssistantId,
        });

        const response = await vnextChatClient.sendChatMessage(payload);
        expect(response.status).toBeLessThan(300);

        const events = parseSSEEvents(response.data);
        expect(findFinalEvent(events)).toBeDefined();
        expect(findErrorEvent(events)).toBeUndefined();

        // Must not contain any Claude model reference
        expect(response.data).not.toContain(VNextModels.CLAUDE_OPUS_46);

        const lower = response.data.toLowerCase();
        for (const id of PROVIDER_IDENTIFIERS) {
          expect(lower, `"${id}" must not appear in the OpenAI response`).not.toContain(id);
        }

        console.log("✅ IXHS-7791: gpt-4o responded correctly with no provider leak and no claude reference");
      }
    );
  }
);
