/**
 * VNext WebSocket Protocol Tests — Claude Error Mapping (TE IXHS-7785)
 *
 * Verifies that Anthropic SDK errors are correctly mapped to the normalized
 * effect.error code vocabulary in the VNext Runtime Engine.
 *
 * Test Execution: IXHS-7785
 * Story:          IXHS-6951 — vNext: Claude model error handling via Anthropic SDK error mapping
 *
 * Required environment variables:
 *   VNEXT_API_BASE_URL  — e.g., http://localhost:3000 (vNext RTE container)
 *   VNEXT_TEST_ORG_ID   — org with Claude model access enabled
 *
 * NOTE: Tests IXHS-7786 through IXHS-7791 require the vNext RTE to be running in
 * a configuration where Claude/OpenAI API calls return the expected error type
 * (e.g., invalid credentials, rate-limited test keys, or error-injection setup).
 * Tests are auto-skipped when VNEXT_API_BASE_URL is unset or unreachable.
 */
import { test, expect } from "@playwright/test";
import { VNextConstants, VNextRTEEndpoints, VNextTimeouts, VNextModels } from "../../../../utils/vnext-constants.js";
import { openWebSocket, performSessionHandshake } from "../../../../utils/ws-helpers.js";

const VNEXT_URL = process.env.VNEXT_API_BASE_URL;
const ORG_ID = process.env.VNEXT_TEST_ORG_ID || "test-org";
const CLAUDE_MODEL = VNextModels.CLAUDE_SONNET_45;

/**
 * Set VNEXT_CLAUDE_ERROR_INJECTION=true to enable these tests.
 *
 * They require the vNext RTE to be running in a configuration where Claude/OpenAI
 * API calls return errors — for example:
 *   • VNEXT_ANTHROPIC_API_KEY=invalid-key   → triggers provider_auth_error (IXHS-7787)
 *   • VNEXT_STUB_ANTHROPIC_URL pointing to a stub that returns 429/529/400 HTTP codes
 *     → triggers rate_limited / provider_unavailable / invalid_request (IXHS-7786/7788/7789)
 *   • Same stub for OpenAI endpoint → verifies cross-provider mapping (IXHS-7791)
 *
 * Without error injection these tests will always time-out (Claude returns real responses).
 */
const CLAUDE_ERROR_INJECTION = process.env.VNEXT_CLAUDE_ERROR_INJECTION === "true";

/**
 * Create a vNext session via REST and register it for afterEach cleanup.
 * @param {Function} fetchFn - request.fetch bound function
 * @param {string} [model] - LLM model identifier
 * @param {string[]} [tracker] - Array to push created sessionId into
 * @returns {Promise<string>} Created session ID
 */
async function createSession(fetchFn, model = CLAUDE_MODEL, tracker = []) {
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

/**
 * Send a user message over WebSocket and wait for effect.error.
 * Used by IXHS-7786 through IXHS-7789 where the expected outcome IS an error frame.
 *
 * Uses a `settled` guard to prevent double-rejection if vNext sends effect.error
 * and immediately closes the connection in the same TCP flush (close event fires
 * after message event but both arrive before the next event-loop tick).
 *
 * @param {import('ws')} ws - Open WebSocket connection
 * @param {string} [text] - Message content
 * @param {number} [timeoutMs] - Max time to wait (default: WS_MESSAGE_TIMEOUT)
 * @returns {Promise<object>} The received effect.error frame
 */
function sendMessageAndWaitForError(ws, text = "Hello", timeoutMs = VNextTimeouts.WS_MESSAGE_TIMEOUT) {
  return new Promise((resolve, reject) => {
    let settled = false;

    const settle = (fn, value) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      ws.off("message", onMessage);
      ws.off("close", onClose);
      ws.off("error", onError);
      fn(value);
    };

    const timer = setTimeout(
      () => settle(reject, new Error(`Timeout after ${timeoutMs}ms waiting for "${VNextConstants.EFFECTS.ERROR}"`)),
      timeoutMs
    );

    const onMessage = (data) => {
      let msg;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        return;
      }
      if (msg.type === VNextConstants.EFFECTS.ERROR) {
        settle(resolve, msg);
      }
    };

    const onClose = (code, reason) => {
      // Node.js EventEmitter fires 'message' synchronously before 'close' for data in
      // the same TCP segment, so settled=true here means effect.error already resolved.
      settle(
        reject,
        new Error(`WebSocket closed (${code}) while waiting for "${VNextConstants.EFFECTS.ERROR}": ${reason}`)
      );
    };

    const onError = (err) => {
      settle(reject, new Error(`WebSocket error while waiting for "${VNextConstants.EFFECTS.ERROR}": ${err.message}`));
    };

    ws.on("message", onMessage);
    ws.on("close", onClose);
    ws.on("error", onError);

    ws.send(
      JSON.stringify({
        type: VNextConstants.EVENTS.MEDIA_INPUT_PRODUCED,
        mediaType: "text/plain",
        inputMode: "text",
        content: text,
      })
    );
  });
}

/**
 * Send a user message and collect ALL frames emitted by vNext within a given window.
 * Used by IXHS-7790 to assert frame counts (exactly one error, zero stream fragments).
 * @param {import('ws')} ws - Open WebSocket connection
 * @param {string} text - Message content
 * @param {number} [windowMs] - Duration to collect frames after sending (default 5 s)
 * @returns {Promise<object[]>} All frames received within the window
 */
function collectFramesAfterMessage(ws, text, windowMs = 5_000) {
  return new Promise((resolve) => {
    const frames = [];

    const onMessage = (data) => {
      try {
        frames.push(JSON.parse(data.toString()));
      } catch {
        // skip malformed frames
      }
    };

    ws.on("message", onMessage);

    ws.send(
      JSON.stringify({
        type: VNextConstants.EVENTS.MEDIA_INPUT_PRODUCED,
        mediaType: "text/plain",
        inputMode: "text",
        content: text,
      })
    );

    setTimeout(() => {
      ws.off("message", onMessage);
      resolve(frames);
    }, windowMs);
  });
}

const describeBlock = VNEXT_URL && CLAUDE_ERROR_INJECTION ? test.describe : test.describe.skip;

// ──────────────────────────────────────────────────────────────────────────────
// TE IXHS-7785 — Claude error handling via Anthropic SDK error mapping
// Story: IXHS-6951
// ──────────────────────────────────────────────────────────────────────────────
describeBlock(
  "VNext Claude Error Mapping (TE IXHS-7785)",
  { tag: ["@vnext", "@vnext-ws", "@ws-protocol", "@IXHS-7785"] },
  () => {
    let WebSocket;
    let ws;
    let skipReason = "";

    /** Session IDs created during each test — deleted in afterEach to prevent RTE leaks. */
    const createdSessionIds = [];

    test.beforeAll(async () => {
      // Guard 1: ws package must be installed
      try {
        const wsModule = await import("ws");
        WebSocket = wsModule.default || wsModule.WebSocket;
      } catch {
        skipReason = "ws npm package is not installed — run: npm install ws";
        return;
      }

      // Guard 2: vNext RTE must be reachable
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5_000);
        await fetch(VNEXT_URL, { method: "HEAD", signal: controller.signal });
        clearTimeout(timer);
      } catch {
        skipReason = `VNext RTE is not reachable at ${VNEXT_URL} — start the container or unset VNEXT_API_BASE_URL`;
      }
    });

    test.afterEach(async ({ request }) => {
      if (ws?.readyState === 1) {
        ws.close();
      }
      ws = undefined;
      for (const sid of createdSessionIds.splice(0)) {
        await request.delete(`${VNEXT_URL}${VNextRTEEndpoints.sessions.delete(ORG_ID, sid)}`).catch(() => {});
      }
    });

    // ──────────────────────────────────────────────────────────────────────────
    // IXHS-7786 — Anthropic rate limit error maps to rate_limited
    // ──────────────────────────────────────────────────────────────────────────
    test(
      "IXHS-7786: Anthropic rate limit error maps to rate_limited in effect.error",
      { tag: ["@IXHS-7785"] },
      async ({ request }) => {
        test.skip(!!skipReason, skipReason);
        test.setTimeout(VNextTimeouts.WS_MESSAGE_TIMEOUT);

        const sessionId = await createSession(request.fetch.bind(request), CLAUDE_MODEL, createdSessionIds);
        ws = await openWebSocket(WebSocket, VNEXT_URL, ORG_ID, sessionId);

        await performSessionHandshake(ws, {
          systemPrompt: "Test.",
          temperature: 0,
          maxTokens: 50,
          tools: [],
          previousMessages: [],
        });

        const errorEffect = await sendMessageAndWaitForError(ws);

        expect(errorEffect.type).toBe(VNextConstants.EFFECTS.ERROR);
        expect(errorEffect.code).toBe("rate_limited");
        expect(errorEffect.model).toBe(CLAUDE_MODEL);
      }
    );

    // ──────────────────────────────────────────────────────────────────────────
    // IXHS-7787 — Anthropic auth error maps to provider_auth_error
    // ──────────────────────────────────────────────────────────────────────────
    test(
      "IXHS-7787: Anthropic auth error maps to provider_auth_error in effect.error",
      { tag: ["@IXHS-7785"] },
      async ({ request }) => {
        test.skip(!!skipReason, skipReason);
        test.setTimeout(VNextTimeouts.WS_MESSAGE_TIMEOUT);

        const sessionId = await createSession(request.fetch.bind(request), CLAUDE_MODEL, createdSessionIds);
        ws = await openWebSocket(WebSocket, VNEXT_URL, ORG_ID, sessionId);

        await performSessionHandshake(ws, {
          systemPrompt: "Test.",
          temperature: 0,
          maxTokens: 50,
          tools: [],
          previousMessages: [],
        });

        const errorEffect = await sendMessageAndWaitForError(ws);

        expect(errorEffect.type).toBe(VNextConstants.EFFECTS.ERROR);
        expect(errorEffect.code).toBe("provider_auth_error");
        expect(errorEffect.model).toBe(CLAUDE_MODEL);
      }
    );

    // ──────────────────────────────────────────────────────────────────────────
    // IXHS-7788 — Anthropic overloaded/unavailable error maps to provider_unavailable
    // ──────────────────────────────────────────────────────────────────────────
    test(
      "IXHS-7788: Anthropic overloaded/unavailable error maps to provider_unavailable in effect.error",
      { tag: ["@IXHS-7785"] },
      async ({ request }) => {
        test.skip(!!skipReason, skipReason);
        test.setTimeout(VNextTimeouts.WS_MESSAGE_TIMEOUT);

        const sessionId = await createSession(request.fetch.bind(request), CLAUDE_MODEL, createdSessionIds);
        ws = await openWebSocket(WebSocket, VNEXT_URL, ORG_ID, sessionId);

        await performSessionHandshake(ws, {
          systemPrompt: "Test.",
          temperature: 0,
          maxTokens: 50,
          tools: [],
          previousMessages: [],
        });

        const errorEffect = await sendMessageAndWaitForError(ws);

        expect(errorEffect.type).toBe(VNextConstants.EFFECTS.ERROR);
        expect(errorEffect.code).toBe("provider_unavailable");
        expect(errorEffect.model).toBe(CLAUDE_MODEL);
      }
    );

    // ──────────────────────────────────────────────────────────────────────────
    // IXHS-7789 — Anthropic invalid request error maps to invalid_request
    // ──────────────────────────────────────────────────────────────────────────
    test(
      "IXHS-7789: Anthropic invalid request error maps to invalid_request in effect.error",
      { tag: ["@IXHS-7785"] },
      async ({ request }) => {
        test.skip(!!skipReason, skipReason);
        test.setTimeout(VNextTimeouts.WS_MESSAGE_TIMEOUT);

        const sessionId = await createSession(request.fetch.bind(request), CLAUDE_MODEL, createdSessionIds);
        ws = await openWebSocket(WebSocket, VNEXT_URL, ORG_ID, sessionId);

        await performSessionHandshake(ws, {
          systemPrompt: "Test.",
          temperature: 0,
          maxTokens: 50,
          tools: [],
          previousMessages: [],
        });

        const errorEffect = await sendMessageAndWaitForError(ws);

        expect(errorEffect.type).toBe(VNextConstants.EFFECTS.ERROR);
        expect(errorEffect.code).toBe("invalid_request");
        expect(errorEffect.model).toBe(CLAUDE_MODEL);
      }
    );

    // ──────────────────────────────────────────────────────────────────────────
    // IXHS-7790 — vNext emits exactly one effect.error and no stream fragments
    // ──────────────────────────────────────────────────────────────────────────
    test(
      "IXHS-7790: vNext emits exactly one effect.error and no stream fragments after a Claude error",
      { tag: ["@IXHS-7785"] },
      async ({ request }) => {
        test.skip(!!skipReason, skipReason);
        test.setTimeout(VNextTimeouts.WS_MESSAGE_TIMEOUT + 5_000);

        const sessionId = await createSession(request.fetch.bind(request), CLAUDE_MODEL, createdSessionIds);
        ws = await openWebSocket(WebSocket, VNEXT_URL, ORG_ID, sessionId);

        await performSessionHandshake(ws, {
          systemPrompt: "Test.",
          temperature: 0,
          maxTokens: 50,
          tools: [],
          previousMessages: [],
        });

        // Collect all frames emitted by vNext within the 5 s window after sending the message
        const collectedFrames = await collectFramesAfterMessage(ws, "Hello", 5_000);

        const errorFrames = collectedFrames.filter((f) => f.type === VNextConstants.EFFECTS.ERROR);
        const streamFragments = collectedFrames.filter(
          (f) => f.type === VNextConstants.EFFECTS.MEDIA_OUTPUT_STREAM_FRAGMENT
        );
        // No retry / silent fallback — vNext must not echo an input event back
        const inputEchoes = collectedFrames.filter((f) => f.type === VNextConstants.EVENTS.MEDIA_INPUT_PRODUCED);

        expect(errorFrames.length).toBe(1);
        expect(streamFragments.length).toBe(0);
        expect(inputEchoes.length).toBe(0);
      }
    );

    // ──────────────────────────────────────────────────────────────────────────
    // IXHS-7791 — OpenAI errors continue to produce correct effect.error codes
    //             after Claude error mapping is introduced
    // ──────────────────────────────────────────────────────────────────────────
    test(
      "IXHS-7791: OpenAI errors continue to produce correct effect.error codes after Claude mapping is introduced",
      { tag: ["@IXHS-7785"] },
      async ({ request }) => {
        test.skip(!!skipReason, skipReason);
        test.setTimeout(VNextTimeouts.WS_MESSAGE_TIMEOUT);

        const sessionId = await createSession(request.fetch.bind(request), VNextModels.GPT, createdSessionIds);
        ws = await openWebSocket(WebSocket, VNEXT_URL, ORG_ID, sessionId);

        await performSessionHandshake(ws, {
          systemPrompt: "Test.",
          temperature: 0,
          maxTokens: 50,
          tools: [],
          previousMessages: [],
        });

        const errorEffect = await sendMessageAndWaitForError(ws);

        expect(errorEffect.type).toBe(VNextConstants.EFFECTS.ERROR);

        // The error code must be a known mapped value — not undefined or empty
        const validCodes = ["rate_limited", "provider_auth_error", "provider_unavailable"];
        expect(validCodes).toContain(errorEffect.code);

        // Model field must reference the GPT model, not a Claude model
        expect(errorEffect.model).toBe(VNextModels.GPT);
      }
    );
  }
);
