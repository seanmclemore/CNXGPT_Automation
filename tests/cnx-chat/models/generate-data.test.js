//@ts-check
/**
 * @module Generate data
 *
 * This module tests the generate code using various assistants.
 * The test suite includes:
 * 1. **Setup**: Initializes a session and page components before each test.
 * 2. **Test Cases Covered**:
 * **Generate JSON Data** - Test Case HGPT-344
 * **Ask the app to generate SQL queries** - Test Case HGPT-298
 * **Generating Sample Customer Data** - test Case HGPT-400
 * **Generate tabular Data** - Test Case HGPT-399
 * **Generate web test Data** - Test Case HGPT-348
 * **Generate a product description** - Test Case HGPT-343
 * **Generate Data generation script** - Test Case HGPT-300
 * **** - Test Case HGPT-
 * @author Sumit Agrawal
 */

import { test } from "../../../fixtures/base.fixture";
import { join } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;

test.describe("Generate data", { tag: ["@feature=models", "@cnxchatRegression"], retries: 1 }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });

  assistants.forEach((assistant) => {
    // Test Case HGPT-298
    test(`Ask the app to generate SQL queries ${assistant}`, async ({ chatWindow, assert }, testInfo) => {
      console.log(`Retry attempt #${testInfo.retry} for ${assistant}`);
      const searchText =
        /SELECT \*\s+FROM inventory\s+ORDER BY price DESC\s+LIMIT 10;|SELECT product_name, price\s+FROM inventory\s+ORDER BY price DESC\s+LIMIT 10;/i;
      const code = "generate an SQL query to retrieve the top 10 most expensive products from an 'inventory' table.";
      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
      );
    });

    // Test Case HGPT-344
    test(
      `IXHS-344: Generate JSON Data ${assistant}`,
      { tag: ["@cnxchatSmoke", "@productionSmoke"] },
      async ({ chatWindow, assert }, testInfo) => {
        console.log(`Retry attempt #${testInfo.retry} for ${assistant}`);
        const searchText =
          /{\s+"userProfile":\s+{\s+"firstName":\s"\w+",\s+"lastName":\s"\w+",\s+"age":\s\d+,\s+"purchasedItems":\s\[|{\s+"firstName":\s"\w+",\s+"lastName":\s"\w+",\s+"age":\s\d+,\s+"purchasedItems":\s\[/i;
        const code =
          "JSON object representing a user profile, including fields for firstname, lastName, age, and a list of purchased items.";
        await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
          assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
        );
      }
    );

    // Test Case HGPT-400
    test(`Generating Sample Customer Data ${assistant}`, async ({ chatWindow, assert, page }, testInfo) => {
      console.log(`Retry attempt #${testInfo.retry} for ${assistant}`);
      const searchText = /Customer Information Dataset|customer information|Download/i;
      const code =
        "generate a dataset with 100 entries of customer information, including name, age,email, address, and purchase history and provide download link too";
      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
      );

      const downloadPromise = page.waitForEvent("download");
      await page.locator('p.mb-2.whitespace-pre-wrap > a[target="_blank"]').first().click();
      const download = await downloadPromise;
      await download.saveAs("test-results/" + download.suggestedFilename());
    });

    // Test Case HGPT-399
    test(`Generate tabular Data ${assistant}`, async ({ chatWindow, assert }, testInfo) => {
      console.log(`Retry attempt #${testInfo.retry} for ${assistant}`);
      const searchText = /Month|Projected Sales|Growth Rate/i;
      const code =
        "generate a table of monthly sales forecasts for the next year for a retail store, including columns for month, projected sales, and growth rate.";
      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
      );
    });

    // Test Case HGPT-348
    test(`Generate web test Data ${assistant}`, async ({ chatWindow, assert }, testInfo) => {
      console.log(`Retry attempt #${testInfo.retry} for ${assistant}`);
      const searchText = /User ID|Username|Password|Profile Picture URL/i;
      const code =
        "Create synthetic user data to test a web application, including fields for user ID, username, password, and profile picture URL";
      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
      );
    });

    // Test Case HGPT-343
    test(`Generate a product description ${assistant}`, async ({ chatWindow, assert }, testInfo) => {
      console.log(`Retry attempt #${testInfo.retry} for ${assistant}`);
      const searchText = /Heart Rate Monitoring|Built-in GPS|Long Battery Life|Sleep Tracking|smartwatch/i;
      const code =
        "generate a product description for a new smartwatch that includes features like heart rate monitoring, GPS, and long battery life.";
      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
      );
    });

    // Test Case HGPT-300
    test(`Generate Data generation script ${assistant}`, async ({ chatWindow, assert }, testInfo) => {
      console.log(`Retry attempt #${testInfo.retry} for ${assistant}`);
      const searchText = /import pandas as pd|dataset|from faker import Faker|fake = Faker\(\)/i;
      const code =
        "Write a Python script that generates a dataset of 100 random user profiles with fields for name, age, email, and registration date.";
      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
      );
    });
  });
});
