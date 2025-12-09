/**
 * @fileoverview
 * Test suite for verifying that the "Export to Excel" functionality
 * correctly exports Analytics data and matches the UI table.
 */

const { test } = require("../../../fixtures/admin-center.fixture");
const { DownloadUtils, compareTableWithExcel } = require("../../../utils/excel-helper-utils");

const ANALYTICS_CELL_MAP = {
  "Team (active)": 0,
  Users: 1,
  "Assistants (active)": 2,
  "Assistants (total)": 3,
  Conversations: 4,
  Messages: 5,
  Files: 6,
  Tokens: 7,
};

test.describe(
  "Analytics - Export Table to Excel",
  { tag: ["@feature=adminCenter-Analytics", "@adminCenterRegression"] },
  () => {
    test.beforeEach(async ({ analyticsPage, adminCenterLoginPage, adminCenterLeftPanel }) => {
      DownloadUtils.ensureDir();
      DownloadUtils.clearDir();

      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterLeftPanel.navigateToMenuByTestId("analytics-nav-link", "Analytics");

      await analyticsPage.page.waitForSelector('div.pageTitle:text("Analytics")', { timeout: 15000 });
      console.log("On Analytics page, URL:", analyticsPage.page.url());
    });

    test("IXHS-3705: Export Analytics table to Excel and verify all rows", async ({ page, assert, analyticsPage }) => {
      await compareTableWithExcel({
        pageObj: analyticsPage,
        exportBtnLocator: analyticsPage.teamSummaryExportBtn,
        page,
        assert,
        cellMap: ANALYTICS_CELL_MAP,
        tableIndex: 1,
      });
    });
  }
);
