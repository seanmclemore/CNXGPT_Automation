/**
 * @fileoverview
 * Test suite for verifying that the "Export to Excel" functionality
 * correctly exports Access Control data for both Super Admins and Org Admins.
 *
 * The test:
 * - Clicks the appropriate admin tab (Super or Org)
 * - Waits for the export button to be visible
 * - Downloads the exported Excel file
 * - Reads all rows from both the UI and the Excel
 * - Compares Email, Full Name, Status, and Created At fields
 *
 * Logging:
 * - Controlled via ADMIN_DEBUG environment variable
 * - Set ADMIN_DEBUG=true in your .env to enable detailed logging
 */
const { test } = require("../../../fixtures/admin-center.fixture");
const {
  DownloadUtils,
  SUPER_ADMIN_CELL_MAP,
  ORG_ADMIN_CELL_MAP,
  compareTableWithExcel,
} = require("../../../utils/excel-helper-utils");

test.describe(
  "Access Control - Export Admins to Excel",
  { tag: ["@feature=adminCenter-Access-control", "@adminCenterRegression"] },
  () => {
    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
      DownloadUtils.ensureDir();
      DownloadUtils.clearDir();
      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterLeftPanel.navigateToMenuByTestId("access-control-nav-link", "Access Control");
      await adminCenterLoginPage.page.waitForSelector('div.pageTitle:text("Access Control")', { timeout: 15000 });
      console.log("On Access Control page, URL:", adminCenterLoginPage.page.url());
    });

    test(
      "IXHS-3062: Export Super Admins to Excel and verify all rows",
      { tag: ["@adminCenterSmoke"] },
      async ({ page, assert, accessControlPage }) => {
        await compareTableWithExcel({
          pageObj: accessControlPage,
          exportBtnLocator: accessControlPage.superAdminExportBtn,
          page,
          assert,
          cellMap: SUPER_ADMIN_CELL_MAP,
          tableIndex: 0,
        });
      }
    );
    test(
      "IXHS-3063:Export Org Admins to Excel and verify all rows",
      { tag: ["@adminCenterSmoke"] },
      async ({ page, assert, accessControlPage }) => {
        await accessControlPage.orgAdminTab.click();
        await accessControlPage.orgAdminExportBtn.waitFor({ state: "visible", timeout: 15000 });
        await compareTableWithExcel({
          pageObj: accessControlPage,
          exportBtnLocator: accessControlPage.orgAdminExportBtn,
          page,
          assert,
          cellMap: ORG_ADMIN_CELL_MAP,
          tableIndex: 1,
        });
      }
    );
  }
);
