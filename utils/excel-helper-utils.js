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

module.exports = {
  DownloadUtils: { save: saveDownload, ensureDir, clearDir },
  ExcelUtils: { read: readExcel, serialToDate, transformRows },
  SUPER_ADMIN_CELL_MAP,
  ORG_ADMIN_CELL_MAP,
};
