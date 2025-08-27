import { test } from "../../../fixtures/base.fixture";
import { join } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe("Page Interaction Tests", { tag: ["@feature=conversations", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  assistants.forEach((assistant) => {
    test(`should interact with the page using assistant ${assistant}`, async ({
      chatWindow,
      assert,
      assistantLibrary,
      prompt,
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
      async ({ page, chatWindow, assert, assistantLibrary, prompt }) => {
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
  //Remove skip, after 1.7 changes are deployed to QA
  assistants.forEach((assistant) => {
    test.skip(
      `IXHS-2783: Good feedback submission ${assistant}`,
      { tag: ["@cnxchatSmoke", "@productionSmoke"] },
      async ({ chatWindow, assert, assistantLibrary, prompt }) => {
        console.log("Running test");
        await assistantLibrary.selectAssistantFromLibrary(assistant);
        await prompt.enterTextInTextarea("Hello!");
        const actualContent = await chatWindow.getAnyContentFromChatResponse(assistant);
        const searchText = /Hello!|Hello|How can I assist you today/i;
        await assert.assertMatchesRegex(actualContent, searchText, "Search text doesn't match for smartData assistant");

        console.log("Click on share feedback button");
        const isVisible = await chatWindow.shareFeedback(true);
        await assert.assertTrue(isVisible, "Positive feedback was not shared");
      }
    );
  });
  //Remove skip, after 1.7 changes are deployed to QA
  assistants.forEach((assistant) => {
    test.skip(
      `IXHS-2982: Bad feedback submission ${assistant}`,
      { tag: ["@cnxchatSmoke", "@productionSmoke"] },
      async ({ chatWindow, assert, assistantLibrary, prompt }) => {
        console.log("Running test");
        await assistantLibrary.selectAssistantFromLibrary(assistant);
        await prompt.enterTextInTextarea("Hello!");
        const actualContent = await chatWindow.getAnyContentFromChatResponse(assistant);
        const searchText = /Hello!|Hello|How can I assist you today/i;
        await assert.assertMatchesRegex(actualContent, searchText, "Search text doesn't match for smartData assistant");

        console.log("Click on share feedback button");
        const isVisible = await chatWindow.shareFeedback(false);
        await assert.assertTrue(isVisible, "Negative feedback was not shared");
      }
    );
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });
});
