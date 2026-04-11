const fs = require("fs");
const path = require("path");
const ExcelJS = require("exceljs");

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
async function readExcel(filePath) {
  const JSZip = require("jszip");
  const buf = fs.readFileSync(filePath);
  const zip = await JSZip.loadAsync(buf);

  // Strip namespace prefixes (e.g. x:workbook -> workbook) so exceljs can parse
  for (const name of Object.keys(zip.files)) {
    if (name.endsWith(".xml") || name.endsWith(".rels")) {
      const content = await zip.file(name).async("string");
      const fixed = content.replace(/<(\/?)([a-zA-Z][a-zA-Z0-9]*):([a-zA-Z])/g, "<$1$3");
      zip.file(name, fixed);
    }
  }

  const fixedBuf = await zip.generateAsync({ type: "nodebuffer" });
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(fixedBuf);
  const worksheet = workbook.worksheets[0];
  const rows = [];

  worksheet.eachRow((row) => {
    const rowData = {};
    row.eachCell((cell, colNumber) => {
      const key = `__EMPTY${colNumber > 1 ? `_${colNumber - 1}` : ""}`;
      rowData[key] = cell.value instanceof Date ? cell.value : cell.text || cell.value;
    });
    rows.push(rowData);
  });

  return rows;
}

function formatDateValue(value) {
  if (typeof value === "number") {
    const date = new Date(Date.UTC(1899, 11, 30) + value * 86400000);
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, "0");
    const d = String(date.getUTCDate()).padStart(2, "0");
    const H = String(date.getUTCHours()).padStart(2, "0");
    const M = String(date.getUTCMinutes()).padStart(2, "0");
    return `${y}-${m}-${d} ${H}:${M}`;
  }
  if (typeof value === "string") {
    // Handle ISO date strings like "2025-10-30T14:52:01.602Z"
    const isoMatch = value.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/);
    if (isoMatch) {
      const date = new Date(value);
      const y = date.getUTCFullYear();
      const m = String(date.getUTCMonth() + 1).padStart(2, "0");
      const d = String(date.getUTCDate()).padStart(2, "0");
      const H = String(date.getUTCHours()).padStart(2, "0");
      const M = String(date.getUTCMinutes()).padStart(2, "0");
      return `${y}-${m}-${d} ${H}:${M}`;
    }
    // Handle date strings like "M/D/YY H:MM" or "M/D/YY HH:MM"
    const match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})\s+(\d{1,2}):(\d{2})$/);
    if (match) {
      const [, month, day, , hours, minutes] = match;
      let year = match[3];
      if (year.length === 2) {
        year = (parseInt(year, 10) >= 50 ? "19" : "20") + year;
      }
      return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")} ${hours.padStart(2, "0")}:${minutes}`;
    }
  }
  if (value instanceof Date) {
    const y = value.getUTCFullYear();
    const m = String(value.getUTCMonth() + 1).padStart(2, "0");
    const d = String(value.getUTCDate()).padStart(2, "0");
    const H = String(value.getUTCHours()).padStart(2, "0");
    const M = String(value.getUTCMinutes()).padStart(2, "0");
    return `${y}-${m}-${d} ${H}:${M}`;
  }
  return String(value);
}

function transformRows(excelData) {
  if (!Array.isArray(excelData) || !excelData.length) {
    return [];
  }

  // Find the actual header row (row containing "Email") to skip title rows
  const headerIdx = excelData.findIndex((row) =>
    Object.values(row).some((v) => String(v).trim().toLowerCase() === "email")
  );
  if (headerIdx === -1) {
    return [];
  }

  const headerRow = excelData[headerIdx];
  const columnNames = Object.values(headerRow).map((v) => String(v).trim());

  return excelData.slice(headerIdx + 1).map((row) => {
    const transformedRow = {};
    Object.keys(row).forEach((key, idx) => {
      if (idx >= columnNames.length || !columnNames[idx]) {
        return;
      }
      let value = row[key] ?? "";
      if (columnNames[idx].toLowerCase().includes("created")) {
        value = formatDateValue(value);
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

function isDateWithinTolerance(a, b, toleranceMs) {
  const toMs = (v) => {
    const iso = v.replace(" ", "T");
    return Date.parse(iso.length === 16 ? iso + ":00" : iso);
  };
  const dateA = toMs(a);
  const dateB = toMs(b);
  if (isNaN(dateA) || isNaN(dateB)) {
    return false;
  }
  return Math.abs(dateA - dateB) <= toleranceMs;
}

async function compareTableWithExcel({ pageObj, exportBtnLocator, page, assert, cellMap, tableIndex = 0 }) {
  const utils = require("./excel-helper-utils");

  const uiRows = await utils.getAllRowsFromUI(pageObj, tableIndex, cellMap);

  const [download] = await Promise.all([page.waitForEvent("download"), exportBtnLocator.click()]);

  const filePath = await utils.DownloadUtils.save(download);
  await assert.assertIsTruthy(fs.existsSync(filePath), "Export file exists");

  const excelDataRaw = await utils.ExcelUtils.read(filePath);
  const excelData = utils.ExcelUtils.transformRows(excelDataRaw);

  for (let i = 0; i < uiRows.length; i++) {
    const uiRow = uiRows[i];
    const excelRow = excelData[i];

    for (const key in cellMap) {
      const uiValue = normalize(uiRow[key]);
      const excelValue = normalize(excelRow[key]);

      if (uiValue !== excelValue && !isDateWithinTolerance(uiValue, excelValue, 120000)) {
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
  DownloadUtils: { save: saveDownload, ensureDir, clearDir, path: (filename) => path.join(DOWNLOAD_DIR, filename) },
  ExcelUtils: { read: readExcel, transformRows },
  SUPER_ADMIN_CELL_MAP,
  ORG_ADMIN_CELL_MAP,
};
