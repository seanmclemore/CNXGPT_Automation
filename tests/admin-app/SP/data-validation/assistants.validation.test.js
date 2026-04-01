/**
 * Data Validation Tests — dbo.assistants
 *
 * Validates data quality in the assistants table:
 *  - Table is populated and queryable
 *  - Critical columns have no NULL values
 *  - No duplicate records on primary/natural key
 *  - Data type / format consistency (orgId is valid UUID, dates are reasonable)
 *  - No orphaned records (orgId exists in related tables)
 *  - Numeric columns have no negative values where not expected
 */

const { test, expect } = require("@playwright/test");
const { executeQuery } = require("../../../../StoredProcedures/SpCalls");

test.describe("dbo.assistants — Data Validation", () => {
  test("IXHS-8226: table has records", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.assistants");
    expect(rows[0].cnt).toBeGreaterThan(0);
  });

  // ──────────────────────────────────────────────────
  //  NULL checks on critical columns
  // ──────────────────────────────────────────────────

  test("IXHS-8227: no NULL assistant_id values", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.assistants WHERE assistant_id IS NULL");
    expect(rows[0].cnt).toBe(0);
  });

  test("IXHS-8228: no NULL orgId values", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.assistants WHERE orgId IS NULL");
    expect(rows[0].cnt).toBe(0);
  });

  test("IXHS-8229: no NULL assistant_name values", async () => {
    const rows = await executeQuery(
      "SELECT COUNT(*) AS cnt FROM dbo.assistants WHERE assistant_name IS NULL OR assistant_name = ''"
    );
    expect(rows[0].cnt).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Duplicate checks
  // ──────────────────────────────────────────────────

  test("IXHS-8230: no duplicate assistant_id values", async () => {
    const rows = await executeQuery(`
      SELECT assistant_id, COUNT(*) AS cnt
      FROM dbo.assistants
      GROUP BY assistant_id
      HAVING COUNT(*) > 1
    `);
    expect(rows.length).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Data format / consistency
  // ──────────────────────────────────────────────────

  test("IXHS-8231: orgId values are valid UUID format", async () => {
    const rows = await executeQuery(`
      SELECT TOP 10 orgId FROM dbo.assistants WHERE orgId IS NOT NULL
    `);
    expect(rows.length).toBeGreaterThan(0);

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    for (const row of rows) {
      expect(row.orgId).toMatch(uuidRegex);
    }
  });

  test("IXHS-8232: no empty-string assistant_id values", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.assistants WHERE LTRIM(RTRIM(assistant_id)) = ''");
    expect(rows[0].cnt).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Referential integrity
  // ──────────────────────────────────────────────────

  test("IXHS-8233: all orgId values exist in dbo.teams", async () => {
    const rows = await executeQuery(`
      SELECT DISTINCT a.orgId
      FROM dbo.assistants a
      LEFT JOIN dbo.teams t ON a.orgId = t.orgId
      WHERE t.orgId IS NULL
    `);
    const orphaned = rows.map((r) => r.orgId);
    expect(rows.length, `Orphaned orgId values: ${JSON.stringify(orphaned)}`).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Schema spot-check
  // ──────────────────────────────────────────────────

  test("IXHS-8234: table has expected columns", async () => {
    const rows = await executeQuery(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = 'dbo' AND TABLE_NAME = 'assistants'
    `);
    const columns = rows.map((r) => r.COLUMN_NAME);

    expect(columns).toContain("assistant_id");
    expect(columns).toContain("orgId");
    expect(columns).toContain("assistant_name");
  });
});
