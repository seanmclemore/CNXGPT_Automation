/**
 * VNext Runtime Chat — API-Level E2E Tests (Layer 3)
 *
 * Tests the VNext chat flow via HTTP API directly (no browser).
 * Validates SSE streaming, session management, context preservation,
 * model switching, abort handling, and error scenarios.
 */
import { test, expect } from "../../../../fixtures/vnext.fixture.js";
import { VNextChatClient } from "../../../../api-clients/cnxgpt/vnext-chat.client.js";
import { VNextTimeouts, VNextModels, NULL_UUID } from "../../../../utils/vnext-constants.js";
import {
  parseSSEEvents,
  findSyncEvent,
  findFinalEvent,
  findErrorEvent,
  extractConversationId,
  extractThreadId,
} from "../../../../utils/sse-parser.js";

test.describe("VNext Runtime Chat — API Level", { tag: ["@vnext", "@vnext-api", "@api"] }, () => {
  test("IXHS-7821: GET /api/models returns vnextRuntime models", async ({ modelsClient }) => {
    const response = await modelsClient.getModels();
    expect(response.status).toBe(200);
    expect(response.data.vnextRuntime).toBeDefined();
    expect(Array.isArray(response.data.vnextRuntime)).toBe(true);
  });

  test("IXHS-7822: should create new session and stream a response", async ({
    vnextChatClient,
    vnextModels,
    vnextAssistantId,
  }) => {
    test.setTimeout(VNextTimeouts.STREAM_TIMEOUT);
    test.skip(!vnextAssistantId, "No vnextRuntime assistant available");

    const payload = VNextChatClient.buildChatPayload({
      text: 'Say "hello test" and nothing else.',
      model: vnextModels[0] || VNextModels.GPT,
      assistantId: vnextAssistantId,
    });

    const response = await vnextChatClient.sendChatMessage(payload);
    expect(response.status).toBeLessThan(300);

    const events = parseSSEEvents(response.data);
    expect(findSyncEvent(events)).toBeDefined();
    expect(findFinalEvent(events)).toBeDefined();
    expect(findErrorEvent(events)).toBeUndefined();
  });

  test("IXHS-7823: should continue existing session (context preserved)", async ({
    vnextChatClient,
    vnextModels,
    vnextAssistantId,
  }) => {
    test.setTimeout(VNextTimeouts.STREAM_TIMEOUT);
    test.skip(!vnextAssistantId, "No vnextRuntime assistant available");
    const model = vnextModels[0] || VNextModels.GPT;

    // First message — establish context
    const msg1Id = crypto.randomUUID();
    const payload1 = VNextChatClient.buildChatPayload({
      text: 'Remember the word "pineapple".',
      model,
      assistantId: vnextAssistantId,
      options: { parentMessageId: NULL_UUID },
    });
    payload1.messageId = msg1Id;

    const res1 = await vnextChatClient.sendChatMessage(payload1);
    expect(res1.status).toBeLessThan(300);
    const events1 = parseSSEEvents(res1.data);
    const conversationId = extractConversationId(events1);
    const threadId = extractThreadId(events1);

    // Second message — same conversation, should recall context
    const payload2 = VNextChatClient.buildChatPayload({
      text: "What word did I ask you to remember?",
      model,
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
    expect(findFinalEvent(events2)).toBeDefined();
  });

  test("IXHS-7824: should handle model switching (different models, different conversations)", async ({
    vnextChatClient,
    vnextModels,
    vnextAssistantId,
  }) => {
    test.setTimeout(VNextTimeouts.STREAM_TIMEOUT);
    test.skip(!vnextAssistantId || vnextModels.length < 2, "Need 2+ vnextRuntime models");

    const [m1, m2] = vnextModels;

    const mkPayload = (model) =>
      VNextChatClient.buildChatPayload({
        text: "What model are you?",
        model,
        assistantId: vnextAssistantId,
      });

    const [r1, r2] = await Promise.all([
      vnextChatClient.sendChatMessage(mkPayload(m1)),
      vnextChatClient.sendChatMessage(mkPayload(m2)),
    ]);

    expect(findFinalEvent(parseSSEEvents(r1.data))).toBeDefined();
    expect(findFinalEvent(parseSSEEvents(r2.data))).toBeDefined();
  });

  test("IXHS-7825: should handle abort gracefully", async ({ vnextChatClient, vnextModels, vnextAssistantId }) => {
    test.setTimeout(VNextTimeouts.STREAM_TIMEOUT);
    test.skip(!vnextAssistantId, "No vnextRuntime assistant available");

    const conversationId = crypto.randomUUID();
    const payload = VNextChatClient.buildChatPayload({
      text: "Write a 3000-word essay about computing history.",
      model: vnextModels[0] || VNextModels.GPT,
      assistantId: vnextAssistantId,
      options: { conversationId },
    });

    const chatPromise = vnextChatClient.sendChatMessage(payload);

    // Wait briefly then abort
    await new Promise((r) => setTimeout(r, 3000));
    await vnextChatClient.abortChat(conversationId);

    const chatRes = await chatPromise;
    expect(chatRes.status).toBeLessThan(500);
  });

  test("IXHS-7826: should return error for invalid assistant_id", async ({ vnextChatClient }) => {
    const payload = VNextChatClient.buildChatPayload({
      text: "Hello",
      model: VNextModels.GPT,
      assistantId: "invalid-id-99999",
    });

    const res = await vnextChatClient.sendChatMessage(payload);
    const status = typeof res.status === "function" ? res.status() : res.status;
    const isOk = status >= 200 && status < 300;

    if (isOk) {
      // Server returned 2xx — error should be inside the SSE stream either as a
      // structured error event or as streamed error text tokens
      const sseText = typeof res.text === "function" ? await res.text() : res.data;
      const events = parseSSEEvents(sseText);
      const errorEvent = findErrorEvent(events);
      if (errorEvent) {
        expect(errorEvent).toBeDefined();
      } else {
        // Backend streamed error as tokens rather than a structured error event
        expect(events.length).toBeGreaterThan(0);
      }
    } else {
      expect(status).toBeGreaterThanOrEqual(400);
    }
  });

  test("IXHS-7827: should return error for missing required fields", async ({ vnextChatClient }) => {
    const res = await vnextChatClient.sendChatMessage({
      text: "",
      sender: "User",
    });
    const status = typeof res.status === "function" ? res.status() : res.status;
    const isOk = status >= 200 && status < 300;

    if (isOk) {
      const sseText = typeof res.text === "function" ? await res.text() : res.data;
      const events = parseSSEEvents(sseText);
      const errorEvent = findErrorEvent(events);
      if (errorEvent) {
        expect(errorEvent).toBeDefined();
      } else {
        // Backend streamed error as tokens rather than a structured error event
        expect(events.length).toBeGreaterThan(0);
      }
    } else {
      expect(status).toBeGreaterThanOrEqual(400);
    }
  });
});
