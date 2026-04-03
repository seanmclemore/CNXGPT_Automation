/**
 * @module Memory API - GET /api/memory
 *
 * Tests for listing user memory facts.
 * Related Story: IXHS-7413, IXHS-8296
 */
import { test } from "../../../../fixtures/api.fixture";

const uniqueSuffix = Date.now();
const memoryIdsToCleanup = [];

test.describe(
  "Memory API - GET memories",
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
      "IXHS-8129: Verify GET returns empty array for user with no memories",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8129"] },
      async ({ memoryClient, assert }) => {
        // First, clean up any existing memories
        const existingResponse = await memoryClient.listMemories();
        if (Array.isArray(existingResponse.data) && existingResponse.data.length > 0) {
          for (const memory of existingResponse.data) {
            await memoryClient.deleteMemory(memory.memoryId);
          }
        }

        // Now list memories — should be empty
        const response = await memoryClient.listMemories();
        await assert.assertEquals(200, response.status, "Expected 200 status for GET /api/memory");
        await assert.assertTrue(Array.isArray(response.data), "Response should be an array");
        await assert.assertEquals(0, response.data.length, "Expected empty array when user has no memories");
        console.log("Confirmed: GET returns empty array for user with no memories");
      }
    );

    test(
      "IXHS-8130: Verify GET returns all memories for authenticated user",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8130"] },
      async ({ memoryClient, assert }) => {
        // Create multiple memories with different categories
        const memory1 = await memoryClient.createMemory({
          fact: `Prefers dark mode ${uniqueSuffix}`,
          category: "preference",
        });
        await assert.assertEquals(201, memory1.status, "Expected 201 when creating memory 1");
        memoryIdsToCleanup.push(memory1.data.memoryId);

        const memory2 = await memoryClient.createMemory({
          fact: `Works in QA team ${uniqueSuffix}`,
          category: "context",
        });
        await assert.assertEquals(201, memory2.status, "Expected 201 when creating memory 2");
        memoryIdsToCleanup.push(memory2.data.memoryId);

        // List memories
        const response = await memoryClient.listMemories();
        await assert.assertEquals(200, response.status, "Expected 200 status");
        await assert.assertTrue(Array.isArray(response.data), "Response should be an array");
        await assert.assertTrue(response.data.length >= 2, `Expected at least 2 memories, got ${response.data.length}`);

        // Verify each memory has the expected properties
        const firstMemory = response.data[0];
        await assert.assertHasProperty(firstMemory, "memoryId");
        await assert.assertHasProperty(firstMemory, "fact");
        await assert.assertHasProperty(firstMemory, "category");
        await assert.assertHasProperty(firstMemory, "createdAt");
        await assert.assertHasProperty(firstMemory, "updatedAt");
        console.log(`Confirmed: GET returned ${response.data.length} memories for authenticated user`);
      }
    );
  }
);
