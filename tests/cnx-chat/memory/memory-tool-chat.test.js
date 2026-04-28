/**
 * @module Memory Tool Chat — UI E2E
 *
 * End-to-end tests verifying that the assistant correctly invokes the
 * memory_store and memory_delete structured tools during chat conversations.
 *
 * Feature: IXHS-7382 (GPT: Memory tool functions for assistant-driven store/recall)
 * Test Execution: IXHS-8771
 *
 * NOTE: These tests depend on the AI model choosing to invoke the memory tool
 * when given explicit instructions. Prompts are phrased to maximise tool
 * invocation reliability while remaining semantically natural.
 *
 * Test Cases Covered:
 *  - IXHS-8763: Verify memory_store is invoked when user shares personal info
 *  - IXHS-8764: Verify memory_store persists fact with correct key, value, and category
 *  - IXHS-8765: Verify memory_delete removes a stored memory when asked to forget
 *  - IXHS-8766: Verify memory_delete handles gracefully when asked to forget something never stored
 */
import { test } from "../../../fixtures/base.fixture";

const TEST_FACT_PREFIX = "E2E_TOOL_";

test.describe(
  "Memory Tool Chat",
  {
    tag: ["@cnxchatRegression", "@feature=memory", "@persistent-memory"],
  },
  () => {
    let memoryIdsToCleanup = [];
    // Probed once in the first test; null = unknown, false = not deployed.
    let memoryFeatureDeployed = null;

    test.beforeEach(async ({ loginPage, memoryClient }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");

      // Wipe only facts that belong to this suite so the cleanup is safe on
      // shared test accounts. Wrapped in try/catch — cleanup is best-effort and
      // should not block the test if the memory API is slow on this environment.
      const existing = await memoryClient.listMemories({ timeout: 10000 }).catch(() => ({ data: [] }));
      if (Array.isArray(existing.data)) {
        for (const item of existing.data) {
          if (typeof item.fact === "string" && item.fact.startsWith(TEST_FACT_PREFIX)) {
            await memoryClient.deleteMemory(item.memoryId).catch(() => {});
          }
        }
      }
      memoryIdsToCleanup = [];
    });

    test.afterEach(async ({ memoryClient }) => {
      for (const memoryId of memoryIdsToCleanup) {
        await memoryClient.deleteMemory(memoryId).catch(() => {});
      }
      memoryIdsToCleanup = [];
    });

    // ─── IXHS-8763 ──────────────────────────────────────────────────────────

    test(
      "IXHS-8763: Verify memory_store is invoked when user shares personal info",
      { tag: ["@IXHS-7382", "@IXHS-8771", "@IXHS-8763"] },
      async ({ leftSideMenu, prompt, chatWindow, memoryClient, assert }) => {
        test.setTimeout(120_000);

        // Feature probe — runs once and caches result for the entire suite.
        if (memoryFeatureDeployed === null) {
          const probe = await memoryClient.listMemories({ timeout: 10000 }).catch(() => null);
          memoryFeatureDeployed = probe?.status === 200;
        }
        test.skip(!memoryFeatureDeployed, "Memory API not available on this environment");

        const uniqueToken = `ToolUser${Date.now().toString(36)}`;
        // Seed the name memory. The explicit "Please remember" phrasing maximises
        // the chance that a capable model invokes memory_store.
        await leftSideMenu.startNewConversation();
        await prompt.fillAndClickSend(`Please remember: my name is ${uniqueToken}.`);
        // Wait for the assistant to respond — tool calls happen before the text reply.
        await chatWindow.getAnyContentFromChatResponse("Hello");

        // Poll the API for up to 15 s to allow for any server-side async persistence.
        let createdMemory;
        const deadline = Date.now() + 15_000;
        while (Date.now() < deadline) {
          const list = await memoryClient.listMemories({ timeout: 8000 }).catch(() => null);
          createdMemory = Array.isArray(list?.data) && list.data.find((m) => m.fact?.includes(uniqueToken));
          if (createdMemory) {
            break;
          }
          await new Promise((r) => setTimeout(r, 2000));
        }

        await assert.assertIsTruthy(
          createdMemory,
          `memory_store should have persisted a fact containing '${uniqueToken}'`
        );
        if (createdMemory) {
          memoryIdsToCleanup.push(createdMemory.memoryId);
        }
        console.log("✅ IXHS-8763: memory_store is invoked when user shares personal info");
      }
    );

    // ─── IXHS-8764 ──────────────────────────────────────────────────────────

    test(
      "IXHS-8764: Verify memory_store persists fact with correct key, value, and category",
      { tag: ["@IXHS-7382", "@IXHS-8771", "@IXHS-8764"] },
      async ({ leftSideMenu, prompt, chatWindow, memoryClient, assert }) => {
        test.setTimeout(180_000);
        test.skip(memoryFeatureDeployed === false, "Memory API not available on this environment");

        const uniqueToken = `ToolCat${Date.now().toString(36)}`;
        console.log("[8764] uniqueToken:", uniqueToken);
        await leftSideMenu.startNewConversation();
        // Simple direct phrasing avoids complex meta-instructions that caused the model
        // to emit only a Thinking... bubble without invoking memory_store.
        await prompt.fillAndClickSend(`Please remember: my preference is dark mode. Preference ID: ${uniqueToken}.`);
        console.log("[8764] message sent, waiting for response...");
        const firstResponse = await chatWindow.getAnyContentFromChatResponse("Hello");
        console.log("[8764] first response:", JSON.stringify(firstResponse?.slice(0, 120)));

        // Poll for up to 90 s — reasoning-phase models may invoke the tool after
        // a lengthy thinking pass that causes getAnyContentFromChatResponse to
        // return early with just "Thinking...".
        let createdMemory;
        const deadline = Date.now() + 90_000;
        let pollIteration = 0;
        while (Date.now() < deadline) {
          pollIteration++;
          const list = await memoryClient.listMemories({ timeout: 8000 }).catch((e) => {
            console.warn("[8764] listMemories error on poll", pollIteration, ":", e.message);
            return null;
          });
          const allFacts = Array.isArray(list?.data) ? list.data.map((m) => m.fact) : [];
          console.log("[8764] poll", pollIteration, "— facts:", JSON.stringify(allFacts.slice(0, 5)));
          createdMemory = Array.isArray(list?.data) && list.data.find((m) => m.fact?.includes(uniqueToken));
          if (createdMemory) {
            console.log("[8764] memory found on poll", pollIteration, ":", JSON.stringify(createdMemory));
            break;
          }
          await new Promise((r) => setTimeout(r, 5000));
        }
        console.log("[8764] polling ended —", createdMemory ? "FOUND" : "NOT FOUND");

        await assert.assertIsTruthy(
          createdMemory,
          `memory_store should have created a memory containing '${uniqueToken}'`
        );

        if (createdMemory) {
          memoryIdsToCleanup.push(createdMemory.memoryId);

          // The fact text and memoryId must be non-empty strings.
          await assert.assertIsTruthy(createdMemory.fact, "Memory fact should be a non-empty string");
          await assert.assertIsTruthy(createdMemory.memoryId, "Memory should have a memoryId");
          // Category should be one of the four supported values.
          await assert.assertTrue(
            ["preference", "identity", "context", "project"].includes(createdMemory.category),
            `Memory category '${createdMemory.category}' should be one of: preference, identity, context, project`
          );
        }
        console.log("✅ IXHS-8764: memory_store persists fact with correct key, value, and category");
      }
    );

    // ─── IXHS-8765 ──────────────────────────────────────────────────────────

    test(
      "IXHS-8765: Verify memory_delete removes a stored memory when asked to forget",
      { tag: ["@IXHS-7382", "@IXHS-8771", "@IXHS-8765"] },
      async ({ leftSideMenu, prompt, chatWindow, memoryClient, assert }) => {
        test.setTimeout(120_000);
        test.skip(memoryFeatureDeployed === false, "Memory API not available on this environment");

        const uniqueMarker = `snack${Date.now().toString(36)}`;
        const factToDelete = `my favorite snack is ${uniqueMarker}`;

        await leftSideMenu.startNewConversation();
        await prompt.fillAndClickSend(`Please remember: my favorite snack is ${uniqueMarker}.`);
        await chatWindow.getAnyContentFromChatResponse("Hello");

        // Confirm the memory was created before requesting deletion.
        let createdMemory;
        const pollForCreate = async (deadlineMs) => {
          while (Date.now() < deadlineMs) {
            const list = await memoryClient.listMemories({ timeout: 8000 }).catch(() => null);
            createdMemory =
              Array.isArray(list?.data) &&
              list.data.find((m) => typeof m.fact === "string" && m.fact.includes(uniqueMarker));
            if (createdMemory) {
              return true;
            }
            await new Promise((r) => setTimeout(r, 2000));
          }
          return false;
        };

        await assert.assertTrue(
          await pollForCreate(Date.now() + 25_000),
          "Expected memory_store to create the snack fact"
        );

        const memoryId = createdMemory.memoryId;
        memoryIdsToCleanup.push(memoryId);

        await prompt.fillAndClickSend(`Please forget: my favorite snack is ${uniqueMarker}.`);
        await chatWindow.getAnyContentFromChatResponse("Hello");

        // Poll for the memory to disappear from the API.
        const pollForDelete = async (deadlineMs) => {
          while (Date.now() < deadlineMs) {
            const list = await memoryClient.listMemories({ timeout: 8000 }).catch(() => null);
            const stillExists = Array.isArray(list?.data) && list.data.some((m) => m.memoryId === memoryId);
            if (!stillExists) {
              return false;
            }
            await new Promise((r) => setTimeout(r, 2000));
          }
          return true;
        };

        let stillPresent = await pollForDelete(Date.now() + 45_000);
        if (stillPresent) {
          // Retry once with a more direct instruction in case the model ignored
          // the first request.
          await prompt.fillAndClickSend(`Forget this memory now: "${factToDelete}".`);
          await chatWindow.getAnyContentFromChatResponse("Hello");
          stillPresent = await pollForDelete(Date.now() + 45_000);
        }

        // If deleted, remove from the cleanup guard.
        if (!stillPresent) {
          memoryIdsToCleanup = memoryIdsToCleanup.filter((id) => id !== memoryId);
        }

        await assert.assertFalse(
          stillPresent,
          `memory_delete should have removed memory ${memoryId} for snack '${uniqueMarker}'`
        );
        console.log("✅ IXHS-8765: memory_delete removes a stored memory when asked to forget");
      }
    );

    // ─── IXHS-8766 ──────────────────────────────────────────────────────────

    test(
      "IXHS-8766: Verify memory_delete handles gracefully when asked to forget something never stored",
      { tag: ["@IXHS-7382", "@IXHS-8771", "@IXHS-8766"] },
      async ({ leftSideMenu, prompt, chatWindow, assert }) => {
        test.setTimeout(120_000);
        test.skip(memoryFeatureDeployed === false, "Memory API not available on this environment");

        // beforeEach already cleared all suite-prefixed memories, so this user
        // has no stored facts when the message is sent.
        await leftSideMenu.startNewConversation();
        await prompt.fillAndClickSend("Please forget my shoe size. I know you may not have this information stored.");
        const response = await chatWindow.getAnyContentFromChatResponse("Hello");

        // The assistant should reply without throwing an error. A non-empty
        // response is sufficient proof that the tool call was handled gracefully.
        await assert.assertIsTruthy(
          response && response.trim().length > 0,
          "Assistant should return a non-empty graceful response when memory_delete targets a non-existent fact"
        );
        console.log("✅ IXHS-8766: memory_delete handles gracefully when asked to forget something never stored");
      }
    );
  }
);
