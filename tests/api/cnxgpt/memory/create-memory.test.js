/**
 * @module Memory API - POST /api/memory
 *
 * Tests for creating user memory facts.
 * Related Story: IXHS-7413, IXHS-8296
 */
import { test } from "../../../../fixtures/api.fixture";

const uniqueSuffix = Date.now();
const memoryIdsToCleanup = [];

test.describe(
  "Memory API - POST create memory",
  { tag: ["@api", "@api-memory", "@cnxchatRegression", "@feature=memory", "@IXHS-7413", "@IXHS-8296"] },
  () => {
    test.afterEach(async ({ memoryClient }) => {
      for (const memoryId of memoryIdsToCleanup) {
        try {
          await memoryClient.deleteMemory(memoryId);
          console.log(`Cleaned up memory: ${memoryId}`);
        } catch {
          // Memory may have already been deleted
        }
      }
      memoryIdsToCleanup.length = 0;
    });

    test(
      "IXHS-8133: Verify POST creates memory with valid fact and category",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8133"] },
      async ({ memoryClient, assert }) => {
        const response = await memoryClient.createMemory({
          fact: `Prefers dark mode ${uniqueSuffix}`,
          category: "preference",
        });

        await assert.assertEquals(201, response.status, "Expected 201 when creating memory");
        await assert.assertHasProperty(response.data, "memoryId");
        await assert.assertHasProperty(response.data, "fact");
        await assert.assertHasProperty(response.data, "category");
        await assert.assertHasProperty(response.data, "createdAt");
        await assert.assertHasProperty(response.data, "updatedAt");
        await assert.assertEquals("preference", response.data.category, "Category should be 'preference'");
        await assert.assertTextToContain(response.data.fact, "Prefers dark mode");
        memoryIdsToCleanup.push(response.data.memoryId);
        console.log(`Created memory with ID: ${response.data.memoryId}`);

        // Validate against schema
        memoryClient.validateMemorySchema(response.data);
        console.log("Schema validation passed for created memory");
      }
    );

    test(
      "IXHS-8134: Verify POST returns 400 when fact is missing or empty",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8134"] },
      async ({ memoryClient, assert }) => {
        // Test with missing fact
        const responseMissing = await memoryClient.createMemory({
          fact: "",
          category: "preference",
        });
        await assert.assertEquals(400, responseMissing.status, "Expected 400 when fact is empty");
        console.log("Confirmed: 400 returned for empty fact");

        // Test with whitespace-only fact
        const responseWhitespace = await memoryClient.createMemory({
          fact: "   ",
          category: "preference",
        });
        await assert.assertEquals(400, responseWhitespace.status, "Expected 400 when fact is whitespace-only");
        console.log("Confirmed: 400 returned for whitespace-only fact");
      }
    );

    test(
      "IXHS-8135: Verify POST returns 400 for invalid category",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8135"] },
      async ({ memoryClient, assert }) => {
        const response = await memoryClient.createMemory({
          fact: `Invalid category test ${uniqueSuffix}`,
          category: "invalid_category",
        });

        await assert.assertEquals(400, response.status, "Expected 400 for invalid category");
        console.log("Confirmed: 400 returned for invalid category");
      }
    );

    test(
      "IXHS-8136: Verify POST returns 400 for sensitive content",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8136"] },
      async ({ memoryClient, assert }) => {
        const sensitiveFacts = [
          "password: hunter2",
          "api_key: sk-12345abcdef",
          "bearer eyJhbGciOiJIUzI1NiJ9",
          "-----BEGIN RSA PRIVATE KEY-----",
        ];

        for (const sensitiveFact of sensitiveFacts) {
          const response = await memoryClient.createMemory({
            fact: sensitiveFact,
            category: "context",
          });
          await assert.assertEquals(
            400,
            response.status,
            `Expected 400 for sensitive fact: "${sensitiveFact.substring(0, 30)}..."`
          );

          // Clean up in case it was created despite the assertion
          if (response.status === 201 && response.data?.memoryId) {
            memoryIdsToCleanup.push(response.data.memoryId);
          }
        }
        console.log("Confirmed: 400 returned for all sensitive content patterns");
      }
    );

    test(
      "IXHS-8137: Verify POST returns 400 when memory limit reached",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8137"] },
      async ({ memoryClient, assert }) => {
        // Mark as slow — filling 100 memories requires many sequential API calls
        test.slow();

        // First check how many memories already exist
        const existingResponse = await memoryClient.listMemories();
        const existingCount = Array.isArray(existingResponse.data) ? existingResponse.data.length : 0;
        const memoriesToCreate = 100 - existingCount;
        console.log(`Existing memories: ${existingCount}, need to create: ${memoriesToCreate}`);

        // Create memories up to the 100-fact cap in batches
        const batchSize = 10;
        for (let i = 0; i < memoriesToCreate; i += batchSize) {
          const batch = [];
          for (let j = i; j < Math.min(i + batchSize, memoriesToCreate); j++) {
            batch.push(
              memoryClient.createMemory({
                fact: `Limit test fact ${j} - ${uniqueSuffix}`,
                category: "context",
              })
            );
          }
          const results = await Promise.all(batch);
          for (const response of results) {
            if (response.status === 201) {
              memoryIdsToCleanup.push(response.data.memoryId);
            }
          }
        }

        // Verify we have 100 memories
        const listResponse = await memoryClient.listMemories();
        await assert.assertEquals(
          100,
          listResponse.data.length,
          `Expected 100 memories, got ${listResponse.data.length}`
        );

        // Now attempt to create one more — should fail
        const overLimitResponse = await memoryClient.createMemory({
          fact: `Over limit fact ${uniqueSuffix}`,
          category: "preference",
        });
        await assert.assertEquals(400, overLimitResponse.status, "Expected 400 when memory limit reached");
        console.log("Confirmed: 400 returned when user has reached the 100-memory cap");
      }
    );
  }
);
