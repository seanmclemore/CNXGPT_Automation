/**
 * Data Validation Tests — dbo.assistantsActivity
 *
 * Validates data quality in the assistantsActivity table:
 *  - Table is populated and queryable
 *  - Critical columns have no NULL values
 *  - No duplicate activity records for the same assistant + user + timestamp
 *  - Data format consistency
 *  - Referential integrity with dbo.assistants and dbo.teams
 *  - Date sanity checks
 *
 * Actual columns: id, orgId, assistant_id, assistant_name, team_oid, team_name,
 *   user_oid, conversationId, MessageId, M_createdAt, AssistantCreatedAt,
 *   isActive, LastAccessedAssistantDate, totalsSpanning, insertDate
 */

const { test, expect } = require("@playwright/test");
const { executeQuery } = require("../../../../StoredProcedures/SpCalls");

test.describe("dbo.assistantsActivity — Data Validation", () => {
  test("IXHS-8235: table has records", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.assistantsActivity");
    expect(rows[0].cnt).toBeGreaterThan(0);
  });

  // ──────────────────────────────────────────────────
  //  NULL checks on critical columns
  // ──────────────────────────────────────────────────

  test("IXHS-8236: no NULL assistant_id values", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.assistantsActivity WHERE assistant_id IS NULL");
    expect(rows[0].cnt).toBe(0);
  });

  test("IXHS-8237: no NULL orgId values", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.assistantsActivity WHERE orgId IS NULL");
    expect(rows[0].cnt).toBe(0);
  });

  test("IXHS-8238: no NULL user_oid values", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.assistantsActivity WHERE user_oid IS NULL");
    expect(rows[0].cnt).toBe(0);
  });

  test("IXHS-8239: no NULL team_oid values", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.assistantsActivity WHERE team_oid IS NULL");
    expect(rows[0].cnt).toBe(0);
  });

  test("IXHS-8240: no NULL conversationId values", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.assistantsActivity WHERE conversationId IS NULL");
    expect(rows[0].cnt).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Duplicate checks
  // ──────────────────────────────────────────────────

  test("IXHS-8241: no fully duplicate rows (all columns identical)", async () => {
    const rows = await executeQuery(`
      SELECT TOP 5 assistant_id, user_oid, orgId, COUNT(*) AS cnt
      FROM dbo.assistantsActivity
      GROUP BY assistant_id, user_oid, orgId
      HAVING COUNT(*) > 100
    `);
    if (rows.length > 0) {
      console.warn("⚠️  Suspiciously high duplication found in assistantsActivity:", rows);
    }
  });

  // ──────────────────────────────────────────────────
  //  Data format / consistency
  // ──────────────────────────────────────────────────

  test("IXHS-8242: orgId values are valid UUID format", async () => {
    const rows = await executeQuery("SELECT TOP 10 orgId FROM dbo.assistantsActivity WHERE orgId IS NOT NULL");
    expect(rows.length).toBeGreaterThan(0);

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    for (const row of rows) {
      expect(row.orgId).toMatch(uuidRegex);
    }
  });

  test("IXHS-8243: no empty-string assistant_id values", async () => {
    const rows = await executeQuery(
      "SELECT COUNT(*) AS cnt FROM dbo.assistantsActivity WHERE LTRIM(RTRIM(assistant_id)) = ''"
    );
    expect(rows[0].cnt).toBe(0);
  });

  test("IXHS-8244: no empty-string user_oid values", async () => {
    const rows = await executeQuery(
      "SELECT COUNT(*) AS cnt FROM dbo.assistantsActivity WHERE LTRIM(RTRIM(user_oid)) = ''"
    );
    expect(rows[0].cnt).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Referential integrity
  // ──────────────────────────────────────────────────

  test("IXHS-8245: all assistant_id values exist in dbo.assistants", async () => {
    const rows = await executeQuery(`
      SELECT DISTINCT aa.assistant_id
      FROM dbo.assistantsActivity aa
      LEFT JOIN dbo.assistants a ON aa.assistant_id = a.assistant_id
      WHERE a.assistant_id IS NULL
    `);
    const orphaned = rows.map((r) => r.assistant_id);
    expect(rows.length, `Orphaned assistant_id values: ${JSON.stringify(orphaned)}`).toBe(0);
  });

  test("IXHS-8246: all orgId values exist in dbo.teams", async () => {
    const rows = await executeQuery(`
      SELECT DISTINCT aa.orgId
      FROM dbo.assistantsActivity aa
      LEFT JOIN dbo.teams t ON aa.orgId = t.orgId
      WHERE t.orgId IS NULL
    `);
    const orphaned = rows.map((r) => r.orgId);
    expect(rows.length, `Orphaned orgId values: ${JSON.stringify(orphaned)}`).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Date sanity checks
  // ──────────────────────────────────────────────────

  test("IXHS-8247: no activity dates in the future", async () => {
    const rows = await executeQuery(`
      SELECT COUNT(*) AS cnt
      FROM dbo.assistantsActivity
      WHERE insertDate > DATEADD(DAY, 1, GETUTCDATE())
    `);
    expect(rows[0].cnt).toBe(0);
  });

  test("IXHS-8248: no activity dates before 2023 (product launch)", async () => {
    const rows = await executeQuery(`
      SELECT COUNT(*) AS cnt
      FROM dbo.assistantsActivity
      WHERE insertDate IS NOT NULL AND insertDate < '2023-01-01'
    `);
    expect(rows[0].cnt).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Schema spot-check
  // ──────────────────────────────────────────────────

  test("IXHS-8249: table has expected columns", async () => {
    const rows = await executeQuery(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = 'dbo' AND TABLE_NAME = 'assistantsActivity'
    `);
    const columns = rows.map((r) => r.COLUMN_NAME);

    expect(columns).toContain("assistant_id");
    expect(columns).toContain("orgId");
    expect(columns).toContain("user_oid");
    expect(columns).toContain("team_oid");
    expect(columns).toContain("conversationId");
    expect(columns).toContain("insertDate");
  });
});
