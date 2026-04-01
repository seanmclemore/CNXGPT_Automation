/**
 * Stored Procedure Tests - spGetAssistantTeamMetricsCounts
 *
 * Validates the metrics returned by:
 *   dbo.spGetAssistantTeamMetricsCounts @orgId, @interval, @assistant_id, @team_oid
 *
 * This SP is for: Team Metrics page — assistant metrics broken down by team.
 *
 * Scenarios:
 *  1) orgId only — returns all assistants/teams for each interval
 *  2) orgId + assistant_id + team_oid — returns specific assistant/team detail
 *  3) Invalid assistant_id + team_oid — returns empty result
 *  4) Schema validation — all expected columns present
 *
 * Notes:
 * - Reads from dbo.AssistantTeamDisplayTotals (latest insertDate snapshot).
 * - Only returns assistants with assistant_id LIKE 'asst_%'.
 * - @team_oid triggers the filtered branch; without it, returns all teams for the org.
 */

const { test, expect } = require("@playwright/test");
const {
  callSPGetAssistantTeamMetricsCounts,
  callSPGetAssistantRoster,
} = require("../../../../StoredProcedures/SpCalls");

const ORG_ID = "095cf8eb-b79d-4542-9ae1-dbd9cce8ed28";

test.describe("spGetAssistantTeamMetricsCounts", () => {
  let assistantId;
  let teamOid;

  test.beforeAll(async () => {
    // Fetch a real assistant_id and team_oid from the roster (byTeam = 1)
    const roster = await callSPGetAssistantRoster(ORG_ID, "7", 1);

    expect(Array.isArray(roster)).toBe(true);
    expect(roster.length).toBeGreaterThan(0);

    const first = roster.find((r) => r && (r.assistant_id || r.assistantId));
    expect(first).toBeTruthy();

    assistantId = first.assistant_id || first.assistantId;
    teamOid = first.team_oid || first.Team_oid || first.teamOid;

    expect(assistantId).toBeTruthy();
    // teamOid may not be available from roster; tests that need it will skip if null
  });

  // ──────────────────────────────────────────────────
  //  Scenario 1: orgId only — all intervals
  // ──────────────────────────────────────────────────

  test("Scenario 1a: orgId with interval '0' returns THIS MONTH", async () => {
    const rows = await callSPGetAssistantTeamMetricsCounts(ORG_ID, "0");

    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);
  });

  test("Scenario 1b: orgId with interval '7' returns LAST 7 DAYS", async () => {
    const rows = await callSPGetAssistantTeamMetricsCounts(ORG_ID, "7");

    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);
  });

  test("Scenario 1c: orgId with interval '30' returns LAST 30 DAYS", async () => {
    const rows = await callSPGetAssistantTeamMetricsCounts(ORG_ID, "30");

    expect(Array.isArray(rows)).toBeTruthy();
  });

  test("Scenario 1d: orgId with interval '1M' returns LAST MONTH", async () => {
    const rows = await callSPGetAssistantTeamMetricsCounts(ORG_ID, "1M");

    expect(Array.isArray(rows)).toBeTruthy();
  });

  test("Scenario 1e: orgId with interval '3M' returns LAST 3 MONTHS", async () => {
    const rows = await callSPGetAssistantTeamMetricsCounts(ORG_ID, "3M");

    expect(Array.isArray(rows)).toBeTruthy();
  });

  // ──────────────────────────────────────────────────
  //  Scenario 2: Schema validation — all expected columns
  // ──────────────────────────────────────────────────

  test("Scenario 2: orgId only returns rows with all expected columns", async () => {
    const rows = await callSPGetAssistantTeamMetricsCounts(ORG_ID, "7");

    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);

    const row = rows[0];
    expect(row).toHaveProperty("orgId");
    expect(row).toHaveProperty("assistant_id");
    expect(row).toHaveProperty("assistant_name");
    expect(row).toHaveProperty("team_oid");
    expect(row).toHaveProperty("team_name");
    expect(row).toHaveProperty("numConversations");
    expect(row).toHaveProperty("numMessages");
    expect(row).toHaveProperty("numFiles");
    expect(row).toHaveProperty("numTokensConsumed");
    expect(row).toHaveProperty("numRepeatedUsers");
    expect(row).toHaveProperty("numTeamsSharedWith");
    expect(row).toHaveProperty("numUsersSharedWith");
    expect(row).toHaveProperty("CreatedDate");
    expect(row).toHaveProperty("LastAccessedDate");
    expect(row).toHaveProperty("isActive");
  });

  // ──────────────────────────────────────────────────
  //  Scenario 3: orgId + assistant_id + team_oid
  // ──────────────────────────────────────────────────

  test("Scenario 3: orgId + assistant_id + team_oid returns specific assistant/team", async () => {
    test.skip(!teamOid, "No team_oid available from roster — skipping");

    const rows = await callSPGetAssistantTeamMetricsCounts(ORG_ID, "7", assistantId, teamOid);

    expect(Array.isArray(rows)).toBeTruthy();
    expect(rows.length).toBeGreaterThan(0);

    const row = rows[0];
    expect(row.assistant_id).toBe(assistantId);
    expect(row.team_oid).toBe(teamOid);
    expect(row).toHaveProperty("assistant_name");
    expect(row).toHaveProperty("team_name");
    expect(row).toHaveProperty("numConversations");
    expect(row).toHaveProperty("numMessages");
    expect(row).toHaveProperty("numTokensConsumed");
  });

  // ──────────────────────────────────────────────────
  //  Scenario 4: Invalid assistant/team — empty result
  // ──────────────────────────────────────────────────

  test("Scenario 4: invalid assistant_id + team_oid returns empty result", async () => {
    const rows = await callSPGetAssistantTeamMetricsCounts(ORG_ID, "7", "asst_invalid_oid_123", "invalid_team_oid_456");

    const safeResult = rows || [];
    expect(Array.isArray(safeResult)).toBe(true);
    expect(safeResult.length).toBe(0);
  });
});
