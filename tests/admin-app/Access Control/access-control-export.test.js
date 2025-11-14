/**
 * @fileoverview
 * Test suite for verifying that the "Export to Excel" functionality
 * correctly exports Access Control data for both Super Admins and Org Admins.
 *
 * The test:
 * - Clicks the appropriate admin tab (Super or Org)
 * - Waits for the export button to be visible
 * - Downloads the exported Excel file
 * - Reads the first row from both the UI and the Excel
 * - Compares Email, Full Name, Status, and Created At fields
 *
 * Logging:
 * - Controlled via ADMIN_DEBUG environment variable
 * - Set ADMIN_DEBUG=true in your .env to enable detailed logging
 */
const fs = require("fs");
const { test } = require("../../../fixtures/admin-center.fixture");
const {
  DownloadUtils,
  ExcelUtils,
  SUPER_ADMIN_CELL_MAP,
  ORG_ADMIN_CELL_MAP,
} = require("../../../utils/excel-helper-utils");

/**
 * Gets the first row from a specified table.
 * @param {object} accessControlPage
 * @param {number} tableIndex
 * @returns {Promise<object>}
 */
async function getFirstRowFromUI(accessControlPage, tableIndex = 0) {
  await accessControlPage.page.waitForSelector("div.divTable", { state: "attached", timeout: 15000 });
  const table = accessControlPage.page.locator("div.divTable").nth(tableIndex);
  const firstRow = table.locator("div.divTableBody > div.divTableRow").first();
  await firstRow.waitFor({ state: "attached", timeout: 15000 });
  const cells = await firstRow.locator(":scope > div.divTableCell").all();
  const cellTexts = [];
  for (let i = 0; i < cells.length; i++) {
    await cells[i].waitFor({ state: "attached", timeout: 10000 });
    const text = (await cells[i].textContent())?.trim() || "";
    cellTexts.push(text);
    console.log(`Cell ${i} text: "${text}"`);
  }

  let rowData;
  if (tableIndex === 0) {
    rowData = {};
    for (const key in SUPER_ADMIN_CELL_MAP) {
      rowData[key] = cellTexts[SUPER_ADMIN_CELL_MAP[key]] || "";
    }
  } else {
    let statusText = "";
    try {
      const spanLocator = cells[ORG_ADMIN_CELL_MAP.Status]?.locator("span");
      if (spanLocator && (await spanLocator.count()) > 0) {
        statusText = (await spanLocator.first().textContent())?.trim() || "";
      } else {
        statusText = cellTexts[ORG_ADMIN_CELL_MAP.Status] || "";
      }
    } catch (e) {
      console.warn("Status span not found", e);
    }
    rowData = {};
    for (const key in ORG_ADMIN_CELL_MAP) {
      rowData[key] = key === "Status" ? statusText : cellTexts[ORG_ADMIN_CELL_MAP[key]] || "";
    }
  }

  console.log(`🔹 First row from tableIndex ${tableIndex}:`, rowData);
  return rowData;
}

/**
 * Runs the export test and compares UI and Excel data.
 */
async function testExportWithUI(adminType, accessControlPage, tabClickLocator, exportBtnLocator, page, assert) {
  const tableIndex = adminType === "Super Admin" ? 0 : 1;
  console.log(`Using table index: ${tableIndex}`);

  if (tabClickLocator) {
    await tabClickLocator.click();
    console.log("Switched to", adminType, "tab");
    await exportBtnLocator.waitFor({ state: "visible", timeout: 15000 });
    console.log("Export button visible for", adminType);
  }

  const firstRowUI = await getFirstRowFromUI(accessControlPage, tableIndex);
  const [download] = await Promise.all([page.waitForEvent("download"), exportBtnLocator.click()]);
  console.log("clicked on export");
  console.log(`Export button clicked via XPath for ${adminType}`);
  const filePath = await DownloadUtils.save(download);
  await assert.assertIsTruthy(fs.existsSync(filePath), adminType + " export file exists");
  const excelDataRaw = ExcelUtils.read(filePath);
  const excelData = ExcelUtils.transformRows(excelDataRaw);
  console.log("Transformed Excel JSON:", JSON.stringify(excelData, null, 2));
  if (!excelData.length) {
    throw new Error("❌ Excel file has no rows for " + adminType);
  }

  const firstRowExcel = excelData[0];
  const keysToCompare = ["Email", "Full Name", "Status", "Created At"];
  for (const key of keysToCompare) {
    const uiValue = (firstRowUI[key] || "").trim();
    const excelValue = (firstRowExcel[key] || "").toString().trim();
    console.log(`Comparing ${key}: UI="${uiValue}" | Excel="${excelValue}"`);
    await assert.assertIsTruthy(uiValue === excelValue, `${adminType} ${key} matches first row`);
  }

  console.log("✅", adminType, "first row matches between UI and Excel");
}

test.describe(
  "Access Control - Export Admins to Excel",
  { tag: ["@feature=adminCenter-Access-control", "@adminCenterRegression"] },
  () => {
    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
      DownloadUtils.ensureDir();
      DownloadUtils.clearDir();
      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterLeftPanel.navigateToMenuByTestId("access-control-nav-link");
      await adminCenterLoginPage.page.waitForSelector('div.pageTitle:text("Access Control")', { timeout: 15000 });
      console.log("On Access Control page, URL:", adminCenterLoginPage.page.url());
    });

    test(
      "Export Super Admins to Excel and verify first row",
      { tag: ["@adminCenterSmoke"] },
      async ({ page, assert, accessControlPage }) => {
        await testExportWithUI(
          "Super Admin",
          accessControlPage,
          null,
          accessControlPage.superAdminExportBtn,
          page,
          assert
        );
      }
    );

    test(
      "Export Org Admins to Excel and verify first row",
      { tag: ["@adminCenterSmoke"] },
      async ({ page, assert, accessControlPage }) => {
        await testExportWithUI(
          "Org Admin",
          accessControlPage,
          accessControlPage.orgAdminTab,
          accessControlPage.orgAdminExportBtn,
          page,
          assert
        );
      }
    );
  }
);
