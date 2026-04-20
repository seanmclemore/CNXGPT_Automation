/**
 * Stored Procedure Tests - sp_AssistantDisplayTotals_iXH
 *
 * Verifies that the ETL stored procedure `sp_AssistantDisplayTotals_iXH` has
 * successfully populated the AssistantDisplayTotals table with data.
 *
 * This SP is an ETL writer: it computes assistant display totals from
 * assistantsActivity and inserts results into AssistantDisplayTotals_Staging
 * (and ultimately AssistantDisplayTotals). Tests verify the table has been
 * populated rather than calling the SP directly.
 *
 * Automation Story: IXHS-6441
 * Test Case: IXHS-4869
 *
 * Scenarios:
 *  1) AssistantDisplayTotals table has data (SP has run)
 *  2) Latest insertDate is recent (within the last 7 days)
 *  3) Rows have expected columns (orgId, assistant_id, insertDate)
 */

const { test, expect } = require("@playwright/test");
const { executeQuery, getLatestInsertDate } = require("../../../../StoredProcedures/SpCalls");

test.describe("sp_AssistantDisplayTotals_iXH", () => {
  test("IXHS-4869: Scenario 1 — AssistantDisplayTotals table has data", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.AssistantDisplayTotals");
    expect(rows[0].cnt).toBeGreaterThan(0);
    console.log(`Total rows in AssistantDisplayTotals: ${rows[0].cnt}`);
  });

  test("IXHS-4869: Scenario 2 — Latest insertDate is within the last 7 days", async () => {
    const latestDate = await getLatestInsertDate("AssistantDisplayTotals");
    expect(latestDate).not.toBeNull();

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    expect(latestDate.getTime()).toBeGreaterThan(sevenDaysAgo.getTime());
    console.log(`Latest insertDate: ${latestDate}`);
  });

  test("IXHS-4869: Scenario 3 — Rows have expected columns", async () => {
    const rows = await executeQuery("SELECT TOP 1 * FROM dbo.AssistantDisplayTotals");
    expect(rows.length).toBeGreaterThan(0);

    const row = rows[0];
    expect(row).toHaveProperty("orgId");
    expect(row).toHaveProperty("assistant_id");
    expect(row).toHaveProperty("insertDate");
  });
});
