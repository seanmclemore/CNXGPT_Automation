/**
 * Stored Procedure Tests - spGetTeamUserMetricsCounts_v1
 *
 * Validates the metrics returned by:
 *   dbo.spGetTeamUserMetricsCounts_v1 @level, @orgId, @interval, @teamUser, @teamoid
 *
 * This SP is for: Teams page
 *   L1 — Left grid: team list with user counts
 *   L2 — Right grid bottom: user metrics for a specific team
 *
 * Branches:
 *  L1 + orgId only        → all teams with UserCnt (columns: orgId, team_name, UserCnt, team_oid)
 *  L1 + orgId + teamUser  → filtered teams by name search
 *  L2 + orgId + teamoid   → user metrics per team (columns: orgId, team_name, user_name, numConversations, ...)
 *
 * Notes:
 * - L1 reads from dbo.TeamMetricsDisplayTotals (latest insertDate snapshot).
 * - L2 reads from dbo.UserMetricsDisplayTotals (latest insertDate snapshot).
 * - L2 returns totalsSpanning in the output; L1 does not.
 */

const { test, expect } = require("@playwright/test");
const { callSPGetTeamUserMetricsCounts_v1, callSPGetTeamOwnerCounts } = require("../../../../StoredProcedures/SpCalls");
const { validateRows } = require("../../../../StoredProcedures/utils");

const ORG_ID = "095cf8eb-b79d-4542-9ae1-dbd9cce8ed28";

test.describe("spGetTeamUserMetricsCounts_v1", () => {
  let teamOid;
  let teamName;

  test.beforeAll(async () => {
    // Try L1 first to get a real team_oid
    const intervals = ["7", "0", "1M", "3M"];
    for (const iv of intervals) {
      const teams = await callSPGetTeamUserMetricsCounts_v1("L1", ORG_ID, iv);
      if (teams && teams.length > 0) {
        teamOid = teams[0].team_oid;
        teamName = teams[0].team_name;
        break;
      }
    }

    // Fallback: get team_oid from spGetTeamOwnerCounts if L1 has no data
    if (!teamOid) {
      const owners = await callSPGetTeamOwnerCounts(ORG_ID, "7", null, null);
      expect(Array.isArray(owners)).toBe(true);
      expect(owners.length).toBeGreaterThan(0);

      const first = owners.find((r) => r && r.Team_oid);
      expect(first).toBeTruthy();

      teamOid = first.Team_oid;
      teamName = first.Team;
    }

    expect(teamOid).toBeTruthy();
  });

  // ──────────────────────────────────────────────────
  //  L1: Team list — all intervals
  // ──────────────────────────────────────────────────

  test("L1 Scenario 1a: orgId with interval '0' returns teams", async () => {
    const rows = await callSPGetTeamUserMetricsCounts_v1("L1", ORG_ID, "0");

    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);
  });

  test("L1 Scenario 1b: orgId with interval '7' returns teams", async () => {
    const rows = await callSPGetTeamUserMetricsCounts_v1("L1", ORG_ID, "7");

    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);
  });

  test("L1 Scenario 1c: orgId with interval '30' returns teams", async () => {
    const rows = await callSPGetTeamUserMetricsCounts_v1("L1", ORG_ID, "30");

    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);
  });

  test("L1 Scenario 1d: orgId with interval '1M' returns teams", async () => {
    const rows = await callSPGetTeamUserMetricsCounts_v1("L1", ORG_ID, "1M");

    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);
  });

  test("L1 Scenario 1e: orgId with interval '3M' returns teams", async () => {
    const rows = await callSPGetTeamUserMetricsCounts_v1("L1", ORG_ID, "3M");

    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);
  });

  // ──────────────────────────────────────────────────
  //  L1: Schema validation
  // ──────────────────────────────────────────────────

  test("L1 Scenario 2: returns rows with expected columns", async () => {
    const rows = await callSPGetTeamUserMetricsCounts_v1("L1", ORG_ID, "7");

    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);

    const row = rows[0];
    expect(row).toHaveProperty("orgId");
    expect(row).toHaveProperty("team_name");
    expect(row).toHaveProperty("UserCnt");
    expect(row).toHaveProperty("team_oid");
  });

  // ──────────────────────────────────────────────────
  //  L1: teamUser search filter
  // ──────────────────────────────────────────────────

  test("L1 Scenario 3: orgId + teamUser filter returns matching teams", async () => {
    test.skip(!teamName, "No team_name available from L1 — skipping");

    const rows = await callSPGetTeamUserMetricsCounts_v1("L1", ORG_ID, "7", teamName);

    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);

    rows.forEach((row) => {
      expect(row).toHaveProperty("team_name");
      expect(row).toHaveProperty("team_oid");
    });
  });

  // ──────────────────────────────────────────────────
  //  L2: User metrics for a team — all intervals
  // ──────────────────────────────────────────────────

  test("L2 Scenario 4a: orgId + teamoid with interval '0'", async () => {
    const rows = await callSPGetTeamUserMetricsCounts_v1("L2", ORG_ID, "0", "", teamOid);

    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);
    validateRows(rows, "THIS MONTH");
  });

  test("L2 Scenario 4b: orgId + teamoid with interval '7'", async () => {
    const rows = await callSPGetTeamUserMetricsCounts_v1("L2", ORG_ID, "7", "", teamOid);

    expect(Array.isArray(rows)).toBeTruthy();
    validateRows(rows, "LAST 7 DAYS");
  });

  test("L2 Scenario 4c: orgId + teamoid with interval '1M'", async () => {
    const rows = await callSPGetTeamUserMetricsCounts_v1("L2", ORG_ID, "1M", "", teamOid);

    expect(Array.isArray(rows)).toBeTruthy();
    validateRows(rows, "LAST MONTH");
  });

  test("L2 Scenario 4d: orgId + teamoid with interval '3M'", async () => {
    const rows = await callSPGetTeamUserMetricsCounts_v1("L2", ORG_ID, "3M", "", teamOid);

    expect(Array.isArray(rows)).toBeTruthy();
    validateRows(rows, "LAST 3 MONTHS");
  });

  // ──────────────────────────────────────────────────
  //  L2: Schema validation
  // ──────────────────────────────────────────────────

  test("L2 Scenario 5: returns rows with expected user metric columns", async () => {
    const rows = await callSPGetTeamUserMetricsCounts_v1("L2", ORG_ID, "0", "", teamOid);

    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);

    const row = rows[0];
    expect(row).toHaveProperty("orgId");
    expect(row).toHaveProperty("team_name");
    expect(row).toHaveProperty("user_name");
    expect(row).toHaveProperty("numConversations");
    expect(row).toHaveProperty("numMessages");
    expect(row).toHaveProperty("numFilesUploaded");
    expect(row).toHaveProperty("numTokensSpent");
    expect(row).toHaveProperty("FirstLoginDt");
    expect(row).toHaveProperty("LastLoginDt");
    expect(row).toHaveProperty("numActiveDays");
    expect(row).toHaveProperty("totalsSpanning");
  });

  // ──────────────────────────────────────────────────
  //  L2: Invalid teamoid — empty result
  // ──────────────────────────────────────────────────

  test("L2 Scenario 6: invalid teamoid returns empty result", async () => {
    const rows = await callSPGetTeamUserMetricsCounts_v1("L2", ORG_ID, "7", "", "invalid_team_oid_456");

    const safeResult = rows || [];
    expect(Array.isArray(safeResult)).toBe(true);
    expect(safeResult.length).toBe(0);
  });
});
