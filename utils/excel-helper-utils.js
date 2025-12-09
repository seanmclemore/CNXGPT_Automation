const fs = require("fs");
const path = require("path");
const XLSX = require("xlsx");

const DOWNLOAD_DIR = path.join(process.cwd(), "downloads");

// Cell index mappings
const SUPER_ADMIN_CELL_MAP = { Email: 1, "Full Name": 2, Status: 3, "Created At": 5 };
const ORG_ADMIN_CELL_MAP = { Email: 1, "Full Name": 2, Organization: 3, Status: 4, "Created At": 5 };

// Download utilities
async function saveDownload(download) {
  const filePath = path.join(DOWNLOAD_DIR, download.suggestedFilename());
  await download.saveAs(filePath);
  return filePath;
}

function ensureDir() {
  if (!fs.existsSync(DOWNLOAD_DIR)) {
    fs.mkdirSync(DOWNLOAD_DIR);
  }
}

function clearDir() {
  if (fs.existsSync(DOWNLOAD_DIR)) {
    fs.rmSync(DOWNLOAD_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(DOWNLOAD_DIR);
}

// Excel utilities
function readExcel(filePath) {
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  return XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
}

function serialToDate(serial) {
  if (typeof serial === "number") {
    const d = XLSX.SSF.parse_date_code(serial, { date1904: false });
    return `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")} ${String(d.H).padStart(2, "0")}:${String(d.M).padStart(2, "0")}`;
  }
  return serial.toString();
}

function transformRows(excelData) {
  if (!Array.isArray(excelData) || !excelData.length) {
    return [];
  }
  const headerRow = excelData[0];
  const columnNames = Object.values(headerRow).map((v) => v.trim());
  return excelData.slice(1).map((row) => {
    const transformedRow = {};
    Object.keys(row).forEach((key, idx) => {
      let value = row[key] ?? "";
      if (columnNames[idx].toLowerCase().includes("created") && typeof value === "number") {
        value = serialToDate(value);
      } else {
        value = value.toString().trim();
      }
      transformedRow[columnNames[idx]] = value;
    });
    return transformedRow;
  });
}

/**
 * Extracts ALL rows from a table using a cell map.
 * @param {object} pageObj - Page Object (accessControlPage, analyticsPage, etc)
 * @param {number} tableIndex - Which table to read (0 or 1)
 * @param cellMap
 * @returns {Promise<Array<object>>}
 */
// excel-helper-utils.js
async function getAllRowsFromUI(pageObj, tableIndex = 0, cellMap) {
  const page = pageObj.page;
  await page.waitForSelector("div.divTable", { state: "attached", timeout: 15000 });

  const table = page.locator("div.divTable").nth(tableIndex);
  const rows = table.locator("div.divTableBody > div.divTableRow");
  const rowCount = await rows.count();

  const results = [];

  for (let r = 0; r < rowCount; r++) {
    const row = rows.nth(r);
    const cells = await row.locator(":scope > div.divTableCell").all();
    const rowData = {};

    for (const key in cellMap) {
      const index = cellMap[key];
      rowData[key] = cells[index] ? (await cells[index].textContent())?.trim() || "" : "";
    }
    results.push(rowData);
  }

  return results;
}

async function compareTableWithExcel({ pageObj, exportBtnLocator, page, assert, cellMap, tableIndex = 0 }) {
  const utils = require("./excel-helper-utils");

  const uiRows = await utils.getAllRowsFromUI(pageObj, tableIndex, cellMap);

  const [download] = await Promise.all([page.waitForEvent("download"), exportBtnLocator.click()]);

  const filePath = await utils.DownloadUtils.save(download);
  await assert.assertIsTruthy(fs.existsSync(filePath), "Export file exists");

  const excelDataRaw = utils.ExcelUtils.read(filePath);
  const excelData = utils.ExcelUtils.transformRows(excelDataRaw);

  for (let i = 0; i < uiRows.length; i++) {
    const uiRow = uiRows[i];
    const excelRow = excelData[i];

    for (const key in cellMap) {
      const uiValue = normalize(uiRow[key]);
      const excelValue = normalize(excelRow[key]);

      if (uiValue !== excelValue) {
        console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        console.log(`❌ MISMATCH at Row ${i}, Column "${key}"`);
        console.log("UI value:     ", uiValue);
        console.log("Excel value:  ", excelValue);
        console.log("Full UI row:  ", JSON.stringify(uiRow, null, 2));
        console.log("Full XL row:  ", JSON.stringify(excelRow, null, 2));
        console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

        await assert.assertIsTruthy(false, `Row ${i} column ${key} mismatch`);
      }
    }
  }
}

function normalize(value) {
  if (!value) {
    return "";
  }
  return value.toString().replace(/,/g, "").trim();
}

module.exports = {
  getAllRowsFromUI,
  compareTableWithExcel,
  DownloadUtils: { save: saveDownload, ensureDir, clearDir },
  ExcelUtils: { read: readExcel, transformRows },
  SUPER_ADMIN_CELL_MAP,
  ORG_ADMIN_CELL_MAP,
};
