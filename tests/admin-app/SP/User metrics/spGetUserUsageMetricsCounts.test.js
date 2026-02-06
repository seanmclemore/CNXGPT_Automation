/**
 * Stored Procedure Tests - spGetUserUsageMetricsCounts
 *
 * Validates the snapshot-based metrics returned by:
 *   dbo.spGetUserUsageMetricsCounts @orgId, @interval, @user
 *
 * This SP is for: User metrics (right grid bottom).
 *
 * Scenarios:
 *  1) orgId only returns rows (latest insertDate) for each interval
 *  2) orgId + single email returns 1+ rows for that user
 *  3) orgId + multiple emails (CSV) returns subset (non-empty)
 *
 * Notes:
 * - This SP reads dbo.UserMetricsDisplayTotals (latest insertDate), it is not real-time.
 * - @user is expected to be email(s). (Your example used a name; that will only work if vw_users.email equals that string.)
 */

const { test, expect } = require("@playwright/test");
const { callSPGetUserUsageMetricsCounts } = require("../../../../StoredProcedures/SpCalls");

const ORG_ID = "095cf8eb-b79d-4542-9ae1-dbd9cce8ed28";
const EMAIL = "sean.mclemore@concentrix.com"; // use an email that exists in the org
const intervals = ["0", "7", "30", "1M", "3M"];

test.describe("spGetUserUsageMetricsCounts", () => {
  for (const interval of intervals) {
    test(`Scenario 1: orgId only, interval '${interval}' returns non-empty rows`, async () => {
      const rows = await callSPGetUserUsageMetricsCounts(ORG_ID, interval);

      expect(Array.isArray(rows)).toBeTruthy();
      expect(rows.length).toBeGreaterThan(0);
    });
  }

  test("Scenario 2: orgId + single email returns non-empty rows for that user", async () => {
    const rows = await callSPGetUserUsageMetricsCounts(ORG_ID, "7", EMAIL);

    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);

    rows.forEach((row) => {
      // minimal sanity: ensure these keys exist (optional but useful)
      expect(row).toHaveProperty("orgId");
      expect(row).toHaveProperty("user_name");
      expect(row).toHaveProperty("team_name");
      expect(row).toHaveProperty("numConversations");
      expect(row).toHaveProperty("numMessages");
      expect(row).toHaveProperty("numAssistants");
      expect(row).toHaveProperty("numFilesUploaded");
      expect(row).toHaveProperty("numTokensSpent");
      expect(row).toHaveProperty("totalsSpanning");

      expect(row.orgId).toBe(ORG_ID);
    });
  });

  test("Scenario 3: orgId + multiple emails (CSV) returns non-empty", async () => {
    const multi = `${EMAIL},someone.else@concentrix.com`;
    const rows = await callSPGetUserUsageMetricsCounts(ORG_ID, "7", multi);

    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);
  });
});
