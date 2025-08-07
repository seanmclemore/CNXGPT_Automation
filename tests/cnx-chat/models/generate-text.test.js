//@ts-check

/**
 * @module Generate data
 *
 * This module tests the generate text using various assistants.
 * The test suite includes:
 * 1. **Setup**: Initializes a session and page components before each test.
 * 2. **Test Cases Covered**:
 * **Generate text based on a conversation**: - Test Case HGPT-345
 * **Generate text based on any topic** - Test Case HGPT-346
 * * **Summarize text** - test Case HGPT-398
 * **Question Answering** - Test Case HGPT-372
 * **Text Completion - Type an unfinished sentence** - Test Case HGPT-402
 * **** - Test Case HGPT-
 * @author Sumit Agrawal
 */

import { test } from "../../../fixtures/base.fixture";
import { join, resolve } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;

test.describe("Generate text", { tag: ["@feature=models", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });

  assistants.forEach((assistant) => {
    // Test Case: Generate text based on a conversation
    test(
      `Generate text based on a conversation ${assistant}`,
      { tag: ["@productionSmoke"] },
      async ({ chatWindow, assert }) => {
        console.log("Running test for:", assistant);
        const searchText = /28 states/i;
        const code = "How many states are there in India";
        await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
          assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
        );
      }
    );
  });

  assistants.forEach((assistant) => {
    // Test Case: Generate text based on any topic
    test(`Generate text based on any topic ${assistant}`, async ({ chatWindow, assert }) => {
      console.log("Running test for:", assistant);
      const searchText = /macos|User Interface/i;
      const code = "Explain macOS operating system and its features";
      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
      );
    });
  });

  assistants.forEach((assistant) => {
    // Test Case: Summarize text
    test(`Summarize text ${assistant}`, async ({ chatWindow, assistantLibrary, assert }) => {
      console.log("Running test for:", assistant);
      const filePath = resolve(__dirname, "../../../test-data/ReactJS.txt");
      const code = "summarize text from attached text file in 100 words";
      console.log(filePath);
      const searchText = /JavaScript library|React|facebook/i;
      await assistantLibrary.selectAssistantFromLibrary(assistant);
      await chatWindow.uploadFileAndEnterTextOnChat(filePath, code);
      const actualText = await chatWindow.getAnyContentFromChatResponse(assistant);
      await assert.assertMatchesRegex(actualText, searchText, `Search text doesn't match for ${assistant}`);
    });
  });

  assistants.forEach((assistant) => {
    // Test Case: Question Answering
    test(`Question Answering ${assistant}`, async ({ chatWindow, assert }) => {
      console.log("Running test for:", assistant);
      const searchText = /Homebrew|brew install node|Open Terminal/i;
      const code = "how to install nodejs in macbook air m2 laptop";
      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
      );
    });
  });

  assistants.forEach((assistant) => {
    // Test Case: Text Completion
    test(
      `Text Completion - Type an unfinished sentence ${assistant}`,
      { retries: 1 },
      async ({ chatWindow, assert }, testInfo) => {
        console.log(`Running test for: ${assistant}, retry #${testInfo.retry}`);
        const searchText = /in a land far away|where everyone lived in harmony|village|sorry/i;
        const code = 'complete this sentence "Once upon a time, in a land far away, there was a village where"';
        await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
          assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
        );
      }
    );
  });
});
