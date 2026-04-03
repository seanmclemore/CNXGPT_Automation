/**
 * @module Memory API - Cross-cutting: Authentication & Scoping
 *
 * Tests for JWT enforcement and org/user scoping across all memory endpoints.
 * Related Story: IXHS-7413, IXHS-8296
 */
import { test } from "../../../../fixtures/api.fixture";
import { request } from "@playwright/test";

const uniqueSuffix = Date.now();
const memoryIdsToCleanup = [];

test.describe(
  "Memory API - Authentication and scoping",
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
      "IXHS-8147: Verify all endpoints enforce JWT authentication",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8147"] },
      async ({ assert }) => {
        const baseURL = process.env.API_BASE_URL || "https://qa-01-employee.ixplatform.ai";
        const unauthContext = await request.newContext({
          baseURL,
          timeout: 10000,
        });

        try {
          // GET /api/memory
          const getResponse = await unauthContext.get("/api/memory");
          await assert.assertEquals(401, getResponse.status(), "Expected 401 for unauthenticated GET");

          // POST /api/memory
          const postResponse = await unauthContext.post("/api/memory", {
            data: { fact: "Test fact", category: "preference" },
          });
          await assert.assertEquals(401, postResponse.status(), "Expected 401 for unauthenticated POST");

          // PATCH /api/memory/:memoryId
          const patchResponse = await unauthContext.patch("/api/memory/some-id", {
            data: { fact: "Updated fact" },
          });
          await assert.assertEquals(401, patchResponse.status(), "Expected 401 for unauthenticated PATCH");

          // DELETE /api/memory/:memoryId
          const deleteResponse = await unauthContext.delete("/api/memory/some-id");
          await assert.assertEquals(401, deleteResponse.status(), "Expected 401 for unauthenticated DELETE");

          console.log("Confirmed: all 4 endpoints enforce JWT authentication (401)");
        } finally {
          await unauthContext.dispose();
        }
      }
    );

    test(
      "IXHS-8148: Verify endpoints scope data by orgId and userId",
      { tag: ["@IXHS-7413", "@IXHS-8296", "@IXHS-8148"] },
      async ({ memoryClient, assert }) => {
        // Create a memory for the current authenticated user
        const createResponse = await memoryClient.createMemory({
          fact: `Scoping verification fact ${uniqueSuffix}`,
          category: "identity",
        });
        await assert.assertEquals(201, createResponse.status, "Expected 201 when creating memory");
        const memoryId = createResponse.data.memoryId;
        memoryIdsToCleanup.push(memoryId);

        // List memories — all should belong to the same userId and orgId
        const listResponse = await memoryClient.listMemories();
        await assert.assertEquals(200, listResponse.status, "Expected 200 for GET");
        await assert.assertTrue(Array.isArray(listResponse.data), "Response should be an array");
        await assert.assertTrue(listResponse.data.length >= 1, "Should have at least 1 memory");

        // Verify consistent userId and orgId across all returned memories
        const firstMemory = listResponse.data[0];
        await assert.assertHasProperty(firstMemory, "userId");
        await assert.assertHasProperty(firstMemory, "orgId");

        const expectedUserId = firstMemory.userId;
        const expectedOrgId = firstMemory.orgId;

        for (const memory of listResponse.data) {
          await assert.assertEquals(
            expectedUserId,
            memory.userId,
            `Memory ${memory.memoryId} has userId ${memory.userId}, expected ${expectedUserId}`
          );
          await assert.assertEquals(
            expectedOrgId,
            memory.orgId,
            `Memory ${memory.memoryId} has orgId ${memory.orgId}, expected ${expectedOrgId}`
          );
        }

        // Verify the created memory is in the list
        const found = listResponse.data.some((m) => m.memoryId === memoryId);
        await assert.assertTrue(found, "Created memory should appear in the user's memory list");
        console.log(
          `Confirmed: all ${listResponse.data.length} memories scoped to userId=${expectedUserId}, orgId=${expectedOrgId}`
        );
      }
    );
  }
);
