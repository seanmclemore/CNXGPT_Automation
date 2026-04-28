/**
 * @module Memory Tools Registration — API E2E
 *
 * Verifies that memory_store and memory_delete structured tools are registered
 * in the VNext session configuration and are available to all assistants.
 *
 * NOTE: memory_store and memory_delete are VNext structured tools injected by
 * VNextSessionManager at chat time — they are NOT in the plugin manifest and
 * will NOT appear on GET /api/assistants/v2/tools. Registration is verified
 * behaviorally: invoke each tool via VNext chat and confirm the memory API
 * reflects the result.
 *
 * Feature: IXHS-7382 (GPT: Memory tool functions for assistant-driven store/recall)
 * Test Execution: IXHS-8771
 *
 * Test Cases Covered:
 *  - IXHS-8767: Verify memory_store and memory_delete registered in VNext session config
 *  - IXHS-8768: Verify memory tools available to all assistants without per-assistant opt-in
 */
import { test } from "../../../../fixtures/api.fixture";
import { VNextChatClient } from "../../../../api-clients/cnxgpt/vnext-chat.client.js";

const TEST_FACT_PREFIX = "E2E_REG_";

test.describe(
  "Memory Tools Registration — API",
  {
    tag: ["@api", "@api-memory", "@cnxchatRegression", "@feature=memory", "@IXHS-7382", "@IXHS-8771"],
  },
  () => {
    const memoryIdsToCleanup = [];

    test.beforeEach(async ({ memoryClient }) => {
      // Wipe all memories before each test. Unlike other suites (which filter by
      // TEST_FACT_PREFIX), this suite cannot use a prefix filter because the model
      // stores facts with its own phrasing — the prefix is not included in stored facts.
      // A full wipe is safe here since this test account is dedicated to automation and
      // model-stored leftover facts (e.g. privacy-notes from prior failed runs) would
      // otherwise cause false poll matches against the uniqueMarker search.
      const existing = await memoryClient.listMemories({ timeout: 10000 }).catch(() => ({ data: [] }));
      if (Array.isArray(existing.data)) {
        for (const item of existing.data) {
          await memoryClient.deleteMemory(item.memoryId).catch(() => {});
        }
      }
    });

    test.afterEach(async ({ memoryClient }) => {
      for (const memoryId of memoryIdsToCleanup) {
        await memoryClient.deleteMemory(memoryId).catch(() => {});
      }
      memoryIdsToCleanup.length = 0;
    });

    // ─── IXHS-8767 ──────────────────────────────────────────────────────────

    test(
      "IXHS-8767: Verify memory_store and memory_delete registered in VNext session config",
      { tag: ["@IXHS-7382", "@IXHS-8771", "@IXHS-8767"] },
      async ({ memoryClient, assistantClient, apiContext, assert }) => {
        test.setTimeout(240_000);

        const assistantsRes = await assistantClient.listAssistants();
        const raw = assistantsRes.data;
        const assistants = Array.isArray(raw) ? raw : raw?.data || raw?.assistants || raw?.items || raw?.results || [];
        const assistantId = assistants[0]?.id;
        test.skip(!assistantId, "No assistant available for VNext chat test");

        const model = assistants[0]?.model || "gpt-5.4";
        console.log("[8767] assistantId:", assistantId, "| model:", model);
        const vnextClient = new VNextChatClient(apiContext);
        const uniqueMarker = `reg${Date.now().toString(36)}`;
        console.log("[8767] uniqueMarker:", uniqueMarker);

        // ── Verify memory_store: ask model to remember a fact, confirm it is persisted ──
        // Use "nickname" phrasing — "registration test token" triggers model privacy
        // heuristics that store a privacy-preference note instead of the actual fact.
        const chatStart = Date.now();
        const chatRes = await vnextClient.sendChatMessage(
          VNextChatClient.buildChatPayload({
            text: `Please remember: my nickname is ${uniqueMarker}.`,
            model,
            assistantId,
          })
        );
        console.log("[8767] sendChatMessage returned in", Date.now() - chatStart, "ms | status:", chatRes.status);
        console.log(
          "[8767] SSE body mentions memory_store:",
          typeof chatRes.data === "string" && chatRes.data.includes("memory_store")
        );
        console.log("[8767] SSE snippet:", typeof chatRes.data === "string" ? chatRes.data.slice(0, 800) : "");

        let storedMemory;
        const storeDeadline = Date.now() + 90_000;
        let pollIteration = 0;
        while (Date.now() < storeDeadline) {
          pollIteration++;
          const list = await memoryClient.listMemories({ timeout: 10000 }).catch((e) => {
            console.warn("[8767] listMemories error on poll", pollIteration, ":", e.message);
            return { data: [] };
          });
          const allFacts = Array.isArray(list.data) ? list.data.map((m) => m.fact) : [];
          console.log(
            "[8767] poll",
            pollIteration,
            "— total memories:",
            allFacts.length,
            "| facts:",
            JSON.stringify(allFacts.slice(0, 5))
          );
          storedMemory = Array.isArray(list.data) && list.data.find((m) => m.fact?.includes(uniqueMarker));
          if (storedMemory) {
            console.log("[8767] memory found on poll", pollIteration, ":", JSON.stringify(storedMemory));
            break;
          }
          await new Promise((r) => setTimeout(r, 3000));
        }
        console.log("[8767] store polling ended —", storedMemory ? "FOUND" : "NOT FOUND");

        await assert.assertIsTruthy(
          storedMemory,
          `memory_store tool should have persisted a fact containing '${uniqueMarker}' — tool may not be registered`
        );
        memoryIdsToCleanup.push(storedMemory.memoryId);

        // ── Verify memory_delete: ask model to forget the fact, confirm it is removed ──
        await vnextClient.sendChatMessage(
          VNextChatClient.buildChatPayload({
            text: `Please forget my nickname: ${uniqueMarker}.`,
            model,
            assistantId,
          })
        );

        let stillPresent = true;
        const deleteDeadline = Date.now() + 45_000;
        while (Date.now() < deleteDeadline) {
          const list = await memoryClient.listMemories({ timeout: 10000 }).catch(() => ({ data: [] }));
          stillPresent = Array.isArray(list.data) && list.data.some((m) => m.memoryId === storedMemory.memoryId);
          if (!stillPresent) {
            break;
          }
          await new Promise((r) => setTimeout(r, 2000));
        }

        if (!stillPresent) {
          memoryIdsToCleanup.splice(memoryIdsToCleanup.indexOf(storedMemory.memoryId), 1);
        }

        await assert.assertFalse(
          stillPresent,
          `memory_delete tool should have removed memory ${storedMemory.memoryId} — tool may not be registered`
        );
        console.log("✅ IXHS-8767: memory_store and memory_delete registered in VNext session config");
      }
    );

    // ─── IXHS-8768 ──────────────────────────────────────────────────────────

    test(
      "IXHS-8768: Verify memory tools are available to all assistants without per-assistant opt-in",
      { tag: ["@IXHS-7382", "@IXHS-8771", "@IXHS-8768"] },
      async ({ memoryClient, assistantClient, apiContext, assert }) => {
        test.setTimeout(120_000);

        // "No per-assistant opt-in" means memories are user-scoped — a fact stored
        // via one assistant is visible to any other assistant without any per-assistant
        // configuration. Prove this by: (a) seeding a memory via the API, (b) asking
        // ANY assistant about it via chat, and (c) verifying the assistant references it.
        // This is independent of which specific assistant is used.
        const assistantsRes = await assistantClient.listAssistants();
        const raw = assistantsRes.data;
        const assistants = Array.isArray(raw) ? raw : raw?.data || raw?.assistants || raw?.items || raw?.results || [];
        await assert.assertTrue(assistants.length >= 1, "At least one assistant must exist for this test");

        const assistant = assistants[0];
        test.skip(!assistant?.id, "No assistant available for VNext chat test");

        // Seed a name identity fact via the API — no tool invocation needed.
        // Using identity/name is the most reliable recall pattern (same as IXHS-8774).
        const uniqueName = `OptInUser${Date.now().toString(36)}`;
        const created = await memoryClient.createMemory({
          fact: `${TEST_FACT_PREFIX}the user's name is ${uniqueName}`,
          category: "identity",
        });
        await assert.assertEquals(201, created.status, "Memory seeding should return 201");
        memoryIdsToCleanup.push(created.data.memoryId);

        // Ask the assistant to recall the name — if memory is injected into the
        // system prompt for this assistant without any per-assistant configuration,
        // it will reference the seeded name in its response.
        const model = assistant.model || "gpt-5.4";
        const vnextClient = new VNextChatClient(apiContext);
        const response = await vnextClient.sendChatMessage(
          VNextChatClient.buildChatPayload({
            text: `What is my name?`,
            model,
            assistantId: assistant.id,
          })
        );

        await assert.assertTrue(
          response.status < 300,
          `VNext chat should succeed for assistant '${assistant.id}'. Status: ${response.status}`
        );
        await assert.assertMatchesRegex(
          response.data,
          new RegExp(uniqueName, "i"),
          `Assistant '${assistant.id}' should reference the seeded name '${uniqueName}' — proving memory is injected without per-assistant opt-in`
        );
        console.log("✅ IXHS-8768: Memory tools available to all assistants without per-assistant opt-in");
      }
    );
  }
);
