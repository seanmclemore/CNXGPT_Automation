/**
 * @module Memory API - DELETE /api/memory/:memoryId
 *
 * Tests for deleting user memory facts.
 * Related Story: IXHS-7413, IXHS-8296
 */
import { test } from "../../../../fixtures/api.fixture";

const uniqueSuffix = Date.now();
const memoryIdsToCleanup = [];

test.describe(
  "Memory API - DELETE memory",
  { tag: ["@api", "@api-memory", "@cnxchatRegression", "@feature=memory", "@IXHS-7413", "@IXHS-8296"] },
  () => {
    test.afterEach(async ({ memoryClient }) => {
      for (const memoryId of memoryIdsToCleanup) {
        try {
          await memoryClient.deleteMemory(memoryId);
          console.log(`Cleaned up memory: ${memoryId}`);
        } catch {
          // Memory may have already been deleted by the test
        }
      }
      memoryIdsToCleanup.length = 0;
    });

    test(
      "IXHS-8144: Verify DELETE removes memory successfully",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8144"] },
      async ({ memoryClient, assert }) => {
        // Create a memory to delete
        const createResponse = await memoryClient.createMemory({
          fact: `Delete test fact ${uniqueSuffix}`,
          category: "context",
        });
        await assert.assertEquals(201, createResponse.status, "Expected 201 when creating memory");
        const memoryId = createResponse.data.memoryId;
        memoryIdsToCleanup.push(memoryId);
        console.log(`Created memory for deletion: ${memoryId}`);

        // Delete it
        const deleteResponse = await memoryClient.deleteMemory(memoryId);
        await assert.assertEquals(200, deleteResponse.status, "Expected 200 when deleting memory");
        console.log("Confirmed: DELETE returned 200");
      }
    );

    test(
      "IXHS-8145: Verify DELETE returns 404 for non-existent memoryId",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8145"] },
      async ({ memoryClient, assert }) => {
        const response = await memoryClient.deleteMemory("nonexistent-memory-id-000");
        await assert.assertEquals(404, response.status, "Expected 404 for non-existent memoryId");
        console.log("Confirmed: DELETE returns 404 for non-existent memoryId");
      }
    );

    test(
      "IXHS-8146: Verify deleted memory no longer returned by GET",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8146"] },
      async ({ memoryClient, assert }) => {
        // Create a memory
        const createResponse = await memoryClient.createMemory({
          fact: `GET-after-delete test ${uniqueSuffix}`,
          category: "identity",
        });
        await assert.assertEquals(201, createResponse.status, "Expected 201 when creating memory");
        const memoryId = createResponse.data.memoryId;
        memoryIdsToCleanup.push(memoryId);
        console.log(`Created memory: ${memoryId}`);

        // Verify it appears in GET
        const listBefore = await memoryClient.listMemories();
        await assert.assertEquals(200, listBefore.status, "Expected 200 for GET before delete");
        const foundBefore = listBefore.data.some((m) => m.memoryId === memoryId);
        await assert.assertTrue(foundBefore, "Memory should be in GET response before deletion");

        // Delete it
        const deleteResponse = await memoryClient.deleteMemory(memoryId);
        await assert.assertEquals(200, deleteResponse.status, "Expected 200 when deleting memory");

        // Verify it no longer appears in GET
        const listAfter = await memoryClient.listMemories();
        await assert.assertEquals(200, listAfter.status, "Expected 200 for GET after delete");
        const foundAfter = listAfter.data.some((m) => m.memoryId === memoryId);
        await assert.assertFalse(foundAfter, "Memory should NOT be in GET response after deletion");
        console.log("Confirmed: deleted memory no longer returned by GET");
      }
    );
  }
);
