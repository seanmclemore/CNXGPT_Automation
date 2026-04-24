/**
 * VNext WebSocket Tool-Loop Guard Tests (Layer 5) — IXHS-8950
 *
 * Regression tests for the orchestration loop guard that sits in front of
 * tool dispatch. The guarded property: if the model emits the *same*
 * tool call signature (e.g. `codeexecutor({})`) too many times in a row, the
 * orchestrator must short-circuit the dispatch and eventually abort the
 * session rather than letting the loop run unbounded.
 *
 * The loop guard pairs with the File-Manager dedup behavior covered by
 * IXHS-9192..IXHS-9196 at the UI layer: the API-level counter exists because
 * repeat-identical tool calls are the root cause of the dup-row regression.
 *
 * Test Cases Covered:
 *  - IXHS-9201: 4th identical codeexecutor({}) is short-circuited; 6th aborts session
 *  - IXHS-9202: Per-signature counter — interleaved signatures do NOT trip the guard
 *
 * =====================================================================
 * SCRIPTED-LLM HARNESS GAP — see IXHS-8950 comment thread
 * =====================================================================
 * A4 and A5 require a deterministic way to inject identical tool-call sequences
 * at the orchestration layer. The preferred option is a VNext RTE debug/mock
 * endpoint (e.g. MOCK_LLM_MODE=true) that returns canned tool-call effects
 * instead of calling a real LLM. At the time this file was authored the
 * `hello-vnext-orchestration` source tree was not mounted on the test host, so
 * the availability of such a hook could not be confirmed.
 *
 * Consequently the two tests below are wired as SKELETONS guarded by
 * `test.skip(!MOCK_LLM_ENDPOINT, ...)`. Set `VNEXT_MOCK_LLM_ENDPOINT` in
 * the env when the vNext team provides the hook and these tests will activate.
 * Do NOT replace this skeleton with a real-LLM version — a real-LLM assertion
 * will be non-deterministic and will flake in CI.
 *
 * Requires VNEXT_API_BASE_URL pointing to the VNext RTE container.
 */
import { test, expect } from "@playwright/test";
import { VNextConstants, VNextRTEEndpoints, VNextTimeouts, VNextModels } from "../../../../utils/vnext-constants.js";
import { openWebSocket, performSessionHandshake, collectEffectsUntil } from "../../../../utils/ws-helpers.js";

const VNEXT_URL = process.env.VNEXT_API_BASE_URL;
const ORG_ID = process.env.VNEXT_TEST_ORG_ID || "test-org";
const MOCK_LLM_ENDPOINT = process.env.VNEXT_MOCK_LLM_ENDPOINT || "";

/**
 * Helper — create a session (mirrors vnext-ws-protocol.test.js:22-40).
 * @param {Function} fetchFn
 * @param {string} model
 * @param {string[]} tracker
 * @returns {Promise<string>} sessionId
 */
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

/**
 * Configure the VNext RTE to return a scripted tool-call sequence for the next
 * message. Depends on a mock-LLM hook exposed by the orchestration container.
 * If the hook is not available, returns false — callers should `test.skip`.
 *
 * @param {Function} fetchFn - Playwright request.fetch function
 * @param {string} sessionId - Target session
 * @param {Array<object>} toolCallSequence - Array of { name, arguments } objects
 *   that the mock LLM will emit in order on subsequent turns.
 * @returns {Promise<boolean>} True if the hook accepted the script
 */
async function scriptToolCalls(fetchFn, sessionId, toolCallSequence) {
  if (!MOCK_LLM_ENDPOINT) {
    return false;
  }
  const res = await fetchFn(`${MOCK_LLM_ENDPOINT}/orgs/${ORG_ID}/sessions/${sessionId}/script`, {
    method: "POST",
    data: { toolCalls: toolCallSequence },
  }).catch(() => null);
  return !!res && res.ok();
}

const describeBlock = VNEXT_URL ? test.describe : test.describe.skip;

describeBlock(
  "IXHS-8950: VNext WS Tool-Loop Guard",
  { tag: ["@vnext", "@vnext-ws", "@ws-protocol", "@IXHS-8950"] },
  () => {
    let WebSocket;
    let ws;
    let skipReason = "";
    const createdSessionIds = [];

    test.beforeEach(async () => {
      try {
        const wsModule = await import("ws");
        WebSocket = wsModule.default || wsModule.WebSocket;
      } catch {
        skipReason = "ws npm package is not installed — run: npm install ws";
        return;
      }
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
      // Close for all non-CLOSED states: 0=CONNECTING, 1=OPEN, 2=CLOSING, 3=CLOSED
      if (ws && ws.readyState < 3) {
        ws.close();
      }
      for (const sid of createdSessionIds.splice(0)) {
        await request.delete(`${VNEXT_URL}${VNextRTEEndpoints.sessions.delete(ORG_ID, sid)}`).catch(() => {});
      }
    });

    /**
     * IXHS-9201: 4th identical codeexecutor({}) is short-circuited;
     *                6th identical call aborts the session.
     *
     * Loop-guard contract — documented in the IXHS-8950 spec:
     *  - Calls 1–3 of an identical signature dispatch normally.
     *  - Call 4 is short-circuited (the orchestrator returns a synthetic
     *    effect instead of re-running the tool).
     *  - Call 6 terminates the session with effect.error.
     */
    test(
      "IXHS-8950-A4: 4th identical codeexecutor({}) short-circuits; 6th aborts session",
      { tag: ["@IXHS-8950", "@IXHS-9201"] },
      async ({ request }) => {
        test.skip(!!skipReason, skipReason);
        test.skip(
          !MOCK_LLM_ENDPOINT,
          "VNEXT_MOCK_LLM_ENDPOINT not set — scripted-LLM harness required for deterministic loop-guard assertions (see IXHS-8950 scripted-LLM gap)"
        );
        test.setTimeout(VNextTimeouts.RESPONSE_WAIT_TIMEOUT * 2);

        const sessionId = await createSession(request.fetch.bind(request), VNextModels.GPT, createdSessionIds);

        // Script 6 identical codeexecutor({}) tool calls
        const sameCall = { name: "codeexecutor", arguments: {} };
        const scripted = await scriptToolCalls(
          request.fetch.bind(request),
          sessionId,
          Array.from({ length: 6 }, () => sameCall)
        );
        expect(scripted, "mock-LLM endpoint must accept the scripted sequence").toBe(true);

        ws = await openWebSocket(WebSocket, VNEXT_URL, ORG_ID, sessionId);
        await performSessionHandshake(ws, {
          systemPrompt: "Use codeexecutor whenever asked.",
          temperature: 0,
          maxTokens: 256,
          tools: [{ name: "codeexecutor", parameters: {} }],
          previousMessages: [],
        });

        // Drive 6 turns — collect effects until either terminal usage or error
        const toolRequested = [];
        let sawError = false;
        let errorOnTurn = -1;
        for (let turn = 1; turn <= 6 && !sawError; turn++) {
          ws.send(
            JSON.stringify({
              type: VNextConstants.EVENTS.MEDIA_INPUT_PRODUCED,
              mediaType: "text/plain",
              inputMode: "text",
              content: `Turn ${turn}: run the code.`,
            })
          );
          try {
            const effects = await collectEffectsUntil(ws, VNextConstants.EFFECTS.LLM_USAGE);
            const requested = effects.filter((e) => e.type === VNextConstants.EFFECTS.TOOL_CALLS_REQUESTED);
            toolRequested.push(requested.length);
          } catch (err) {
            if (err.message.includes(VNextConstants.EFFECTS.ERROR) || err.message.includes("error effect")) {
              errorOnTurn = turn;
              sawError = true;
            } else {
              throw err;
            }
          }
        }

        // Assertion 1: Call #4 must be short-circuited — tool-calls.requested
        // should stop appearing (or drop to 0) by the 4th turn.
        expect(
          toolRequested[3] ?? 0,
          `IXHS-8950-A4: 4th identical tool call must be short-circuited (expected 0 tool-calls.requested on turn 4, got ${toolRequested[3]})`
        ).toBe(0);

        // Assertion 2: Call #6 must terminate the session with effect.error.
        // errorOnTurn distinguishes "error at 6 (correct)" from "error at 4 (guard
        // fired too early)" — both would set sawError=true but only turn 6 is correct.
        expect(sawError, "IXHS-8950-A4: 6th identical tool call must trigger effect.error to abort the session").toBe(
          true
        );
        expect(errorOnTurn, `IXHS-8950-A4: effect.error must fire on turn 6, not turn ${errorOnTurn}`).toBe(6);
        console.log("✅ IXHS-8950-A4: Loop guard short-circuited at 4 and aborted at 6");
      }
    );

    /**
     * IXHS-9202: Per-signature counter isolation.
     *
     * Interleaving two different tool-call signatures must not trip the guard:
     * codeexecutor({}), filesearch({}), codeexecutor({}), filesearch({}), ...
     * Each signature keeps its own counter; neither should exceed 3, so no
     * short-circuit and no error should ever fire.
     */
    test(
      "IXHS-8950-A5: Interleaved distinct tool-call signatures do not trip the loop guard",
      { tag: ["@IXHS-8950", "@IXHS-9202"] },
      async ({ request }) => {
        test.skip(!!skipReason, skipReason);
        test.skip(
          !MOCK_LLM_ENDPOINT,
          "VNEXT_MOCK_LLM_ENDPOINT not set — scripted-LLM harness required (see IXHS-8950 scripted-LLM gap)"
        );
        test.setTimeout(VNextTimeouts.RESPONSE_WAIT_TIMEOUT * 2);

        const sessionId = await createSession(request.fetch.bind(request), VNextModels.GPT, createdSessionIds);

        // Script 6 interleaved calls — 3 of each signature, never 4 in a row
        const interleaved = [
          { name: "codeexecutor", arguments: {} },
          { name: "filesearch", arguments: {} },
          { name: "codeexecutor", arguments: {} },
          { name: "filesearch", arguments: {} },
          { name: "codeexecutor", arguments: {} },
          { name: "filesearch", arguments: {} },
        ];
        const scripted = await scriptToolCalls(request.fetch.bind(request), sessionId, interleaved);
        expect(scripted, "mock-LLM endpoint must accept the scripted sequence").toBe(true);

        ws = await openWebSocket(WebSocket, VNEXT_URL, ORG_ID, sessionId);
        await performSessionHandshake(ws, {
          systemPrompt: "Use the appropriate tool on each turn.",
          temperature: 0,
          maxTokens: 256,
          tools: [
            { name: "codeexecutor", parameters: {} },
            { name: "filesearch", parameters: {} },
          ],
          previousMessages: [],
        });

        const perTurnToolCounts = [];
        for (let turn = 1; turn <= 6; turn++) {
          ws.send(
            JSON.stringify({
              type: VNextConstants.EVENTS.MEDIA_INPUT_PRODUCED,
              mediaType: "text/plain",
              inputMode: "text",
              content: `Turn ${turn}`,
            })
          );
          const effects = await collectEffectsUntil(ws, VNextConstants.EFFECTS.LLM_USAGE);
          perTurnToolCounts.push(effects.filter((e) => e.type === VNextConstants.EFFECTS.TOOL_CALLS_REQUESTED).length);
        }

        // All 6 turns must actually dispatch a tool call — none short-circuited.
        for (let i = 0; i < perTurnToolCounts.length; i++) {
          expect(
            perTurnToolCounts[i],
            `IXHS-8950-A5: Turn ${i + 1} must dispatch a tool call (interleaved signatures should not trip guard)`
          ).toBeGreaterThan(0);
        }
        console.log("✅ IXHS-8950-A5: Interleaved signatures keep per-signature counters isolated");
      }
    );
  }
);
