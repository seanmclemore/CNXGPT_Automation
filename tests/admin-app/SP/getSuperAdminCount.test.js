/**
 * Main page - Super Admin Summary
 *
 * This test suite validates the data returned by the stored procedure `spGetSuperAdminCounts`.
 * It covers the following scenarios:
 *  Scenario 1: Fetch counts for a given orgId with interval '0' (current metrics).
 *              - Also verifies that all expected table columns are present.
 *  Scenario 2: Fetch counts for a given orgId with interval '7' (last 7 days).
 *  Scenario 3: Fetch counts for a given orgId with interval '3M' (last 3 months).
 *
 * Each test validates:
 *  - The response is an array
 *  - The response contains at least one row (when applicable)
 *  - The expected properties are present in the returned rows
 *
 * Notes:
 *  - The tests use Azure AD authentication via DefaultAzureCredential.
 *  - `ORG_ID` can be replaced to test different organizations.
 *  - Scenario 1 ensures the schema/columns are correct.
 *  - Scenario 3 ensures counts align with historical metrics for Super Admins.
 *  @author Sean Mclemore
 */
const { callSPGetSuperAdminCounts } = require("../../../StoredProcedures/SpCalls");
const { test, expect } = require("@playwright/test");
const { validateRows } = require("../../../StoredProcedures/utils");

test.describe("spGetSuperAdminCounts", () => {
  const orgId = "095cf8eb-b79d-4542-9ae1-dbd9cce8ed28";

  test("should return THIS MONTH metrics when interval = '0'", async () => {
    const result = await callSPGetSuperAdminCounts(orgId, "0");
    expect(result).toBeDefined();
    expect(Array.isArray(result)).toBe(true);
    // optional: check first row has totalsSpanning = "THIS MONTH"
    validateRows(result, "THIS MONTH");
    const firstRow = result[0];

    expect(firstRow).toHaveProperty("id");
    expect(firstRow).toHaveProperty("orgId");
    expect(firstRow).toHaveProperty("numTeams");
    expect(firstRow).toHaveProperty("numUsers");
    expect(firstRow).toHaveProperty("numAssistants");
    expect(firstRow).toHaveProperty("numConversations");
    expect(firstRow).toHaveProperty("numFilesGenerated");
    expect(firstRow).toHaveProperty("numTokensSpentByUsers");
    expect(firstRow).toHaveProperty("numUsersWithAssistants");
    expect(firstRow).toHaveProperty("totalsSpanning");
    expect(firstRow).toHaveProperty("insertDate");
  });

  test("should return LAST 7 DAYS metrics when interval = '7'", async () => {
    const result = await callSPGetSuperAdminCounts(orgId, "7");
    expect(result).toBeDefined();
    expect(Array.isArray(result)).toBe(true);
    validateRows(result, "LAST 7 DAYS");
  });

  test("should return LAST MONTH metrics when interval = '1M'", async () => {
    const result = await callSPGetSuperAdminCounts(orgId, "1M");
    expect(result).toBeDefined();
    expect(Array.isArray(result)).toBe(true);
    validateRows(result, "LAST MONTH");
  });

  test("should return LAST 3 MONTHS metrics when interval = '3M'", async () => {
    const result = await callSPGetSuperAdminCounts(orgId, "3M");
    expect(result).toBeDefined();
    expect(Array.isArray(result)).toBe(true);
    validateRows(result, "LAST 3 MONTHS");
  });
});
