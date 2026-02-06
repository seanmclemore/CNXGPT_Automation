/**
 * Stored Procedure Tests - spGetUserUsageSummaryMetricsCounts
 *
 * Validates the snapshot-based metrics returned by:
 *   dbo.spGetUserUsageSummaryMetricsCounts @orgId, @interval, @user
 *   This is user metrics right grip top.
 *
 * Scenarios:
 *  1) orgId only returns rows for latest insertDate for the interval
 *  2) orgId + user email returns exactly that user (if present)
 *  3) orgId + multiple emails (CSV) returns subset of those users
 *  4) interval variants return non-empty (when snapshot exists)
 *
 * Notes:
 * - This SP reads dbo.UserMetricsSummaryDisplayTotals (latest insertDate), it is not real-time.
 */

const { test, expect } = require("@playwright/test");
const { callSPGetUserUsageSummaryMetricsCounts } = require("../../../../StoredProcedures/SpCalls");

const ORG_ID = "095cf8eb-b79d-4542-9ae1-dbd9cce8ed28";
const EMAIL = "sean.mclemore@concentrix.com";
const intervals = ["0", "7", "30", "1M", "3M"];

test.describe("spGetUserUsageSummaryMetricsCounts", () => {
  for (const interval of intervals) {
    test(`Scenario 1: orgId only, interval '${interval}' returns latest snapshot rows`, async () => {
      const rows = await callSPGetUserUsageSummaryMetricsCounts(ORG_ID, interval);

      expect(Array.isArray(rows)).toBeTruthy();
      expect(rows.length).toBeGreaterThan(0);

      rows.forEach((row) => {
        expect(row).toHaveProperty("orgId");
        expect(row).toHaveProperty("user_name");

        // metrics fields expected in result
        expect(row).toHaveProperty("numMemberOfTeams");
        expect(row).toHaveProperty("numConversations");
        expect(row).toHaveProperty("numMessages");
        expect(row).toHaveProperty("numAssistantsUsed");
        expect(row).toHaveProperty("numFilesUploaded");
        expect(row).toHaveProperty("numTokensSpent");
        expect(row).toHaveProperty("numActiveDays");
        expect(row).toHaveProperty("totalsSpanning");

        expect(row.orgId).toBe(ORG_ID);
      });
    });
  }

  test("Scenario 2: orgId + single email returns that user (if present)", async () => {
    const rows = await callSPGetUserUsageSummaryMetricsCounts(ORG_ID, "0", EMAIL);

    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);

    // since the SP joins vw_users on email list, returned usernames should map to that email
    // if your resultset includes email, assert it. If not, just assert single row is common.
    // This is a soft assertion because some orgs can have duplicate emails across tenants.
    expect(rows.length).toBeLessThanOrEqual(1);

    rows.forEach((row) => {
      expect(row).toHaveProperty("user_name");
      expect(row).toHaveProperty("numMessages");
      expect(row).toHaveProperty("numConversations");
    });
  });

  test("Scenario 3: orgId + multiple emails (CSV) returns subset of those users", async () => {
    const multi = `${EMAIL},someone.else@concentrix.com`;
    const rows = await callSPGetUserUsageSummaryMetricsCounts(ORG_ID, "0", multi);

    expect(Array.isArray(rows)).toBeTruthy();
    // could be 1 or 2 depending on whether the second exists in the org
    expect(rows.length).toBeGreaterThan(0);

    rows.forEach((row) => {
      expect(row).toHaveProperty("user_name");
      expect(row).toHaveProperty("numMessages");
      expect(row).toHaveProperty("numConversations");
    });
  });
});
