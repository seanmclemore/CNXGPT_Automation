/**
 * Feature Grouped Report Generator
 *
 * This script processes test files in the specified directory, extracts feature tags and test names,
 * counts the tests associated with each feature, and generates an HTML report with this information.
 * It handles all test files with the extension ".test.js" and supports recursive directory processing.
 *
 * @author Sean McLemore
 */
const fs = require("fs");
const path = require("path");

// Define the root directory for test files
const rootDir = "./tests";

// Regex patterns
const featureRegex = /@feature=([a-zA-Z0-9_-]+)/g; // Match @feature=tag
const testRegex = /(?:it|test)\s*\(\s*['"`](.*?)['"`]/g; // Match test names

const featureGroups = {};

/**
 * Extracts feature tags and test names from a test file.
 *
 * @param {string} file - Path to the test file.
 * @returns {Object} - An object containing an array of feature tags and test names.
 */
function extractTestInfo(file) {
  const testContent = fs.readFileSync(file, "utf-8");
  const testNames = [];
  const featureTags = new Set();

  let match;

  // Extract all @feature tags
  while ((match = featureRegex.exec(testContent)) !== null) {
    featureTags.add(match[1]);
  }

  // Extract all test names
  while ((match = testRegex.exec(testContent)) !== null) {
    testNames.push(match[1]);
  }

  return { featureTags: Array.from(featureTags), testNames };
}

/**
 * Processes all files in a directory and its subdirectories, extracting feature tags and test names.
 *
 * @param {string} dir - Path to the directory.
 */
function processDirectory(dir) {
  const files = fs.readdirSync(dir);

  files.forEach((file) => {
    const fullPath = path.join(dir, file);

    if (fs.statSync(fullPath).isDirectory()) {
      processDirectory(fullPath); // Recurse into subdirectories
    } else if (fullPath.endsWith(".test.js")) {
      console.log(`Processing file: ${fullPath}`);
      const { featureTags, testNames } = extractTestInfo(fullPath);

      featureTags.forEach((feature) => {
        if (!featureGroups[feature]) {
          featureGroups[feature] = { count: 0, tests: [] };
        }

        // Add test names to the feature group
        testNames.forEach((test) => {
          if (!featureGroups[feature].tests.includes(test)) {
            featureGroups[feature].tests.push(test);
            featureGroups[feature].count++;
          }
        });
      });
    }
  });
}

/**
 * Generates an HTML report summarizing the grouped features and test counts.
 * The report includes a total test count and lists all test names associated with each feature.
 */
function generateReport() {
  const reportPath = "./html-report/feature-grouped-report.html";

  console.log("Generating report...");

  // Calculate total test count
  const totalTestCount = Object.values(featureGroups).reduce((sum, group) => sum + group.count, 0);

  const reportContent = `
    <html>
    <head>
      <title>Feature Grouped Report</title>
    </head>
    <body>
      <h1>Feature Grouped Report</h1>
      <table border="1">
        <thead>
          <tr>
            <th>Feature</th>
            <th>Test Count</th>
            <th>Test Names</th>
          </tr>
        </thead>
        <tbody>
          ${Object.entries(featureGroups)
            .map(
              ([feature, { count, tests }]) => `
            <tr>
              <td>${feature}</td>
              <td>${count}</td>
              <td>${tests.join("<br>")}</td>
            </tr>
          `
            )
            .join("")}
          <tr>
            <td><strong>Total</strong></td>
            <td><strong>${totalTestCount}</strong></td>
            <td></td>
          </tr>
        </tbody>
      </table>
    </body>
    </html>
  `;

  // Write the report to an HTML file
  try {
    fs.writeFileSync(reportPath, reportContent, "utf-8");
    console.log(`Feature Grouped Report saved to ${reportPath}`);
  } catch (error) {
    console.error("Error writing report file:", error);
  }
}

// Main function to process the root directory and generate the report
function main() {
  try {
    console.log("Starting test file processing...");
    processDirectory(rootDir);
    console.log("Test file processing completed.");
    generateReport();
  } catch (error) {
    console.error("Error during processing:", error);
  }
}

// Execute the script
main();
