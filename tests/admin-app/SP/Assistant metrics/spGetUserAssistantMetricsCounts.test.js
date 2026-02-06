const { test, expect } = require("@playwright/test");
const {
  callSPGetUserAssistantMetricsCounts,
  callSPGetAssistantRoster,
} = require("../../../../StoredProcedures/SpCalls");
const { validateRows } = require("../../../../StoredProcedures/utils");

test.describe("spGetUserAssistantMetricsCounts", () => {
  let assistantId;
  const orgId = "095cf8eb-b79d-4542-9ae1-dbd9cce8ed28";
  test.beforeAll(async () => {
    const roster = await callSPGetAssistantRoster(orgId, "7", 1);

    expect(Array.isArray(roster)).toBe(true);
    expect(roster.length).toBeGreaterThan(0);

    const first = roster.find((r) => r && (r.assistant_id || r.assistantId));
    expect(first).toBeTruthy();

    assistantId = first.assistant_id || first.assistantId;

    expect(assistantId).toBeTruthy();
  });

  test("should return THIS MONTH assistant metrics for org", async () => {
    const result = await callSPGetUserAssistantMetricsCounts(orgId, "0");

    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);

    validateRows(result, "THIS MONTH");

    const row = result[0];
    expect(row).toHaveProperty("orgId");
    expect(row).toHaveProperty("assistant_id");
    expect(row).toHaveProperty("assistant_name");
    expect(row).toHaveProperty("numConversations");
    expect(row).toHaveProperty("numMessages");
    expect(row).toHaveProperty("numTokensConsumed");
    expect(row).toHaveProperty("avgTokensConversation");
    expect(row).toHaveProperty("totalsSpanning");
    expect(row).toHaveProperty("insertDate");
  });

  test("should return LAST 7 DAYS assistant metrics for org", async () => {
    const result = await callSPGetUserAssistantMetricsCounts(orgId, "7");

    expect(Array.isArray(result)).toBe(true);
    validateRows(result, "LAST 7 DAYS");
  });

  test("should return LAST MONTH assistant metrics for org", async () => {
    const result = await callSPGetUserAssistantMetricsCounts(orgId, "1M");

    expect(Array.isArray(result)).toBe(true);
    validateRows(result, "LAST MONTH");
  });

  test("IXHS-4976: Should return LAST 3 MONTHS assistant metrics for org", async () => {
    const result = await callSPGetUserAssistantMetricsCounts(orgId, "3M");

    expect(Array.isArray(result)).toBe(true);
    validateRows(result, "LAST 3 MONTHS");
  });

  test("should return metrics for a specific assistant", async () => {
    const result = await callSPGetUserAssistantMetricsCounts(orgId, "0", assistantId);

    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);

    const row = result[0];
    expect(row.assistant_id).toBe(assistantId);
    expect(row).toHaveProperty("assistant_owner");
    expect(row).toHaveProperty("team_names");
  });

  test("should return users by assistant when usersByAssistant = 1", async () => {
    const result = await callSPGetUserAssistantMetricsCounts(orgId, "0", assistantId, 1);

    expect(Array.isArray(result)).toBe(true);

    if (result.length > 0) {
      const row = result[0];
      expect(row).toHaveProperty("user_oid");
      expect(row).toHaveProperty("user_name");
      expect(row).toHaveProperty("team_name");
      expect(row).toHaveProperty("numConversations");
      expect(row).toHaveProperty("numTokensSpentByUser");
    }
  });

  test("IXHS-4979: Should return empty result for invalid assistant", async () => {
    const result = await callSPGetUserAssistantMetricsCounts(orgId, "7", "asst_invalid_oid_123");

    const safeResult = result || [];
    expect(Array.isArray(safeResult)).toBe(true);
    expect(safeResult.length).toBe(0);
  });

  test("First table: usersByAssistant = 0", async () => {
    const result = await callSPGetUserAssistantMetricsCounts(orgId, "7", assistantId, 0);

    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);

    validateRows(result, "LAST 7 DAYS");

    const row = result[0];
    expect(row).toHaveProperty("orgId");
    expect(row).toHaveProperty("assistant_id", assistantId);
    expect(row).toHaveProperty("assistant_name");
    expect(row).toHaveProperty("assistant_owner");
    expect(row).toHaveProperty("team_names");
    expect(row).toHaveProperty("numConversations");
    expect(row).toHaveProperty("numMessages");
    expect(row).toHaveProperty("numTokensConsumed");
    expect(row).toHaveProperty("avgTokensConversation");
    expect(row).toHaveProperty("numRepeatedUsers");
    expect(row).toHaveProperty("numTeamsSharedWith");
    expect(row).toHaveProperty("LastUsed");
    expect(row).toHaveProperty("totalsSpanning");
    expect(row).toHaveProperty("insertDate");
  });

  test("Second table: usersByAssistant = 1", async () => {
    const result = await callSPGetUserAssistantMetricsCounts(orgId, "7", assistantId, 1);

    expect(Array.isArray(result)).toBe(true);

    if (result.length > 0) {
      const row = result[0];
      expect(row).toHaveProperty("orgId");
      expect(row).toHaveProperty("assistant_id", assistantId);
      expect(row).toHaveProperty("user_oid");
      expect(row).toHaveProperty("user_name");
      expect(row).toHaveProperty("region");
      expect(row).toHaveProperty("numConversations");
      expect(row).toHaveProperty("numMessages");
      expect(row).toHaveProperty("numTokensSpentByUser");
      expect(row).toHaveProperty("avgTokensConversation");
      expect(row).toHaveProperty("lastUsedAssistant");
      expect(row).toHaveProperty("totalsSpanning");
      expect(row).toHaveProperty("insertDate");
    }
  });
});
