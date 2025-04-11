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

import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { Prompt } from "../../../components/prompt";
import { ChatWindow } from "../../../components/chat-window";
import { join } from "path";
import { readFileSync } from "fs";
import { PageFactory } from "../../../components/pageFactory";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");

const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe("Analyze data", { tag: ["@feature=conversations", "@cnxchatRegression"] }, () => {
  let loginPage;
  let assert;
  let prompt;
  let chatWindow;
  let page;
  let factory;
  let assistantLibrary;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    factory = new PageFactory(page);
    loginPage = factory.createComponent("login");
    prompt = factory.createComponent("prompt");
    assistantLibrary = factory.createComponent("assistantLibrary");
    prompt = new Prompt(page);
    assert = new Assertions(page);
    chatWindow = new ChatWindow(page);
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test.afterEach(async () => {
    await page.close();
  });

  assistants.forEach((assistant) => {
    test(`TC-217-Analyze data, using ${assistant}`, { tag: ["@cnxchatSmoke", "@productionSmoke"] }, async () => {
      console.log("Running test for:", assistant);
      await assistantLibrary.selectAssistantFromLibrary(assistant);
      await prompt.enterTextInTextarea('{"analysis": "positive", "confidence": 0.95} extract value of confidence');
      const searchText = "0.95";
      const actualText = await chatWindow.getContentFromChatResponse(assistant, searchText);
      await assert.assertTrue(actualText.includes(searchText), `translation doesn't match for ${assistant}`);
    });
  });
});
