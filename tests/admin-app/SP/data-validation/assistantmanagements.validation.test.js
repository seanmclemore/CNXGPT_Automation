/**
 * Data Validation Tests — dbo.assistantmanagements
 *
 * Validates data quality in the assistantmanagements table:
 *  - Table is populated and queryable
 *  - Critical columns have no NULL values
 *  - No duplicate records on composite key (assistant_id + teams_oid)
 *  - Data format consistency
 *  - Referential integrity with dbo.assistants and dbo.teams
 */

const { test, expect } = require("@playwright/test");
const { executeQuery } = require("../../../../StoredProcedures/SpCalls");

test.describe("dbo.assistantmanagements — Data Validation", () => {
  test("IXHS-8215: table has records", { tag: ["@admin-release-2.0-smoke", "@admincenter-release-2.0"] }, async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.assistantmanagements");
    expect(rows[0].cnt).toBeGreaterThan(0);
  });

  // ──────────────────────────────────────────────────
  //  NULL checks on critical columns
  // ──────────────────────────────────────────────────

  test(
    "IXHS-8216: no NULL assistant_id values",
    { tag: ["@admin-release-2.0-smoke", "@admincenter-release-2.0"] },
    async () => {
      const rows = await executeQuery(
        "SELECT COUNT(*) AS cnt FROM dbo.assistantmanagements WHERE assistant_id IS NULL"
      );
      expect(rows[0].cnt).toBe(0);
    }
  );

  test("IXHS-8217: no NULL orgId values", { tag: ["@admincenter-release-2.0"] }, async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.assistantmanagements WHERE orgId IS NULL");
    expect(rows[0].cnt).toBe(0);
  });

  test("IXHS-8218: no NULL teams_oid values", { tag: ["@admincenter-release-2.0"] }, async () => {
    const rows = await executeQuery(
      "SELECT COUNT(*) AS cnt FROM dbo.assistantmanagements WHERE teams_oid IS NULL OR teams_oid = ''"
    );
    expect(rows[0].cnt).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Duplicate checks
  // ──────────────────────────────────────────────────

  test(
    "IXHS-8219: no duplicate assistant_id + teams_oid combinations",
    { tag: ["@admin-release-2.0-smoke", "@admincenter-release-2.0"] },
    async () => {
      const rows = await executeQuery(`
      SELECT assistant_id, teams_oid, COUNT(*) AS cnt
      FROM dbo.assistantmanagements
      GROUP BY assistant_id, teams_oid
      HAVING COUNT(*) > 1
    `);
      expect(rows.length).toBe(0);
    }
  );

  // ──────────────────────────────────────────────────
  //  Data format / consistency
  // ──────────────────────────────────────────────────

  test("IXHS-8220: orgId values are valid UUID format", { tag: ["@admincenter-release-2.0"] }, async () => {
    const rows = await executeQuery(`
      SELECT TOP 10 orgId FROM dbo.assistantmanagements WHERE orgId IS NOT NULL
    `);
    expect(rows.length).toBeGreaterThan(0);

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    for (const row of rows) {
      expect(row.orgId).toMatch(uuidRegex);
    }
  });

  test("IXHS-8221: no empty-string assistant_id values", { tag: ["@admincenter-release-2.0"] }, async () => {
    const rows = await executeQuery(
      "SELECT COUNT(*) AS cnt FROM dbo.assistantmanagements WHERE LTRIM(RTRIM(assistant_id)) = ''"
    );
    expect(rows[0].cnt).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Referential integrity
  // ──────────────────────────────────────────────────

  test(
    "IXHS-8222: all assistant_id values exist in dbo.assistants",
    { tag: ["@admincenter-release-2.0"] },
    async () => {
      const rows = await executeQuery(`
      SELECT DISTINCT am.assistant_id
      FROM dbo.assistantmanagements am
      LEFT JOIN dbo.assistants a ON am.assistant_id = a.assistant_id
      WHERE a.assistant_id IS NULL
    `);
      const orphaned = rows.map((r) => r.assistant_id);
      expect(rows.length, `Orphaned assistant_id values: ${JSON.stringify(orphaned)}`).toBe(0);
    }
  );

  test("IXHS-8223: all teams_oid values exist in dbo.teams", { tag: ["@admincenter-release-2.0"] }, async () => {
    const rows = await executeQuery(`
      SELECT DISTINCT am.teams_oid
      FROM dbo.assistantmanagements am
      LEFT JOIN dbo.teams t ON am.teams_oid = t.oid
      WHERE t.oid IS NULL
    `);
    const orphaned = rows.map((r) => r.teams_oid);
    expect(rows.length, `Orphaned teams_oid values: ${JSON.stringify(orphaned)}`).toBe(0);
  });

  test("IXHS-8224: all orgId values exist in dbo.teams", { tag: ["@admincenter-release-2.0"] }, async () => {
    const rows = await executeQuery(`
      SELECT DISTINCT am.orgId
      FROM dbo.assistantmanagements am
      LEFT JOIN dbo.teams t ON am.orgId = t.orgId
      WHERE t.orgId IS NULL
    `);
    const orphaned = rows.map((r) => r.orgId);
    expect(rows.length, `Orphaned orgId values: ${JSON.stringify(orphaned)}`).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Schema spot-check
  // ──────────────────────────────────────────────────

  test("IXHS-8225: table has expected columns", { tag: ["@admincenter-release-2.0"] }, async () => {
    const rows = await executeQuery(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = 'dbo' AND TABLE_NAME = 'assistantmanagements'
    `);
    const columns = rows.map((r) => r.COLUMN_NAME);

    expect(columns).toContain("assistant_id");
    expect(columns).toContain("orgId");
    expect(columns).toContain("teams_oid");
  });
});
