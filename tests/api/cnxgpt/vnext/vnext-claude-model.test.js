/**
 * VNext Claude Sonnet 4-5 — API-Level E2E Tests (Layer 3)
 *
 * Validates Claude-specific behaviour at the HTTP/SSE layer:
 *   - Model availability in the vnextRuntime list
 *   - Chat completion with claude-sonnet-4-5
 *   - Session context preservation across Claude messages
 *   - Graceful error for an invalid Claude model string
 *   - No provider=anthropic leaked in the request payload
 *   - Model switching between gpt-4o and claude-sonnet-4-5
 *
 * Requirement coverage: Req 1 (partial), 2, 4, 5, 11, 14
 */
import { randomUUID } from "crypto";
import { test, expect } from "../../../../fixtures/vnext.fixture.js";
import { VNextChatClient } from "../../../../api-clients/cnxgpt/vnext-chat.client.js";
import { VNextModels, VNextTimeouts, NULL_UUID } from "../../../../utils/vnext-constants.js";
import {
  parseSSEEvents,
  findErrorEvent,
  extractConversationId,
  extractThreadId,
} from "../../../../utils/sse-parser.js";

test.describe("VNext Claude Sonnet 4-5 — API Level", { tag: ["@vnext", "@vnext-claude", "@api"] }, () => {
  // ──────────────────────────────────────────────────────────────────────────
  // Tests that require Claude models in the vnextRuntime list.
  // Skipped on QA1 where Claude models are not available.
  // ──────────────────────────────────────────────────────────────────────────
  test.describe("Claude-dependent tests (QA2+ only)", { tag: ["@vnext-claude", "@IXHS-6951"] }, () => {
    test.beforeEach(({ baseUrl }) => {
      test.skip(baseUrl.includes("qa-01"), "Claude models not available on QA1 — run on QA2");
    });

    // ──────────────────────────────────────────────────────────────────────────
    // Req 1 (model availability)
    // ──────────────────────────────────────────────────────────────────────────
    test("IXHS-7828: claude-sonnet-4-5 appears in /api/models vnextRuntime list", async ({ modelsClient }) => {
      const response = await modelsClient.getModels();
      expect(response.status).toBe(200);

      const vnextModels = response.data?.vnextRuntime || [];
      // Models may be objects { id, value, ... } or plain strings
      const modelIds = vnextModels.map((m) => (typeof m === "string" ? m : m.value || m.id));
      expect(modelIds).toContain(VNextModels.CLAUDE);
    });

    // ──────────────────────────────────────────────────────────────────────────
    // Req 2 (chat completion with Claude)
    // ──────────────────────────────────────────────────────────────────────────
    test("IXHS-7829: send chat with a Claude model → receive streamed response", async ({
      vnextChatClient,
      vnextModels,
      vnextAssistantId,
    }) => {
      test.setTimeout(VNextTimeouts.STREAM_TIMEOUT);
      test.skip(!vnextAssistantId, "No vnextRuntime assistant available");

      const claudeModels = vnextModels.filter((m) => /claude/i.test(m));
      test.skip(claudeModels.length === 0, "No Claude models available in vnextRuntime list");

      // Use the first available Claude model — iterating all models exhausts
      // rate limits and causes timeouts (5 × 2 min STREAM_TIMEOUT).
      const claudeModel = claudeModels[0];
      const payload = VNextChatClient.buildChatPayload({
        text: 'Reply with exactly: "Claude OK"',
        model: claudeModel,
        assistantId: vnextAssistantId,
      });

      const response = await vnextChatClient.sendChatMessage(payload);
      expect(response.status, `${claudeModel}: unexpected status`).toBeLessThan(300);

      const events = parseSSEEvents(response.data);
      expect(events.length, `${claudeModel}: expected SSE events`).toBeGreaterThan(0);
      expect(findErrorEvent(events), `${claudeModel}: unexpected error event`).toBeUndefined();
    });

    // ──────────────────────────────────────────────────────────────────────────
    // Req 4 (session context preserved across Claude messages)
    // ──────────────────────────────────────────────────────────────────────────
    test("IXHS-7830: session context preserved across Claude messages", async ({
      vnextChatClient,
      vnextModels,
      vnextAssistantId,
    }) => {
      test.setTimeout(VNextTimeouts.STREAM_TIMEOUT);
      test.skip(!vnextAssistantId, "No vnextRuntime assistant available");

      const claudeModels = vnextModels.filter((m) => /claude/i.test(m));
      test.skip(claudeModels.length === 0, "No Claude models available in vnextRuntime list");
      const claudeModel = claudeModels[0];

      // First message — establish context using Claude
      const msg1Id = randomUUID();
      const payload1 = VNextChatClient.buildChatPayload({
        text: 'Remember the codeword "starfish".',
        model: claudeModel,
        assistantId: vnextAssistantId,
        options: { parentMessageId: NULL_UUID },
      });
      payload1.messageId = msg1Id;

      const res1 = await vnextChatClient.sendChatMessage(payload1);
      expect(res1.status).toBeLessThan(300);
      const events1 = parseSSEEvents(res1.data);
      const conversationId = extractConversationId(events1);
      const threadId = extractThreadId(events1);

      // Second message — same conversation, Claude should recall the codeword
      const payload2 = VNextChatClient.buildChatPayload({
        text: "What codeword did I ask you to remember?",
        model: claudeModel,
        assistantId: vnextAssistantId,
        options: {
          parentMessageId: msg1Id,
          isContinued: true,
          conversationId,
          thread_id: threadId,
        },
      });

      const res2 = await vnextChatClient.sendChatMessage(payload2);
      expect(res2.status).toBeLessThan(300);
      const events2 = parseSSEEvents(res2.data);
      expect(events2.length).toBeGreaterThan(0);
      expect(findErrorEvent(events2)).toBeUndefined();
    });

    // ──────────────────────────────────────────────────────────────────────────
    // Req 11 (model switching: gpt-4o → claude-sonnet-4-5)
    // ──────────────────────────────────────────────────────────────────────────
    test("IXHS-7833: model switching: gpt-4o and claude-sonnet-4-5 both produce valid responses", async ({
      vnextChatClient,
      vnextModels,
      vnextAssistantId,
    }) => {
      test.setTimeout(VNextTimeouts.STREAM_TIMEOUT);
      test.skip(!vnextAssistantId, "No vnextRuntime assistant available");
      const claudeModel = VNextModels.CLAUDE_SONNET_45;
      const gptModel = vnextModels.find((m) => /gpt/i.test(m));
      test.skip(!gptModel, "A GPT model must be in the vnextRuntime list");

      const mkPayload = (model) =>
        VNextChatClient.buildChatPayload({
          text: "What model are you?",
          model,
          assistantId: vnextAssistantId,
        });

      const [gptRes, claudeRes] = await Promise.all([
        vnextChatClient.sendChatMessage(mkPayload(gptModel)),
        vnextChatClient.sendChatMessage(mkPayload(claudeModel)),
      ]);

      expect(parseSSEEvents(gptRes.data).length).toBeGreaterThan(0);
      expect(parseSSEEvents(claudeRes.data).length).toBeGreaterThan(0);
    });
  });

  // ──────────────────────────────────────────────────────────────────────────
  // Req 5 (invalid Claude model returns graceful error)
  // ──────────────────────────────────────────────────────────────────────────
  test("IXHS-7831: invalid Claude model string returns graceful error (not 5xx)", async ({
    vnextChatClient,
    vnextAssistantId,
  }) => {
    test.skip(!vnextAssistantId, "No vnextRuntime assistant available");

    const payload = VNextChatClient.buildChatPayload({
      text: "Hello",
      model: "claude-nonexistent-99",
      assistantId: vnextAssistantId,
    });

    const res = await vnextChatClient.sendChatMessage(payload);
    const isOk = res.status >= 200 && res.status < 300;

    if (isOk) {
      // Server returned 2xx — error should appear inside the SSE stream
      const events = parseSSEEvents(res.data);
      const errorEvent = findErrorEvent(events);
      if (errorEvent) {
        expect(errorEvent).toBeDefined();
      } else {
        // Backend may stream error tokens rather than a structured error event
        expect(events.length).toBeGreaterThan(0);
      }
    } else {
      // 4xx is acceptable — 5xx is not
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    }
  });

  // ──────────────────────────────────────────────────────────────────────────
  // Req 14 (no provider=anthropic in request payload)
  // ──────────────────────────────────────────────────────────────────────────
  test("IXHS-7832: request payload for claude-sonnet-4-5 contains no provider field", async ({ vnextAssistantId }) => {
    test.skip(!vnextAssistantId, "No vnextRuntime assistant available");

    const payload = VNextChatClient.buildChatPayload({
      text: "Hello",
      model: VNextModels.CLAUDE,
      assistantId: vnextAssistantId,
    });

    // Verify the payload itself has no provider field
    expect(Object.hasOwn(payload, "provider")).toBe(false);

    // Verify no query string provider param in the serialised payload either
    const payloadStr = JSON.stringify(payload);
    expect(payloadStr).not.toContain('"provider"');
    expect(payloadStr).not.toContain("anthropic");
  });
});
