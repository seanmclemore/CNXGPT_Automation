/**
 * @module Memory API - PATCH /api/memory/:memoryId
 *
 * Tests for updating user memory facts.
 * Related Story: IXHS-7413, IXHS-8296
 */
import { test } from "../../../../fixtures/api.fixture";

const uniqueSuffix = Date.now();

test.describe(
  "Memory API - PATCH update memory",
  { tag: ["@api", "@api-memory", "@cnxchatRegression", "@feature=memory", "@IXHS-7413", "@IXHS-8296"] },
  () => {
    let testMemoryId;

    test.beforeEach(async ({ memoryClient, assert }) => {
      // Create a memory fact to use in update tests
      const response = await memoryClient.createMemory({
        fact: `Update test fact ${uniqueSuffix}`,
        category: "preference",
      });
      await assert.assertEquals(201, response.status, "Expected 201 when creating setup memory");
      testMemoryId = response.data.memoryId;
      console.log(`Setup: created memory ${testMemoryId}`);
    });

    test.afterEach(async ({ memoryClient }) => {
      if (testMemoryId) {
        try {
          await memoryClient.deleteMemory(testMemoryId);
          console.log(`Cleaned up memory: ${testMemoryId}`);
        } catch {
          // Memory may have already been deleted
        }
        testMemoryId = null;
      }
    });

    test(
      "IXHS-8138: Verify PATCH updates fact text successfully",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8138"] },
      async ({ memoryClient, assert }) => {
        const updatedFact = `Updated fact text ${uniqueSuffix}`;
        const response = await memoryClient.updateMemory(testMemoryId, {
          fact: updatedFact,
        });

        await assert.assertEquals(200, response.status, "Expected 200 when updating fact");
        await assert.assertEquals(updatedFact, response.data.fact, "Fact text should be updated");
        await assert.assertHasProperty(response.data, "updatedAt");
        console.log("Confirmed: PATCH updated fact text successfully");
      }
    );

    test(
      "IXHS-8139: Verify PATCH updates category successfully",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8139"] },
      async ({ memoryClient, assert }) => {
        const response = await memoryClient.updateMemory(testMemoryId, {
          category: "project",
        });

        await assert.assertEquals(200, response.status, "Expected 200 when updating category");
        await assert.assertEquals("project", response.data.category, "Category should be updated to 'project'");
        console.log("Confirmed: PATCH updated category successfully");
      }
    );

    test(
      "IXHS-8140: Verify PATCH returns 404 for non-existent memoryId",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8140"] },
      async ({ memoryClient, assert }) => {
        const response = await memoryClient.updateMemory("nonexistent-memory-id-000", {
          fact: "This should not work",
        });

        await assert.assertEquals(404, response.status, "Expected 404 for non-existent memoryId");
        console.log("Confirmed: PATCH returns 404 for non-existent memoryId");
      }
    );

    test(
      "IXHS-8141: Verify PATCH returns 400 when updated fact is empty",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8141"] },
      async ({ memoryClient, assert }) => {
        // Test with empty string
        const responseEmpty = await memoryClient.updateMemory(testMemoryId, {
          fact: "",
        });
        await assert.assertEquals(400, responseEmpty.status, "Expected 400 when fact is empty");

        // Test with whitespace-only
        const responseWhitespace = await memoryClient.updateMemory(testMemoryId, {
          fact: "   ",
        });
        await assert.assertEquals(400, responseWhitespace.status, "Expected 400 when fact is whitespace-only");
        console.log("Confirmed: PATCH returns 400 for empty/whitespace fact");
      }
    );

    test(
      "IXHS-8142: Verify PATCH returns 400 for sensitive content in update",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8142"] },
      async ({ memoryClient, assert }) => {
        const response = await memoryClient.updateMemory(testMemoryId, {
          fact: "password: my-secret-123",
        });

        await assert.assertEquals(400, response.status, "Expected 400 for sensitive content in update");
        console.log("Confirmed: PATCH returns 400 for sensitive content");
      }
    );

    test(
      "IXHS-8143: Verify PATCH returns 400 for invalid category in update",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8143"] },
      async ({ memoryClient, assert }) => {
        const response = await memoryClient.updateMemory(testMemoryId, {
          category: "not_a_valid_category",
        });

        await assert.assertEquals(400, response.status, "Expected 400 for invalid category in update");
        console.log("Confirmed: PATCH returns 400 for invalid category");
      }
    );
  }
);
