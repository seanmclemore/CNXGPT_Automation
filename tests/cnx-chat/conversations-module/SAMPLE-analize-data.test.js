/**
 * @module AnalizeData
 *
 * This module tests the analize data functionalities of the application using various assistants.
 *
 * The test suite includes:
 *
 * 1. **Setup**: Initializes a session and page components before each test.
 *
 * 2. **Test Cases Covered**:
 *    - **Analize data**: provides a json object and tries to extract data. - Test Case 217
 *
 * @author Sean Mclemore
 */
import { test } from "../../../fixtures/base.fixture";
import { join } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");

const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe("Analize data", { tag: ["@feature=conversations", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  assistants.forEach((assistant) => {
    test.skip(
      `TC-217-Analize data, using ${assistant}`,
      { tag: ["@cnxchatSmoke", "@productionSmoke"] },
      async ({ chatWindow, assert }) => {
        console.log("Running test for:", assistant);

        await chatWindow.header.selectAssistant(assistant);
        await chatWindow.prompt.enterTextInTextarea(
          '{"analysis": "positive", "confidence": 0.95} extract value of confidence'
        );
        const searchText = "0.95";
        const actualText = await chatWindow.getContentFromChatResponse(assistant, searchText);
        assert.assertTrue(actualText.includes(searchText), `translation doesn't match for ${assistant}`);
      }
    );
  });
});
