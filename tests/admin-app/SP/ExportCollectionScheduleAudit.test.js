/**
 * Data Validation Tests - dbo.ExportCollectionScheduleAudit
 *
 * Validates the schema and contents of the audit log written by the Admin Center
 * analytics export pipeline (see ADF pl_export_collections). Each scheduled export
 * in ExportCollectionSchedule emits one or more audit rows here on every run.
 *
 * Automation Story: IXHS-6436 (Feature IXHS-6412)
 *
 * Test Cases Covered:
 *   - IXHS-3936: ExportCollectionScheduleAudit contains all expected columns
 *   - IXHS-3938: Audit DestinationFileName covers every scheduled file
 */

const { test, expect } = require("@playwright/test");
const { executeQuery } = require("../../../StoredProcedures/SpCalls");

// Columns defined in dbo.ExportCollectionScheduleAudit.sql — the production audit schema.
const EXPECTED_AUDIT_COLUMNS = [
  "ExportCollectionScheduleAuditId",
  "ExportCollectionScheduleId",
  "DestinationFileName",
  "IsSuccessful",
  "LastRunTime",
  "count",
  "UpdateDate",
];

test.describe(
  "dbo.ExportCollectionScheduleAudit — Data Validation",
  { tag: ["@feature=admin-analytics-export", "@adminCenterRegression", "@IXHS-6436"] },
  () => {
    test(
      "IXHS-3936: ExportCollectionScheduleAudit contains all expected columns",
      { tag: ["@IXHS-3936"] },
      async () => {
        const rows = await executeQuery(
          "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = 'dbo' AND TABLE_NAME = 'ExportCollectionScheduleAudit'"
        );
        const actualColumns = rows.map((r) => r.COLUMN_NAME);
        console.log(`ExportCollectionScheduleAudit columns: ${actualColumns.join(", ")}`);

        expect(actualColumns.length, "Table must exist and expose columns").toBeGreaterThan(0);
        for (const col of EXPECTED_AUDIT_COLUMNS) {
          expect(actualColumns, `Expected column "${col}" to be present`).toContain(col);
        }
      }
    );

    test("IXHS-3938: Audit DestinationFileName covers every scheduled file", { tag: ["@IXHS-3938"] }, async () => {
      const scheduled = await executeQuery(
        "SELECT DISTINCT DestinationFileName FROM dbo.ExportCollectionSchedule WHERE IsActive = 1 AND DestinationFileName IS NOT NULL"
      );
      expect(scheduled.length, "At least one active export must be scheduled").toBeGreaterThan(0);

      const audited = await executeQuery(
        "SELECT DISTINCT DestinationFileName FROM dbo.ExportCollectionScheduleAudit WHERE DestinationFileName IS NOT NULL"
      );
      const auditedSet = new Set(audited.map((r) => r.DestinationFileName));
      console.log(`Scheduled files (${scheduled.length}): ${scheduled.map((r) => r.DestinationFileName).join(", ")}`);
      console.log(`Audited files (${auditedSet.size}): ${[...auditedSet].join(", ")}`);

      const missing = scheduled.map((r) => r.DestinationFileName).filter((name) => !auditedSet.has(name));
      expect(
        missing,
        `Every scheduled DestinationFileName should appear in the audit log. Missing: ${missing.join(", ")}`
      ).toEqual([]);
    });
  }
);
