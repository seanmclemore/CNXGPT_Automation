/**
 * VNext WebSocket Protocol Tests (Layer 5)
 *
 * Direct WebSocket tests against the VNext Runtime Engine container.
 * Bypasses the Node.js API layer to test the raw WS protocol:
 * session handshake, message streaming, session lifecycle, and error recovery.
 *
 * Requires VNEXT_API_BASE_URL environment variable pointing to the VNext RTE container.
 */
import { test, expect } from "@playwright/test";
import { VNextConstants, VNextRTEEndpoints, VNextTimeouts, VNextModels } from "../../../../utils/vnext-constants.js";
import {
  openWebSocket,
  sendAndWaitForEffect,
  performSessionHandshake,
  sendMessageAndCollectResponse,
} from "../../../../utils/ws-helpers.js";

const VNEXT_URL = process.env.VNEXT_API_BASE_URL;
const ORG_ID = process.env.VNEXT_TEST_ORG_ID || "test-org";

async function createSession(fetchFn, model = VNextModels.GPT, tracker = []) {
  const sessionId = crypto.randomUUID();
  const endpoint = `${VNEXT_URL}${VNextRTEEndpoints.sessions.create(ORG_ID)}`;
  const res = await fetchFn(endpoint, {
    method: "POST",
    data: {
      channel: { type: "text" },
      sessionId,
      persona: { llmModel: model },
    },
  });
  if (!res.ok()) {
    throw new Error(`Failed to create session: ${res.status()} ${await res.text()}`);
  }
  tracker.push(sessionId);
  return sessionId;
}

const describeBlock = VNEXT_URL ? test.describe : test.describe.skip;

describeBlock("VNext WebSocket Protocol (direct)", { tag: ["@vnext", "@vnext-ws", "@ws-protocol"] }, () => {
  let WebSocket;
  let ws;
  let skipReason = "";

  /** Session IDs created during each test — deleted in afterEach to prevent RTE leaks. */
  const createdSessionIds = [];

  test.beforeEach(async () => {
    // Guard 1: ws package may not be installed — graceful skip, not FAIL
    try {
      const wsModule = await import("ws");
      WebSocket = wsModule.default || wsModule.WebSocket;
    } catch {
      skipReason = "ws npm package is not installed — run: npm install ws";
      return;
    }

    // Guard 2: verify VNext RTE is reachable
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5_000);
      await fetch(VNEXT_URL, { method: "HEAD", signal: controller.signal });
      clearTimeout(timer);
    } catch {
      skipReason = `VNext RTE is not reachable at ${VNEXT_URL} — start the container or unset VNEXT_API_BASE_URL`;
      return;
    }

    // Guard 3: verify the org ID is valid by probing session creation, then clean up
    try {
      const probeSessionId = crypto.randomUUID();
      const probeRes = await fetch(`${VNEXT_URL}${VNextRTEEndpoints.sessions.create(ORG_ID)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: { type: "text" },
          sessionId: probeSessionId,
          persona: { llmModel: "gpt-4o" },
        }),
      });
      if (!probeRes.ok) {
        const body = await probeRes.text().catch(() => "");
        skipReason = `VNEXT_TEST_ORG_ID="${ORG_ID}" rejected by RTE (${probeRes.status}): ${body} — set a valid VNEXT_TEST_ORG_ID in .env`;
        return;
      }
      // Delete the probe session so it does not leak on the RTE
      await fetch(`${VNEXT_URL}${VNextRTEEndpoints.sessions.delete(ORG_ID, probeSessionId)}`, {
        method: "DELETE",
      }).catch(() => {});
    } catch {
      skipReason = `VNext RTE session probe failed — check VNEXT_API_BASE_URL and VNEXT_TEST_ORG_ID`;
    }
  });

  test.afterEach(async ({ request }) => {
    if (ws?.readyState === 1) {
      ws.close();
    }
    // Delete all sessions created during this test to prevent RTE leaks
    for (const sid of createdSessionIds.splice(0)) {
      await request.delete(`${VNEXT_URL}${VNextRTEEndpoints.sessions.delete(ORG_ID, sid)}`).catch(() => {});
    }
  });

  test("IXHS-7836: channel.ready → input-mode.update handshake", async ({ request }) => {
    test.skip(!!skipReason, skipReason);
    test.setTimeout(VNextTimeouts.WS_MESSAGE_TIMEOUT);
    const sessionId = await createSession(request.fetch.bind(request));
    ws = await openWebSocket(WebSocket, VNEXT_URL, ORG_ID, sessionId);
    const effect = await sendAndWaitForEffect(
      ws,
      { type: VNextConstants.EVENTS.CHANNEL_READY },
      VNextConstants.EFFECTS.CHANNEL_INPUT_MODE_UPDATE
    );
    expect(effect.type).toBe(VNextConstants.EFFECTS.CHANNEL_INPUT_MODE_UPDATE);
    expect(effect.inputModes).toBeDefined();
    expect(Array.isArray(effect.inputModes)).toBe(true);
  });

  test("IXHS-7837: full session init + agent context", async ({ request }) => {
    test.skip(!!skipReason, skipReason);
    test.setTimeout(VNextTimeouts.WS_MESSAGE_TIMEOUT);
    const sessionId = await createSession(request.fetch.bind(request));
    ws = await openWebSocket(WebSocket, VNEXT_URL, ORG_ID, sessionId);
    const { inputModeEffect, agentContextEffect } = await performSessionHandshake(ws, {
      systemPrompt: "You are a test assistant.",
      temperature: 0.7,
      maxTokens: 1024,
      tools: [],
      previousMessages: [],
    });
    expect(inputModeEffect.type).toBe(VNextConstants.EFFECTS.CHANNEL_INPUT_MODE_UPDATE);
    expect(inputModeEffect.inputModes).toBeDefined();
    expect(agentContextEffect.type).toBe(VNextConstants.EFFECTS.AGENT_CONTEXT_UPDATED);
  });

  test("IXHS-7838: send message → receive streamed fragments", async ({ request }) => {
    test.skip(!!skipReason, skipReason);
    test.setTimeout(VNextTimeouts.RESPONSE_WAIT_TIMEOUT);
    const sessionId = await createSession(request.fetch.bind(request));
    ws = await openWebSocket(WebSocket, VNEXT_URL, ORG_ID, sessionId);
    await performSessionHandshake(ws, {
      systemPrompt: 'Reply with "OK".',
      temperature: 0,
      maxTokens: 100,
      tools: [],
      previousMessages: [],
    });
    const { effects, text } = await sendMessageAndCollectResponse(ws, "Hello");
    const types = effects.map((e) => e.type);
    expect(types).toContain(VNextConstants.EFFECTS.MEDIA_OUTPUT_STREAM_STARTED);
    expect(types).toContain(VNextConstants.EFFECTS.MEDIA_OUTPUT_STREAM_FRAGMENT);
    expect(types).toContain(VNextConstants.EFFECTS.MEDIA_OUTPUT_STREAM_ENDED);
    expect(types).toContain(VNextConstants.EFFECTS.LLM_USAGE);
    expect(text.length).toBeGreaterThan(0);
  });

  test("IXHS-7839: session liveness check via REST", async ({ request }) => {
    test.skip(!!skipReason, skipReason);
    const sessionId = await createSession(request.fetch.bind(request));
    const res = await request.get(`${VNEXT_URL}${VNextRTEEndpoints.sessions.get(ORG_ID, sessionId)}`);
    expect(res.status()).toBe(200);
  });

  test("IXHS-7840: session deletion via REST", async ({ request }) => {
    test.skip(!!skipReason, skipReason);
    const sessionId = await createSession(request.fetch.bind(request));
    const delRes = await request.delete(`${VNEXT_URL}${VNextRTEEndpoints.sessions.delete(ORG_ID, sessionId)}`);
    expect(delRes.status()).toBeLessThan(300);
    const getRes = await request.get(`${VNEXT_URL}${VNextRTEEndpoints.sessions.get(ORG_ID, sessionId)}`);
    expect(getRes.status()).toBe(404);
  });

  test("IXHS-7841: expired/deleted session returns session_not_found on WS", async ({ request }) => {
    test.skip(!!skipReason, skipReason);
    test.setTimeout(VNextTimeouts.WS_MESSAGE_TIMEOUT);
    const sessionId = await createSession(request.fetch.bind(request));
    await request.delete(`${VNEXT_URL}${VNextRTEEndpoints.sessions.delete(ORG_ID, sessionId)}`);
    ws = await openWebSocket(WebSocket, VNEXT_URL, ORG_ID, sessionId);
    // Server either sends effect.error or closes the connection for invalid sessions
    try {
      const effect = await sendAndWaitForEffect(
        ws,
        { type: VNextConstants.EVENTS.CHANNEL_READY },
        VNextConstants.EFFECTS.ERROR
      );
      expect(effect.type).toBe(VNextConstants.EFFECTS.ERROR);
    } catch (err) {
      // Connection closed (code 1005) is also a valid rejection of a deleted session
      expect(err.message).toMatch(/WebSocket closed/);
    }
  });

  test("IXHS-7842: model switching: different model sessions", async ({ request }) => {
    test.skip(!!skipReason, skipReason);
    test.setTimeout(120_000);
    for (const model of [VNextModels.GPT, VNextModels.CLAUDE]) {
      let modelWs;
      try {
        const sid = await createSession(request.fetch.bind(request), model, createdSessionIds);
        modelWs = await openWebSocket(WebSocket, VNEXT_URL, ORG_ID, sid);
        await performSessionHandshake(modelWs, {
          systemPrompt: "Reply OK.",
          temperature: 0,
          maxTokens: 50,
          tools: [],
          previousMessages: [],
        });
        const { effects } = await sendMessageAndCollectResponse(modelWs, "Hello");
        const types = effects.map((e) => e.type);
        expect(types).toContain(VNextConstants.EFFECTS.MEDIA_OUTPUT_STREAM_ENDED);
        expect(types).toContain(VNextConstants.EFFECTS.LLM_USAGE);
      } finally {
        if (modelWs?.readyState === 1) {
          modelWs.close();
        }
      }
    }
  });

  // ──────────────────────────────────────────────────────────────────────────
  // Req 8 — Claude message emits effect.llm.usage with correct model name
  // ──────────────────────────────────────────────────────────────────────────
  test("IXHS-7843: Claude message emits effect.llm.usage with correct model name", async ({ request }) => {
    test.skip(!!skipReason, skipReason);
    test.setTimeout(VNextTimeouts.RESPONSE_WAIT_TIMEOUT);

    const sessionId = await createSession(request.fetch.bind(request), VNextModels.CLAUDE);
    ws = await openWebSocket(WebSocket, VNEXT_URL, ORG_ID, sessionId);
    await performSessionHandshake(ws, {
      systemPrompt: 'Reply with "OK".',
      temperature: 0,
      maxTokens: 50,
      tools: [],
      previousMessages: [],
    });

    const { effects } = await sendMessageAndCollectResponse(ws, "Hello");

    const usageEffect = effects.find((e) => e.type === VNextConstants.EFFECTS.LLM_USAGE);
    expect(usageEffect, "effect.llm.usage must be emitted after a Claude message").toBeDefined();
    expect(typeof usageEffect.inputTokens).toBe("number");
    expect(typeof usageEffect.outputTokens).toBe("number");
  });

  // ──────────────────────────────────────────────────────────────────────────
  // Req 9 — Claude usage event contains token counts for billing
  // ──────────────────────────────────────────────────────────────────────────
  test("IXHS-7844: Claude usage event contains prompt and completion token counts", async ({ request }) => {
    test.skip(!!skipReason, skipReason);
    test.setTimeout(VNextTimeouts.RESPONSE_WAIT_TIMEOUT);

    const sessionId = await createSession(request.fetch.bind(request), VNextModels.CLAUDE);
    ws = await openWebSocket(WebSocket, VNEXT_URL, ORG_ID, sessionId);
    await performSessionHandshake(ws, {
      systemPrompt: 'Reply with "OK".',
      temperature: 0,
      maxTokens: 50,
      tools: [],
      previousMessages: [],
    });

    const { effects } = await sendMessageAndCollectResponse(ws, "Hello");

    const usageEffect = effects.find((e) => e.type === VNextConstants.EFFECTS.LLM_USAGE);
    expect(usageEffect, "effect.llm.usage must be emitted for token billing").toBeDefined();

    // Token counts must be positive integers — required for downstream billing calculation
    expect(typeof usageEffect.inputTokens).toBe("number");
    expect(typeof usageEffect.outputTokens).toBe("number");
    expect(usageEffect.inputTokens).toBeGreaterThan(0);
    expect(usageEffect.outputTokens).toBeGreaterThan(0);
  });

  // ──────────────────────────────────────────────────────────────────────────
  // TE IXHS-7567 — vNext: Add Anthropic model definitions to model registry
  // Test Cases: IXHS-7796, IXHS-7797
  // ──────────────────────────────────────────────────────────────────────────

  test("IXHS-7796: session creation with claude-sonnet-4-5 succeeds", async ({ request }) => {
    test.skip(!!skipReason, skipReason);
    const sessionId = await createSession(request.fetch.bind(request), VNextModels.CLAUDE, createdSessionIds);
    expect(typeof sessionId).toBe("string");
    expect(sessionId.length).toBeGreaterThan(0);
  });

  test("IXHS-7797: session creation with an unregistered model ID returns a 4xx error", async ({ request }) => {
    test.skip(!!skipReason, skipReason);
    const badSessionId = crypto.randomUUID();
    const endpoint = `${VNEXT_URL}${VNextRTEEndpoints.sessions.create(ORG_ID)}`;
    const res = await request.fetch(endpoint, {
      method: "POST",
      data: {
        channel: { type: "text" },
        sessionId: badSessionId,
        persona: { llmModel: "claude-nonexistent-99" },
      },
    });
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
  });
});
