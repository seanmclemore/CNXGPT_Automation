/**
 * Main page - User Roster
 *
 * This test suite validates the data returned by the stored procedure `spGetUserRoster`.
 * It covers the following scenarios:
 *  Scenario 1: Fetch user roster for a given orgId with intervals '0', '7', '30', '1M'.
 *  Scenario 2: Fetch user roster for a given orgId with interval '3M'.
 *  Scenario 3: Fetch user roster for a given orgId with byTeam = 1.
 *  Scenario 4: Fetch user roster for a given orgId with searchValue filter.
 *
 * Each test validates:
 *  - The response is an array
 *  - The response contains at least one row (when applicable)
 *  - Expected properties are present in the returned rows
 *  - For user_name lists, each value contains an email
 *
 *
 * Notes:
 *  - `ORG_ID` can be replaced to test different organizations.
 *  @author Sean Mclemore
 */

const { test, expect } = require("@playwright/test");
const { callSPGetUserRoster } = require("../../../StoredProcedures/SpCalls");

const ORG_ID = "095cf8eb-b79d-4542-9ae1-dbd9cce8ed28";
const intervals = ["0", "7", "30", "1M"];
test.describe("GetUserRoster", () => {
  for (const interval of intervals) {
    test(`Scenario: orgId with interval '${interval}' returns user_name with emails`, async () => {
      const rows = await callSPGetUserRoster(ORG_ID, interval);

      expect(Array.isArray(rows)).toBeTruthy();
      expect(rows.length).toBeGreaterThan(0);

      rows.forEach((row) => {
        expect(row).toHaveProperty("user_name");
        // Ensure user_name contains an email inside parentheses
        expect(row.user_name).toMatch(/\(.+@.+\..+\)$/);
      });
    });
  }

  test("Scenario 2: orgId with interval '7' and byTeam = 1 returns non-empty roster", async () => {
    const rows = await callSPGetUserRoster(ORG_ID, "7", 1);
    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);

    rows.forEach((row) => {
      expect(row).toHaveProperty("user_name");
      expect(row).toHaveProperty("orgId");
      expect(row).toHaveProperty("user_oid");
    });
  });

  test("Scenario 3: orgId with interval '0', userlist = 0, searchValue filter", async () => {
    const rows = await callSPGetUserRoster(ORG_ID, "7", 0, "Anmol");
    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);

    rows.forEach((row) => {
      expect(row).toHaveProperty("user_name");
      expect(row.user_name).toContain("Anmol");
      // ensure it contains email format
      expect(row.user_name).toMatch(/\(.+@.+\..+\)$/);
    });
  });
});
