import { test, expect } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { join } from "path";
import { readFileSync } from "fs";
const { PageFactory } = require("../../../components/pageFactory");

// Load the assistants from the JSON file
const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");

const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe("Page Interaction Tests", { tag: ["@feature=conversations", "@cnxchatRegression"] }, () => {
  let loginPage;
  let page;
  let prompt;
  let assert;
  let chatWindow;
  let factory;
  let assistantLibrary;

  test.beforeEach(async ({ page: p }) => {
    page = p;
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
    test(`should interact with the page using assistant ${assistant}`, {}, async () => {
      console.log("Running test");

      await assistantLibrary.selectAssistantFromLibrary(assistant);
      await prompt.enterTextInTextarea("Hello!");
      const actualContent = await chatWindow.getAnyContentFromChatResponse(assistant);
      const searchText = /Hello!|Hello|How can I assist you today/i;
      await assert.assertMatchesRegex(actualContent, searchText, "Search text doesn't match for smartData assistant");
    });
  });

  assistants.forEach((assistant) => {
    test(
      `Copy chat response content using copy button  ${assistant}`,
      { tag: ["@cnxchatSmoke", "@productionSmoke"] },
      async () => {
        console.log("Running test");
        await assistantLibrary.selectAssistantFromLibrary(assistant);
        await prompt.enterTextInTextarea("Hello!");
        const actualContent = await chatWindow.getAnyContentFromChatResponse(assistant);
        const searchText = /Hello!|Hello|How can I assist you today/i;
        await assert.assertMatchesRegex(actualContent, searchText, "Search text doesn't match for smartData assistant");
        console.log("Click on copy to clipboard button");
        await page.getByRole("button", { name: "Copy to clipboard" }).nth(1).click();
        const val = await page.evaluate(() => navigator.clipboard.readText());
        console.log("Clipboard content: " + val);
        expect(val).toBeTruthy();
      }
    );
  });

  test.afterEach(async () => {
    await page.close();
  });
});
