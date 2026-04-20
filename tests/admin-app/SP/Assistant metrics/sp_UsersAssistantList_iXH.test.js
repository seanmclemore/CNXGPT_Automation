/**
 * Stored Procedure Tests - sp_UsersAssistantList_iXH
 *
 * Verifies that the ETL stored procedure `sp_UsersAssistantList_iXH` has
 * successfully populated the UsersAssistantList table with data.
 *
 * Automation Story: IXHS-6441
 * Test Case: IXHS-4867
 *
 * Scenarios:
 *  1) UsersAssistantList table has data (SP has run)
 *  2) Latest insertDate is recent (within the last 7 days)
 *  3) Rows have expected columns (orgId, insertDate)
 */

const { test, expect } = require("@playwright/test");
const { executeQuery, getLatestInsertDate } = require("../../../../StoredProcedures/SpCalls");

test.describe("sp_UsersAssistantList_iXH", () => {
  test("IXHS-4867: Scenario 1 — UsersAssistantList table has data", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.UsersAssistantList");
    expect(rows[0].cnt).toBeGreaterThan(0);
    console.log(`Total rows in UsersAssistantList: ${rows[0].cnt}`);
  });

  test("IXHS-4867: Scenario 2 — Latest insertDate is recent (within the last 7 days)", async () => {
    const latestDate = await getLatestInsertDate("UsersAssistantList");
    expect(latestDate).not.toBeNull();

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    expect(latestDate.getTime()).toBeGreaterThan(sevenDaysAgo.getTime());
    console.log(`Latest insertDate: ${latestDate}`);
  });

  test("IXHS-4867: Scenario 3 — Rows have expected columns", async () => {
    const rows = await executeQuery("SELECT TOP 1 * FROM dbo.UsersAssistantList");
    expect(rows.length).toBeGreaterThan(0);

    const row = rows[0];
    expect(row).toHaveProperty("orgId");
    expect(row).toHaveProperty("insertDate");
  });
});
