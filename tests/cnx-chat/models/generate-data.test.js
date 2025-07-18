//@ts-check
/**
 * @module Generate data
 *
 * This module tests the generate code using various assistants.
 * The test suite includes:
 * 1. **Setup**: Initializes a session and page components before each test.
 * 2. **Test Cases Covered**:
 * - **Generate description for the image**: - Test Case HGPT-347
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
import { join, resolve } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;

test.describe("Generate data", { tag: ["@feature=models", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });

  assistants.forEach((assistant) => {
    // Test Case HGPT-347
    test(`Generate description for the image ${assistant}`, async ({
      chatWindow,
      prompt,
      page,
      assert,
      assistantLibrary,
    }) => {
      console.log("Running test for:", assistant);
      const filePath = resolve(__dirname, "../../../test-data/naturephoto.jpg");
      const code = "Generate description for this image";
      const searchText = /nature|sunset|mountain|breathtaking mountain|stunning landscape/i;

      await assistantLibrary.selectAssistantFromLibrary(assistant);
      await chatWindow.uploadFileOnChat(filePath);
      await page.waitForTimeout(3000);
      await prompt.enterTextInTextarea(code);
      await page.waitForTimeout(20000);
      const actualText = await chatWindow.getAnyContentFromChatResponse(assistant, searchText);
      assert.assertMatchesRegex(actualText, searchText, `Search text doesn't match for ${assistant}`);
    });

    // Test Case HGPT-298
    test(`Ask the app to generate SQL queries ${assistant}`, async ({ chatWindow, assert }) => {
      console.log("Running test for:", assistant);
      const searchText =
        /SELECT \*\s+FROM inventory\s+ORDER BY price DESC\s+LIMIT 10;|SELECT product_name, price\s+FROM inventory\s+ORDER BY price DESC\s+LIMIT 10;/i;
      const code = "generate an SQL query to retrieve the top 10 most expensive products from an 'inventory' table.";
      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
      );
    });

    // Test Case HGPT-344
    test(
      `Generate JSON Data ${assistant}`,
      { tag: ["@cnxchatSmoke", "@productionSmoke"] },
      async ({ chatWindow, assert }) => {
        console.log("Running test for:", assistant);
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
    test(`Generating Sample Customer Data ${assistant}`, async ({ chatWindow, assert, page }) => {
      console.log("Running test for:", assistant);
      const searchText = /Customer Information Dataset|customer information|Download Customer Data CSV/i;
      const code =
        "generate a dataset with 100 entries of customer information, including name, age,email, address, and purchase history and provide download link too";
      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
      );

      await page.waitForTimeout(5000);
      assert.assertElementVisible(
        page.locator(".text-message .markdown a").nth(0),
        `Search text doesn't match for ${assistant}`
      );

      const downloadPromise = page.waitForEvent("download");
      await page.locator(".text-message .markdown a").nth(0).click({ timeout: 5000 });
      const download = await downloadPromise;
      await download.saveAs("test-results/" + download.suggestedFilename());
    });

    // Test Case HGPT-399
    test(`Generate tabular Data ${assistant}`, async ({ chatWindow, assert }) => {
      console.log("Running test for:", assistant);
      const searchText = /Month|Projected Sales|Growth Rate/i;
      const code =
        "generate a table of monthly sales forecasts for the next year for a retail store, including columns for month, projected sales, and growth rate.";
      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
      );
    });

    // Test Case HGPT-348
    test(`Generate web test Data ${assistant}`, async ({ chatWindow, assert }) => {
      console.log("Running test for:", assistant);
      const searchText = /User ID|Username|Password|Profile Picture URL/i;
      const code =
        "Create synthetic user data to test a web application, including fields for user ID, username, password, and profile picture URL";
      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
      );
    });

    // Test Case HGPT-343
    test(`Generate a product description ${assistant}`, async ({ chatWindow, assert }) => {
      console.log("Running test for:", assistant);
      const searchText = /Heart Rate Monitoring|Built-in GPS|Long Battery Life|Sleep Tracking|smartwatch/i;
      const code =
        "generate a product description for a new smartwatch that includes features like heart rate monitoring, GPS, and long battery life.";
      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
      );
    });

    // Test Case HGPT-300
    test(`Generate Data generation script ${assistant}`, async ({ chatWindow, assert }) => {
      console.log("Running test for:", assistant);
      const searchText = /import pandas as pd|from faker import Faker|fake = Faker\(\)/i;
      const code =
        "Write a Python script that generates a dataset of 100 random user profiles with fields for name, age, email, and registration date.";
      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
      );
    });
  });
});
