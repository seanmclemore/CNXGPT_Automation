/**
 * Main page - Teams Summary
 *
 * This test suite validates the data returned by the stored procedure `spGetTeamOwnerCounts`.
 * It covers the following scenarios:
 *  Scenario 1: Fetch counts for a given orgId with interval '0'.
 *  Scenario 2: Fetch counts for a given orgId with interval '1M'.
 *  Scenario 3: Fetch counts for a given orgId with interval '1M', specific team, and optional search value.
 *
 * Each test validates:
 *  - The response is an array
 *  - The response contains at least one row (when applicable)
 *  - The expected properties are present in the returned rows
 *
 * Notes:
 *  - The tests use Azure AD authentication via DefaultAzureCredential.
 *  - `ORG_ID` can be replaced to test different organizations.
 *  - Scenario 3 validates all expected columns for Teams Summary display.
 *  @author Sean Mclemore
 */

const { test, expect } = require("@playwright/test");
const { callSPGetTeamOwnerCounts } = require("../../../StoredProcedures/SpCalls");
const { validateRows } = require("../../../StoredProcedures/utils");

const ORG_ID = "095cf8eb-b79d-4542-9ae1-dbd9cce8ed28";
test.describe("Teams Summary - spGetTeamOwnerCounts", () => {
  test("callSPGetTeamOwnerCounts Scenario 1: orgId with interval '0'", async () => {
    const rows = await callSPGetTeamOwnerCounts(ORG_ID, "0");
    validateRows(rows, "THIS MONTH");
  });

  test("callSPGetTeamOwnerCounts Scenario 2: orgId with interval '1M'", async () => {
    const rows = await callSPGetTeamOwnerCounts(ORG_ID, "1M");
    console.log("Scenario 2 rows:", rows);
    validateRows(rows, "LAST MONTH");
  });

  test("callSPGetTeamOwnerCounts Scenario 3: orgId with interval '1M', team 'CNX2', searchValue ''", async () => {
    const rows = await callSPGetTeamOwnerCounts(ORG_ID, "7", "CNX", "");
    expect(rows.length).toBeGreaterThan(0);
    console.log("Scenario 3 rows:", rows);
    const row = rows[0];

    expect(row).toHaveProperty("Team");
    expect(row).toHaveProperty("Team_oid");
    expect(row).toHaveProperty("insertDate");
    expect(row).toHaveProperty("numActiveAssistants");
    expect(row).toHaveProperty("numConversations");
    expect(row).toHaveProperty("numFilesGenerated");
    expect(row).toHaveProperty("numMessages");
    expect(row).toHaveProperty("numTokensSpentByUsers");
    expect(row).toHaveProperty("numUsers");
    expect(row).toHaveProperty("totalsSpanning");
    expect(row).toHaveProperty("ttlNumAssistants");
    validateRows(rows, "LAST 7 DAYS");
  });

  test("callSPGetTeamOwnerCounts Scenario 4: orgId with interval '3M'", async () => {
    const rows = await callSPGetTeamOwnerCounts(ORG_ID, "3M");
    console.log("Scenario 2 rows:", rows);
    validateRows(rows, "LAST 3 MONTHS");
  });
});
