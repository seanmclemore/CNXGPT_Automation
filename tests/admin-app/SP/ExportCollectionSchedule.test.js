/**
 * Data Validation Tests - dbo.ExportCollectionSchedule
 *
 * Validates the schema and contents of the ExportCollectionSchedule table that
 * drives the Admin Center analytics export pipeline (see ADF pl_export_collections).
 *
 * Automation Story: IXHS-6436 (Feature IXHS-6412)
 *
 * Test Cases Covered:
 *   - IXHS-3937: ExportCollectionSchedule contains all expected columns
 *   - IXHS-3939: DestinationFileName is populated (non-null) for every row
 */

const { test, expect } = require("@playwright/test");
const { executeQuery } = require("../../../StoredProcedures/SpCalls");

// Columns defined in dbo.ExportCollectionSchedule.sql — the production table schema.
const EXPECTED_SCHEDULE_COLUMNS = [
  "ExportCollectionScheduleId",
  "CollectionName",
  "DescriptionOfData",
  "RunSchedule",
  "DestinationBlobContainer",
  "DestinationFileName",
  "Source",
  "DestinationType",
  "ExportType",
  "IsActive",
  "IsSuccessful",
  "LastRunTime",
  "UpdateDate",
];

test.describe(
  "dbo.ExportCollectionSchedule — Data Validation",
  { tag: ["@feature=admin-analytics-export", "@adminCenterRegression", "@IXHS-6436"] },
  () => {
    test("IXHS-3937: ExportCollectionSchedule contains all expected columns", { tag: ["@IXHS-3937"] }, async () => {
      const rows = await executeQuery(
        "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = 'dbo' AND TABLE_NAME = 'ExportCollectionSchedule'"
      );
      const actualColumns = rows.map((r) => r.COLUMN_NAME);
      console.log(`ExportCollectionSchedule columns: ${actualColumns.join(", ")}`);

      expect(actualColumns.length, "Table must exist and expose columns").toBeGreaterThan(0);
      for (const col of EXPECTED_SCHEDULE_COLUMNS) {
        expect(actualColumns, `Expected column "${col}" to be present`).toContain(col);
      }
    });

    test(
      "IXHS-3939: ExportCollectionSchedule.DestinationFileName is populated for all rows",
      { tag: ["@IXHS-3939"] },
      async () => {
        const total = await executeQuery("SELECT COUNT(*) AS cnt FROM dbo.ExportCollectionSchedule");
        expect(total[0].cnt, "Table should have at least one scheduled export").toBeGreaterThan(0);

        const missing = await executeQuery(
          "SELECT COUNT(*) AS cnt FROM dbo.ExportCollectionSchedule WHERE DestinationFileName IS NULL OR LTRIM(RTRIM(DestinationFileName)) = ''"
        );
        expect(missing[0].cnt, "No row should have a missing DestinationFileName").toBe(0);

        const distinctFiles = await executeQuery(
          "SELECT DISTINCT DestinationFileName FROM dbo.ExportCollectionSchedule ORDER BY DestinationFileName"
        );
        console.log(
          `Distinct DestinationFileName values (${distinctFiles.length}): ${distinctFiles.map((r) => r.DestinationFileName).join(", ")}`
        );
      }
    );
  }
);
