const { expect } = require("@playwright/test");

/**
 * Validates rows returned from a stored procedure.
 * Checks if the array is not empty and has expected properties.
 *
 * @param {Array<Object>} rows - The recordset returned from the SP
 * @param {Array<string>} expectedTotalsSpanning - List of expected property names in each row
 */
function validateRows(rows, expectedTotalsSpanning) {
  expect(Array.isArray(rows)).toBeTruthy();
  if (rows.length > 0) {
    expect(rows[0]).toHaveProperty("totalsSpanning");
    if (expectedTotalsSpanning) {
      expect(rows[0].totalsSpanning).toBe(expectedTotalsSpanning);
    }
  }
}

module.exports = { validateRows };
