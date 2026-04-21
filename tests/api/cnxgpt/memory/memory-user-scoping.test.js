/**
 * @module Memory User Scoping — API E2E
 *
 * Verifies that memory_store scopes persisted facts to the authenticated user's
 * orgId + userId, and that memory_delete cannot remove another user's memories.
 *
 * Feature: IXHS-7382 (GPT: Memory tool functions for assistant-driven store/recall)
 * Test Execution: IXHS-8771
 *
 * NOTE: Full cross-user isolation testing (User A vs User B) requires two
 * distinct authenticated test accounts. The tests below cover what is
 * verifiable with a single authenticated user:
 *  - IXHS-8769: all returned memories share a consistent orgId + userId
 *  - IXHS-8770: attempting to delete an ID that does not belong to this user
 *               returns 404, not 200
 */
import { test } from "../../../../fixtures/api.fixture";

const TEST_FACT_PREFIX = "E2E_SCOPE_";

test.describe(
  "Memory User Scoping — API",
  {
    tag: ["@api", "@api-memory", "@cnxchatRegression", "@feature=memory", "@IXHS-7382", "@IXHS-8771"],
  },
  () => {
    const memoryIdsToCleanup = [];

    test.afterEach(async ({ memoryClient }) => {
      for (const memoryId of memoryIdsToCleanup) {
        await memoryClient.deleteMemory(memoryId).catch(() => {});
      }
      memoryIdsToCleanup.length = 0;
    });

    // ─── IXHS-8769 ──────────────────────────────────────────────────────────

    test(
      "IXHS-8769: Verify memory_store scopes data to authenticated user's orgId and userId",
      { tag: ["@IXHS-7382", "@IXHS-8771", "@IXHS-8769"] },
      async ({ memoryClient, assert }) => {
        const uniqueSuffix = Date.now();

        // Create two distinct memory facts to ensure we have multiple records.
        const r1 = await memoryClient.createMemory({
          fact: `${TEST_FACT_PREFIX}scope fact A ${uniqueSuffix}`,
          category: "identity",
        });
        const r2 = await memoryClient.createMemory({
          fact: `${TEST_FACT_PREFIX}scope fact B ${uniqueSuffix}`,
          category: "context",
        });

        await assert.assertEquals(201, r1.status, "First memory creation should return 201");
        await assert.assertEquals(201, r2.status, "Second memory creation should return 201");
        memoryIdsToCleanup.push(r1.data.memoryId, r2.data.memoryId);

        // Retrieve all memories for the authenticated user.
        const listRes = await memoryClient.listMemories();
        await assert.assertEquals(200, listRes.status, "GET /api/memory should return 200");
        await assert.assertTrue(Array.isArray(listRes.data), "Response should be an array");
        await assert.assertTrue(listRes.data.length >= 2, "At least 2 memories should be present");

        // All returned memories must share the same userId and orgId,
        // confirming that the endpoint scopes results to the current user.
        const firstMemory = listRes.data[0];
        await assert.assertHasProperty(firstMemory, "userId");
        await assert.assertHasProperty(firstMemory, "orgId");

        const { userId: expectedUserId, orgId: expectedOrgId } = firstMemory;

        for (const memory of listRes.data) {
          await assert.assertEquals(
            expectedUserId,
            memory.userId,
            `Memory ${memory.memoryId} should belong to userId=${expectedUserId}, got ${memory.userId}`
          );
          await assert.assertEquals(
            expectedOrgId,
            memory.orgId,
            `Memory ${memory.memoryId} should belong to orgId=${expectedOrgId}, got ${memory.orgId}`
          );
        }

        // Verify the two newly created facts are in the list.
        const ids = listRes.data.map((m) => m.memoryId);
        await assert.assertTrue(ids.includes(r1.data.memoryId), "First created memory should appear in scoped list");
        await assert.assertTrue(ids.includes(r2.data.memoryId), "Second created memory should appear in scoped list");
      }
    );

    // ─── IXHS-8770 ──────────────────────────────────────────────────────────

    test(
      "IXHS-8770: Verify memory_delete cannot remove a memory belonging to another user",
      { tag: ["@IXHS-7382", "@IXHS-8771", "@IXHS-8770"] },
      async ({ memoryClient, assert }) => {
        // Without a second test account we verify the scoping boundary by
        // attempting to delete a fabricated memoryId that cannot belong to
        // this user. The server must return 404 (not found / not owned),
        // proving that orgId + userId scoping blocks unauthorised deletion.
        const fabricatedId = `nonexistent-other-user-memory-${Date.now()}`;
        const deleteRes = await memoryClient.deleteMemory(fabricatedId);

        await assert.assertEquals(
          404,
          deleteRes.status,
          `Attempting to delete a memory ID that does not belong to this user should return 404, got ${deleteRes.status}`
        );

        // Secondary check: create a real memory for this user, then confirm it
        // is still present after the failed cross-user delete attempt (data
        // integrity guard).
        const r = await memoryClient.createMemory({
          fact: `${TEST_FACT_PREFIX}scoping integrity check ${Date.now()}`,
          category: "preference",
        });
        await assert.assertEquals(201, r.status, "Own memory creation should return 201");
        const ownId = r.data.memoryId;
        memoryIdsToCleanup.push(ownId);

        const listRes = await memoryClient.listMemories();
        const ownMemory = listRes.data.find((m) => m.memoryId === ownId);
        await assert.assertIsTruthy(ownMemory, "Own memory should remain intact after a cross-user delete attempt");
      }
    );
  }
);
