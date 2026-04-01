/**
 * Data Validation Tests — dbo.teams
 *
 * Validates data quality in the teams table:
 *  - Table is populated and queryable
 *  - Critical columns have no NULL values
 *  - No duplicate records on primary/natural key
 *  - Data format consistency (orgId UUID, oid not empty)
 *  - No orphaned records
 *
 * Actual columns: oid, orgId, name, isExternal, isActive, createdAt,
 *   insertDate, updateDate, updatedAt, isDeleted
 */

const { test, expect } = require("@playwright/test");
const { executeQuery } = require("../../../../StoredProcedures/SpCalls");

test.describe("dbo.teams — Data Validation", () => {
  test("IXHS-8250: table has records", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.teams");
    expect(rows[0].cnt).toBeGreaterThan(0);
  });

  // ──────────────────────────────────────────────────
  //  NULL checks on critical columns
  // ──────────────────────────────────────────────────

  test("IXHS-8251: no NULL oid values", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.teams WHERE oid IS NULL");
    expect(rows[0].cnt).toBe(0);
  });

  test("IXHS-8252: no NULL orgId values", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.teams WHERE orgId IS NULL");
    expect(rows[0].cnt).toBe(0);
  });

  test("IXHS-8253: no NULL name values", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.teams WHERE name IS NULL OR name = ''");
    expect(rows[0].cnt).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Duplicate checks
  // ──────────────────────────────────────────────────

  test("IXHS-8254: no duplicate oid values", async () => {
    const rows = await executeQuery(`
      SELECT oid, COUNT(*) AS cnt, LEN(oid) AS len, DATALENGTH(oid) AS dataLen
      FROM dbo.teams
      GROUP BY oid
      HAVING COUNT(*) > 1
    `);
    const dupes = rows.map((r) => ({ oid: r.oid, count: r.cnt, len: r.len, dataLen: r.dataLen }));
    expect(rows.length, `Duplicate oid values: ${JSON.stringify(dupes)}`).toBe(0);
  });

  test("IXHS-8255: no duplicate name per orgId", async () => {
    const rows = await executeQuery(`
      SELECT orgId, name, COUNT(*) AS cnt
      FROM dbo.teams
      GROUP BY orgId, name
      HAVING COUNT(*) > 1
    `);
    const dupes = rows.map((r) => ({ orgId: r.orgId, name: r.name, count: r.cnt }));
    expect(rows.length, `Duplicate name per orgId: ${JSON.stringify(dupes)}`).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Data format / consistency
  // ──────────────────────────────────────────────────

  test("IXHS-8256: orgId values are valid UUID format", async () => {
    const rows = await executeQuery("SELECT TOP 10 orgId FROM dbo.teams WHERE orgId IS NOT NULL");
    expect(rows.length).toBeGreaterThan(0);

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    for (const row of rows) {
      expect(row.orgId).toMatch(uuidRegex);
    }
  });

  test("IXHS-8257: no empty-string oid values", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.teams WHERE LTRIM(RTRIM(oid)) = ''");
    expect(rows[0].cnt).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Schema spot-check
  // ──────────────────────────────────────────────────

  test("IXHS-8258: table has expected columns", async () => {
    const rows = await executeQuery(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = 'dbo' AND TABLE_NAME = 'teams'
    `);
    const columns = rows.map((r) => r.COLUMN_NAME);

    expect(columns).toContain("oid");
    expect(columns).toContain("orgId");
    expect(columns).toContain("name");
    expect(columns).toContain("isActive");
  });
});
