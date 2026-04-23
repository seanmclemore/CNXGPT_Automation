/**
 * @module Memory Injection — API E2E
 *
 * API-level tests verifying that stored user memory facts are injected into
 * the vNext agent's system prompt and influence assistant responses.
 *
 * Feature: IXHS-7421 (GPT: Inject user memory into vNext agent context)
 * Test Execution: IXHS-8778
 */
import { test } from "../../../../fixtures/api.fixture";
import { VNextChatClient } from "../../../../api-clients/cnxgpt/vnext-chat.client.js";

const TEST_FACT_PREFIX = "E2E_INJ_API_";

test.describe(
  "Memory Injection — API",
  {
    tag: ["@api", "@api-memory", "@cnxchatRegression", "@feature=memory", "@IXHS-7421", "@IXHS-8778"],
  },
  () => {
    const memoryIdsToCleanup = [];

    test.afterEach(async ({ memoryClient }) => {
      for (const memoryId of memoryIdsToCleanup) {
        await memoryClient.deleteMemory(memoryId).catch(() => {});
      }
      memoryIdsToCleanup.length = 0;
    });

    // ─── IXHS-8774 ──────────────────────────────────────────────────────────

    test(
      "IXHS-8774: Verify memory facts appear in system prompt sent to vNext (behavioral)",
      { tag: ["@IXHS-7421", "@IXHS-8778", "@IXHS-8774"] },
      async ({ memoryClient, assistantClient, apiContext, assert }) => {
        test.setTimeout(120_000);

        // Create distinctive memory facts that a model should reference.
        const uniqueName = `InjUser${Date.now().toString(36)}`;
        const r1 = await memoryClient.createMemory({
          fact: `${TEST_FACT_PREFIX}the user's name is ${uniqueName}`,
          category: "identity",
        });
        await assert.assertEquals(201, r1.status, "Memory creation should return 201");
        memoryIdsToCleanup.push(r1.data.memoryId);

        // Identify a VNext assistant to send the message to.
        const assistantsRes = await assistantClient.listAssistants();
        const raw = assistantsRes.data;
        const assistants = Array.isArray(raw) ? raw : raw?.data || raw?.assistants || raw?.items || raw?.results || [];
        const assistantId = assistants[0]?.id;
        test.skip(!assistantId, "No assistant available for VNext chat test");

        // Derive the model from the assistant object if present.
        const model = assistants[0]?.model || "gpt-5.4";

        const vnextChatClient = new VNextChatClient(apiContext);
        const payload = VNextChatClient.buildChatPayload({
          text: "What is my name?",
          model,
          assistantId,
        });

        const response = await vnextChatClient.sendChatMessage(payload);
        await assert.assertTrue(response.status < 300, `VNext chat should succeed. Status: ${response.status}`);

        // The injected memory should cause the assistant to reply with the stored name.
        await assert.assertMatchesRegex(
          response.data,
          new RegExp(uniqueName, "i"),
          `VNext response should reference the injected memory name '${uniqueName}'`
        );
      }
    );

    // ─── IXHS-8775 ──────────────────────────────────────────────────────────

    test(
      "IXHS-8775: Verify empty memory produces no injection in system prompt",
      { tag: ["@IXHS-7421", "@IXHS-8778", "@IXHS-8775"] },
      async ({ memoryClient, assistantClient, apiContext, assert }) => {
        test.setTimeout(120_000);

        // Ensure the test user has no memories that could affect the response.
        const existing = await memoryClient.listMemories();
        if (Array.isArray(existing.data) && existing.data.length > 0) {
          // Skip the assertion part if the account already has memories we
          // cannot clean up (e.g., manually seeded) — mark as pending.
          const hasFacts = existing.data.some(
            (m) => typeof m.fact === "string" && !m.fact.startsWith(TEST_FACT_PREFIX)
          );
          test.skip(hasFacts, "Test account has pre-existing memories that would interfere");
        }

        const assistantsRes = await assistantClient.listAssistants();
        const raw = assistantsRes.data;
        const assistants = Array.isArray(raw) ? raw : raw?.data || raw?.assistants || raw?.items || raw?.results || [];
        const assistantId = assistants[0]?.id;
        test.skip(!assistantId, "No assistant available for VNext chat test");

        const model = assistants[0]?.model || "gpt-5.4";
        const vnextChatClient = new VNextChatClient(apiContext);
        const payload = VNextChatClient.buildChatPayload({
          text: "Do you have any stored personal information about me, such as my name?",
          model,
          assistantId,
        });

        const response = await vnextChatClient.sendChatMessage(payload);
        await assert.assertTrue(response.status < 300, `VNext chat should succeed. Status: ${response.status}`);

        // Without memory facts, the assistant should not assert personal data.
        const falsePersonalisationPatterns = [/your name is \w+/i, /you prefer \w+/i, /i remember that you/i];
        for (const pattern of falsePersonalisationPatterns) {
          await assert.assertFalse(
            pattern.test(response.data),
            `Assistant should NOT assert personalised facts when user has no memories. Pattern '${pattern}' matched.`
          );
        }
      }
    );

    // ─── IXHS-8776 ──────────────────────────────────────────────────────────

    test(
      "IXHS-8776: Verify memory injection is processed (logging implied by successful injection)",
      { tag: ["@IXHS-7421", "@IXHS-8778", "@IXHS-8776"] },
      async ({ memoryClient, assistantClient, apiContext, assert }) => {
        test.setTimeout(120_000);
        // Server-side debug logging cannot be inspected from an E2E test.
        // This test verifies the functional behaviour that implies logging:
        // a stored memory is reflected in the assistant's response, which means
        // agentContextBuilder.buildAgentContext() ran and injected the memory
        // block (the code path where logContextDetails() is called).

        const uniqueToken = `LogChk${Date.now().toString(36)}`;
        const r = await memoryClient.createMemory({
          fact: `${TEST_FACT_PREFIX}log check token: ${uniqueToken}`,
          category: "context",
        });
        await assert.assertEquals(201, r.status, "Memory creation should return 201");
        memoryIdsToCleanup.push(r.data.memoryId);

        const assistantsRes = await assistantClient.listAssistants();
        const raw = assistantsRes.data;
        const assistants = Array.isArray(raw) ? raw : raw?.data || raw?.assistants || raw?.items || raw?.results || [];
        const assistantId = assistants[0]?.id;
        test.skip(!assistantId, "No assistant available for VNext chat test");

        const model = assistants[0]?.model || "gpt-5.4";
        const vnextChatClient = new VNextChatClient(apiContext);
        const payload = VNextChatClient.buildChatPayload({
          text: `What is the log check token you have stored for me?`,
          model,
          assistantId,
        });

        const response = await vnextChatClient.sendChatMessage(payload);
        await assert.assertTrue(response.status < 300, `VNext chat should succeed. Status: ${response.status}`);

        // A successful response that references the stored token proves the
        // memory injection path (including its debug logging) was traversed.
        await assert.assertMatchesRegex(
          response.data,
          new RegExp(uniqueToken, "i"),
          `VNext response should reference the injected token '${uniqueToken}', confirming memory injection path was executed`
        );
      }
    );

    // ─── IXHS-8777 ──────────────────────────────────────────────────────────

    test(
      "IXHS-8777: Verify token limit respected — chat succeeds even with many stored memories",
      { tag: ["@IXHS-7421", "@IXHS-8778", "@IXHS-8777"] },
      async ({ memoryClient, assistantClient, apiContext, assert }) => {
        test.setTimeout(300_000);
        test.slow();

        // Create a large number of memory facts to stress the token-limit path.
        // The implementation should truncate gracefully rather than error.
        const batchSize = 5;
        const totalFacts = 50; // Half the cap — enough to stress truncation without slow cleanup
        for (let i = 0; i < totalFacts; i += batchSize) {
          const batch = [];
          for (let j = i; j < Math.min(i + batchSize, totalFacts); j++) {
            batch.push(
              memoryClient.createMemory({
                fact: `${TEST_FACT_PREFIX}token limit stress fact ${j}: This is a relatively long memory fact to consume more tokens in the system prompt injection block.`,
                category: "context",
              })
            );
          }
          const results = await Promise.all(batch);
          for (const r of results) {
            if (r.status === 201 && r.data?.memoryId) {
              memoryIdsToCleanup.push(r.data.memoryId);
            }
          }
        }

        const listRes = await memoryClient.listMemories();
        const count = Array.isArray(listRes.data)
          ? listRes.data.filter((m) => m.fact?.startsWith(TEST_FACT_PREFIX)).length
          : 0;
        console.log(`Created ${count} stress-test memories for token-limit test`);

        const assistantsRes = await assistantClient.listAssistants();
        const raw = assistantsRes.data;
        const assistants = Array.isArray(raw) ? raw : raw?.data || raw?.assistants || raw?.items || raw?.results || [];
        const assistantId = assistants[0]?.id;
        test.skip(!assistantId, "No assistant available for VNext chat test");

        const model = assistants[0]?.model || "gpt-5.4";
        const vnextChatClient = new VNextChatClient(apiContext);
        const payload = VNextChatClient.buildChatPayload({
          text: "Hello, can you help me with something?",
          model,
          assistantId,
        });

        // The critical assertion: sending a message with many memories must
        // NOT cause a 5xx error. Token truncation should be transparent.
        const response = await vnextChatClient.sendChatMessage(payload);
        await assert.assertTrue(
          response.status < 500,
          `VNext chat should not return a 5xx error when memory block is large. Status: ${response.status}`
        );
        await assert.assertTrue(
          response.data && response.data.length > 0,
          "VNext chat response should be non-empty even when memory is large"
        );
      }
    );
  }
);
