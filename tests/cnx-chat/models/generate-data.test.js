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

import { test, expect } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { join, resolve } from "path";
import { readFileSync } from "fs";
import { PageFactory } from "../../../components/pageFactory";

const assistantsFilePath = join(
  __dirname,
  "../../../test-data/assistants.json"
);

const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;

test.describe("Generate data @regression", () => {
  let loginPage;
  let assert;
  let header;
  let prompt;
  let chatWindow;
  let page;
  let factory;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    factory = new PageFactory(page);
    header = factory.createComponent("header");
    prompt = factory.createComponent("prompt");
    loginPage = factory.createComponent("login");
    chatWindow = factory.createComponent("chatWindow");
    assert = new Assertions(page);
    // @ts-ignore
    await loginPage.navigateToLogin();
    // @ts-ignore
    await loginPage.tryClickSignInButton();
  });

  test.afterEach(async () => {
    await page.close();
  });

  assistants.forEach((assistant) => {
    test(`Generate description for the image ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const filePath = resolve(__dirname, "../../../test-data/naturephoto.jpg");
      const code = "Generate description for this image";
      console.log(filePath);
      const searchText =
        /nature|sunset|mountainous landscape|breathtaking mountain/i;
      await header.selectAssistant(assistant);
      await chatWindow.uploadFileOnChat(filePath);
      await page.waitForTimeout(3000);
      await prompt.enterTextInTextarea(code);
      await page.waitForTimeout(20000);
      const actualText = await chatWindow.getAnyContentFromChatResponse(
        assistant,
        searchText
      );
      assert.assertMatchesRegex(
        actualText,
        searchText,
        `Search text doesn't match for ${assistant}`
      );
    });
  });

  assistants.forEach((assistant) => {
    test(`Ask the app to generate SQL queries ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText =
        /SELECT \*\s+FROM inventory\s+ORDER BY price DESC\s+LIMIT 10;|SELECT product_name, price\s+FROM inventory\s+ORDER BY price DESC\s+LIMIT 10;/i;
      const code =
        "generate an SQL query to retrieve the top 10 most expensive products from an 'inventory' table.";
      await chatWindow.verifyChatResponse(
        assistant,
        code,
        searchText,
        (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `Search text doesn't match for ${assistant}`
          )
      );
    });
  });

  assistants.forEach((assistant) => {
    test(`Generate JSON Data ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText =
        /{\s+"userProfile":\s+{\s+"firstName":\s"\w+",\s+"lastName":\s"\w+",\s+"age":\s\d+,\s+"purchasedItems":\s\[|{\s+"firstName":\s"\w+",\s+"lastName":\s"\w+",\s+"age":\s\d+,\s+"purchasedItems":\s\[/i;
      const code =
        "JSON object representing a user profile, including fields for firstname, lastName, age, and a list of purchased items.";
      await chatWindow.verifyChatResponse(
        assistant,
        code,
        searchText,
        (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `Search text doesn't match for ${assistant}`
          )
      );
    });
  });

  assistants.forEach((assistant) => {
    test(`Generating Sample Customer Data ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText =
        /Customer Information Dataset|customer information|Download Customer Data CSV/i;
      const code =
        "generate a dataset with 100 entries of customer information, including name, age,email, address, and purchase history and provide download link too";
      await chatWindow.verifyChatResponse(
        assistant,
        code,
        searchText,
        (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `Search text doesn't match for ${assistant}`
          )
      );

      await page.waitForTimeout(5000);
      expect(page.locator(".text-message .markdown a").nth(0)).toBeVisible({
        timeout: 30000,
      });
      // Start waiting for download before clicking. Note no await.
      const downloadPromise = page.waitForEvent("download");
      await page
        .locator(".text-message .markdown a")
        .nth(0)
        .click({ timeout: 5000 });
      const download = await downloadPromise;
      // Wait for the download process to complete and save the downloaded file somewhere.
      await download.saveAs("test-results/" + download.suggestedFilename());
    });
  });

  assistants.forEach((assistant) => {
    test(`Generate tabular Data ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText = /Month|Projected Sales|Growth Rate/i;
      const code =
        "generate a table of monthly sales forecasts for the next year for a retail store, including columns for month, projected sales, and growth rate.";
      await chatWindow.verifyChatResponse(
        assistant,
        code,
        searchText,
        (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `Search text doesn't match for ${assistant}`
          )
      );
    });
  });

  assistants.forEach((assistant) => {
    test(`Generate web test Data ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText = /User ID|Username|Password|Profile Picture URL/i;
      const code =
        "Create synthetic user data to test a web application, including fields for user ID, username, password, and profile picture URL";
      await chatWindow.verifyChatResponse(
        assistant,
        code,
        searchText,
        (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `Search text doesn't match for ${assistant}`
          )
      );
    });
  });

  assistants.forEach((assistant) => {
    test(`Generate a product description ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText =
        /Heart Rate Monitoring|Built-in GPS|Long Battery Life|Sleep Tracking|smartwatch/i;
      const code =
        "generate a product description for a new smartwatch that includes features like heart rate monitoring, GPS, and long battery life.";
      await chatWindow.verifyChatResponse(
        assistant,
        code,
        searchText,
        (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `Search text doesn't match for ${assistant}`
          )
      );
    });
  });

  assistants.forEach((assistant) => {
    test(`Generate Data generation script ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText =
        /import pandas as pd|from faker import Faker|fake = Faker\(\)/i;
      const code =
        "Write a Python script that generates a dataset of 100 random user profiles with fields for name, age, email, and registration date.";
      await chatWindow.verifyChatResponse(
        assistant,
        code,
        searchText,
        (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `Search text doesn't match for ${assistant}`
          )
      );
    });
  });
});
