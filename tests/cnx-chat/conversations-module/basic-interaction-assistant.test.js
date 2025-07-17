import { test } from "../../../fixtures/base.fixture";
import { Prompt } from "../../../components/prompt";
import { join } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe("Page Interaction Tests", { tag: ["@feature=conversations", "@cnxchatRegression"] }, () => {
  let prompt;

  test.beforeEach(async ({ page, loginPage }) => {
    prompt = new Prompt(page);
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  assistants.forEach((assistant) => {
    test(`should interact with the page using assistant ${assistant}`, async ({
      chatWindow,
      assert,
      assistantLibrary,
    }) => {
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
      `Copy chat response content using copy button ${assistant}`,
      { tag: ["@cnxchatSmoke", "@productionSmoke"] },
      async ({ page, chatWindow, assert, assistantLibrary }) => {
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
        await assert.assertIsTruthy(val);
      }
    );
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });
});
