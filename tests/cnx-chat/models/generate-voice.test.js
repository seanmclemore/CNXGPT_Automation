/**
 * @fileoverview
 * This test suite verifies that the user is able to interact with the chat application
 * by typing a message, having it read aloud, and confirming that the correct buttons
 * for stopping the reading are visible and functional.
 *
 * The tests are performed for each assistant loaded from a JSON file.
 * Retries are enabled for all tests to ensure robustness.
 *
 * @author Sean Mclemore
 * @module GenerateVoice
 */

import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { join } from "path";
import { readFileSync } from "fs";
const { PageFactory } = require("../../../components/pageFactory");

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe("Read text", { tag: ["@feature=models", "@cnxchatRegression"] }, () => {
  let loginPage;
  let prompt;
  let assert;
  let chatWindow;
  let factory;
  let assistantLibrary;
  test.describe.configure({
    retries: 1,
  });

  test.beforeEach(async ({ page }) => {
    factory = new PageFactory(page);
    loginPage = factory.createComponent("login");
    chatWindow = factory.createComponent("chatWindow");
    prompt = factory.createComponent("prompt");
    assistantLibrary = factory.createComponent("assistantLibrary");
    assert = new Assertions(page);
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  assistants.forEach((assistant) => {
    test(
      `HGPT-373: Verify user is able to read text after typing and sending a message ${assistant}`,
      { tag: ["@cnxchatSmoke", "@productionSmoke"] },
      async () => {
        console.log(`Running test for assistant: ${assistant}`);
        await assistantLibrary.selectAssistantFromLibrary(assistant);
        await prompt.enterTextInTextarea("Hello!");
        await chatWindow.getAnyContentFromChatResponse(assistant);
        const speakBtn = await chatWindow.readAloudBtn;
        await speakBtn.waitFor({ state: "visible" });
        await speakBtn.click();
        const stopBtn = await chatWindow.readStopBtn;
        await stopBtn.waitFor({ state: "visible" });
        await assert.assertElementVisible(stopBtn, 10000);
      }
    );
  });

  assistants.forEach((assistant) => {
    test(
      `HGPT-374: Verify user is able to read text from the response ${assistant}`,
      { tag: ["@productionSmoke"] },
      async () => {
        console.log(`Running test for assistant: ${assistant}`);
        await assistantLibrary.selectAssistantFromLibrary(assistant);
        await prompt.enterTextInTextarea("Hello!");
        await chatWindow.getAnyContentFromChatResponse(assistant);
        const speakTwoBtn = await chatWindow.readAloudTwoBtn;
        await speakTwoBtn.waitFor({ state: "visible" });
        await speakTwoBtn.click();
        const stopTwoBtn = await chatWindow.readStopTwoBtn;
        await stopTwoBtn.waitFor({ state: "visible" });
        await assert.assertElementVisible(stopTwoBtn, 10000);
      }
    );
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });
});
