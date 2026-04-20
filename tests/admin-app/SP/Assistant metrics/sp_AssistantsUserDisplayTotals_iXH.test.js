/**
 * Stored Procedure Tests - sp_AssistantsUserDisplayTotals_iXH
 *
 * Verifies that the ETL stored procedure `sp_AssistantsUserDisplayTotals_iXH` has
 * successfully populated the AssistantsUserDisplayTotals table with data.
 *
 * Automation Story: IXHS-6441
 * Test Case: IXHS-4868
 *
 * Scenarios:
 *  1) AssistantsUserDisplayTotals table has data (SP has run)
 *  2) Latest insertDate is recent (within the last 7 days)
 *  3) Rows have expected columns (orgId, assistant_id, insertDate)
 */

const { test, expect } = require("@playwright/test");
const { executeQuery, getLatestInsertDate } = require("../../../../StoredProcedures/SpCalls");

test.describe("sp_AssistantsUserDisplayTotals_iXH", () => {
  test("IXHS-4868: Scenario 1 — AssistantsUserDisplayTotals table has data", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.AssistantsUserDisplayTotals");
    expect(rows[0].cnt).toBeGreaterThan(0);
    console.log(`Total rows in AssistantsUserDisplayTotals: ${rows[0].cnt}`);
  });

  test("IXHS-4868: Scenario 2 — Latest insertDate is recent (within the last 7 days)", async () => {
    const latestDate = await getLatestInsertDate("AssistantsUserDisplayTotals");
    expect(latestDate).not.toBeNull();

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    expect(latestDate.getTime()).toBeGreaterThan(sevenDaysAgo.getTime());
    console.log(`Latest insertDate: ${latestDate}`);
  });

  test("IXHS-4868: Scenario 3 — Rows have expected columns", async () => {
    const rows = await executeQuery("SELECT TOP 1 * FROM dbo.AssistantsUserDisplayTotals");
    expect(rows.length).toBeGreaterThan(0);

    const row = rows[0];
    expect(row).toHaveProperty("orgId");
    expect(row).toHaveProperty("assistant_id");
    expect(row).toHaveProperty("insertDate");
  });
});
