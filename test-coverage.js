const fs = require("fs");
const path = require("path");

const filterTag = process.argv[2] || null; // Command-line argument for filtering

// Regex patterns
const featureRegex = /@feature=([a-zA-Z0-9_-]+)/g; // Matches @feature=FeatureName
const testRegex = /(?:it|test)\s*\(\s*['"`](.*?)['"`],\s*{.*?tag:\s*\[(.*?)\]\s*\}/g; // Matches test("Test Name", { tag: ["@tag1", "@tag2"] })

const featureGroups = {};

/**
 * Extracts feature tags and test names with tag filtering.
 * @param {string} file - Path to the test file.
 * @returns {Object} - Feature tags and test names.
 */
function extractTestInfo(file) {
  const testContent = fs.readFileSync(file, "utf-8");
  const testNames = [];
  const featureTags = new Set();

  let match;

  // Extract feature tags
  while ((match = featureRegex.exec(testContent)) !== null) {
    featureTags.add(match[1]);
  }

  // Extract test cases and ensure proper association with tags
  while ((match = testRegex.exec(testContent)) !== null) {
    const tags = match[2].split(",").map((tag) => tag.trim().replace(/["']/g, "")); // Multiple tags inside the array

    // If filtering is applied, check if the test has the required tag
    if (!filterTag || tags.includes(filterTag)) {
      testNames.push(match[1]); // The test description
    }
  }

  return { featureTags: Array.from(featureTags), testNames };
}

/**
 * Processes test files recursively in a directory.
 * @param {string} dir - The root directory.
 */
function processDirectory(dir) {
  const files = fs.readdirSync(dir);

  files.forEach((file) => {
    const fullPath = path.join(dir, file);

    if (fs.statSync(fullPath).isDirectory()) {
      processDirectory(fullPath); // Recursively process subdirectories
    } else if (fullPath.endsWith(".test.js")) {
      const { featureTags, testNames } = extractTestInfo(fullPath);

      featureTags.forEach((feature) => {
        if (!featureGroups[feature]) {
          featureGroups[feature] = { count: 0 };
        }

        featureGroups[feature].count += testNames.length;
      });
    }
  });
}

/**
 * Generates a formatted report without the "Test Names" column, and hides unrelated features.
 */
function generateReport() {
  //console.log("\nFeature Grouped Report");
  console.log(`\nFeature Grouped Report ${filterTag ? `- ${filterTag}` : ""}`);
  console.log("---------------------------------");
  console.log("Feature                  Test Count");
  console.log("---------------------------------");

  const totalTestCount = Object.values(featureGroups).reduce((sum, group) => sum + group.count, 0);

  // Only include the features related to the filter tag, if any
  Object.entries(featureGroups).forEach(([feature, { count }]) => {
    if (filterTag && count > 0) {
      console.log(`${feature.padEnd(25)} ${String(count).padEnd(10)}`);
    } else if (!filterTag) {
      console.log(`${feature.padEnd(25)} ${String(count).padEnd(10)}`);
    }
  });

  console.log("---------------------------------");
  console.log(`Total                     ${String(totalTestCount).padEnd(10)}`);
}

// Run script
function main() {
  processDirectory("./tests"); // Update this if needed
  generateReport();
}

main();
