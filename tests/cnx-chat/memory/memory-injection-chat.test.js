/**
 * @module Memory Injection Chat — UI E2E
 *
 * End-to-end tests verifying that user memory facts are (and are not) injected
 * into the assistant's context during chat conversations.
 *
 * Feature: IXHS-7421 (GPT: Inject user memory into vNext agent context)
 * Test Execution: IXHS-8778
 *
 * Test Cases Covered:
 *  - IXHS-8773: Verify no memory injection when user has no stored memories
 */
import { test } from "../../../fixtures/base.fixture";

const TEST_FACT_PREFIX = "E2E_INJ_";

test.describe(
  "Memory Injection Chat",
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

      // Clear only suite-owned facts so the cleanup is safe on shared accounts.
      const existing = await memoryClient.listMemories();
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

    // ─── IXHS-8773 ──────────────────────────────────────────────────────────

    test(
      "IXHS-8773: Verify no memory injection when user has no stored memories",
      { tag: ["@IXHS-7421", "@IXHS-8778", "@IXHS-8773"] },
      async ({ leftSideMenu, prompt, chatWindow, memoryClient, assert }) => {
        test.setTimeout(120_000);

        // Feature probe — runs once and caches result for the entire suite.
        if (memoryFeatureDeployed === null) {
          const probe = await memoryClient.listMemories();
          memoryFeatureDeployed = probe.status === 200;
        }
        test.skip(!memoryFeatureDeployed, "Memory API not available on this environment");

        // To keep this deterministic on shared accounts, temporarily wipe all
        // user memories for this test and restore them afterwards.
        const existing = await memoryClient.listMemories();
        const preExistingFacts = Array.isArray(existing.data)
          ? existing.data
              .filter((m) => typeof m?.fact === "string" && typeof m?.category === "string")
              .map((m) => ({ fact: m.fact, category: m.category, memoryId: m.memoryId }))
          : [];

        for (const item of preExistingFacts) {
          await memoryClient.deleteMemory(item.memoryId);
        }

        let response = "";
        try {
          // Ask the assistant about personal facts that would only be known via injection.
          await leftSideMenu.startNewConversation();
          await prompt.fillAndClickSend(
            "Do you have any stored information about me, such as my name or preferences? Please answer only based on stored memory facts."
          );
          response = await chatWindow.getAnyContentFromChatResponse("Hello");
        } finally {
          for (const item of preExistingFacts) {
            await memoryClient.createMemory({ fact: item.fact, category: item.category });
          }
        }

        // The assistant should indicate it has no stored personal information.
        // We verify that the response does NOT confidently assert a specific
        // personal fact (e.g., a name or preference the model could not have
        // learned in this conversation).
        await assert.assertIsTruthy(
          response && response.trim().length > 0,
          "Assistant should provide a non-empty response"
        );

        // None of these claim-patterns should appear when memory is empty.
        const falsePersonalisationPatterns = [
          /your name is \w+/i,
          /you prefer \w+/i,
          /you work on \w+/i,
          /i remember that you/i,
        ];
        for (const pattern of falsePersonalisationPatterns) {
          await assert.assertFalse(
            pattern.test(response),
            `Assistant should NOT claim personalised memory facts when user has none. Pattern '${pattern}' matched in: "${response.substring(0, 200)}"`
          );
        }
        console.log("✅ IXHS-8773: No memory injection when user has no stored memories");
      }
    );
  }
);
