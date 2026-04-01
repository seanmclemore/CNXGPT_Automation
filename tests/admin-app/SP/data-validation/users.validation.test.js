/**
 * Data Validation Tests — dbo.users
 *
 * Validates data quality in the users table:
 *  - Table is populated and queryable
 *  - Critical columns have no NULL values
 *  - No duplicate records on primary/natural key
 *  - Data format consistency (orgId UUID, identifiers not empty)
 *  - Referential integrity with dbo.teams
 *  - Date columns are reasonable
 *
 * Actual columns: oid, orgId, name, username, email, emailVerified, provider,
 *   role, openidId, plugins, trialExpiresAt, refreshToken, createdAt, updatedAt,
 *   lastSignIn, region, insertDate, isDeleted, updateDate
 */

const { test, expect } = require("@playwright/test");
const { executeQuery } = require("../../../../StoredProcedures/SpCalls");

test.describe("dbo.users — Data Validation", () => {
  test("IXHS-8259: table has records", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.users");
    expect(rows[0].cnt).toBeGreaterThan(0);
  });

  // ──────────────────────────────────────────────────
  //  NULL checks on critical columns
  // ──────────────────────────────────────────────────

  test("IXHS-8260: no NULL oid values", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.users WHERE oid IS NULL");
    expect(rows[0].cnt).toBe(0);
  });

  test("IXHS-8261: no NULL orgId values", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.users WHERE orgId IS NULL");
    expect(rows[0].cnt).toBe(0);
  });

  test("IXHS-8262: no NULL username values", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.users WHERE username IS NULL OR username = ''");
    expect(rows[0].cnt).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Duplicate checks
  // ──────────────────────────────────────────────────

  test("IXHS-8263: no duplicate oid values", async () => {
    const rows = await executeQuery(`
      SELECT oid, COUNT(*) AS cnt
      FROM dbo.users
      GROUP BY oid
      HAVING COUNT(*) > 1
    `);
    expect(rows.length).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Data format / consistency
  // ──────────────────────────────────────────────────

  test("IXHS-8264: orgId values are valid UUID format", async () => {
    const rows = await executeQuery("SELECT TOP 10 orgId FROM dbo.users WHERE orgId IS NOT NULL");
    expect(rows.length).toBeGreaterThan(0);

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    for (const row of rows) {
      expect(row.orgId).toMatch(uuidRegex);
    }
  });

  test("IXHS-8265: no empty-string oid values", async () => {
    const rows = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.users WHERE LTRIM(RTRIM(oid)) = ''");
    expect(rows[0].cnt).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Referential integrity
  // ──────────────────────────────────────────────────

  test("IXHS-8266: no users belong to orgs that have no teams", async () => {
    const rows = await executeQuery(`
      SELECT DISTINCT u.orgId
      FROM dbo.users u
      LEFT JOIN dbo.teams t ON u.orgId = t.orgId
      WHERE t.orgId IS NULL
    `);
    const orphaned = rows.map((r) => r.orgId);
    expect(rows.length, `Orphaned orgId values: ${JSON.stringify(orphaned)}`).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Date sanity checks
  // ──────────────────────────────────────────────────

  test("IXHS-8267: no lastSignIn dates in the future", async () => {
    const rows = await executeQuery(`
      SELECT COUNT(*) AS cnt
      FROM dbo.users
      WHERE lastSignIn > DATEADD(DAY, 1, GETUTCDATE())
    `);
    expect(rows[0].cnt).toBe(0);
  });

  test("IXHS-8268: no createdAt dates before 2023 (product launch)", async () => {
    const rows = await executeQuery(`
      SELECT COUNT(*) AS cnt
      FROM dbo.users
      WHERE createdAt IS NOT NULL AND createdAt < '2023-01-01'
    `);
    expect(rows[0].cnt).toBe(0);
  });

  // ──────────────────────────────────────────────────
  //  Schema spot-check
  // ──────────────────────────────────────────────────

  test("IXHS-8269: table has expected columns", async () => {
    const rows = await executeQuery(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = 'dbo' AND TABLE_NAME = 'users'
    `);
    const columns = rows.map((r) => r.COLUMN_NAME);

    expect(columns).toContain("oid");
    expect(columns).toContain("orgId");
    expect(columns).toContain("username");
    expect(columns).toContain("email");
    expect(columns).toContain("lastSignIn");
  });
});
