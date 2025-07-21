import { test } from "../../../fixtures/base.fixture";
import { join } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe("Analyze data", { tag: ["@feature=conversations", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  assistants.forEach((assistant) => {
    test(
      `TC-217-Analyze data, using ${assistant}`,
      { tag: ["@cnxchatSmoke", "@productionSmoke"] },
      async ({ chatWindow, assert, assistantLibrary, prompt }) => {
        console.log("Running test for:", assistant);
        await assistantLibrary.selectAssistantFromLibrary(assistant);
        await prompt.enterTextInTextarea('{"analysis": "positive", "confidence": 0.95} extract value of confidence');
        const searchText = "0.95";
        const actualText = await chatWindow.getContentFromChatResponse(assistant, searchText);
        await assert.assertTrue(actualText.includes(searchText), `translation doesn't match for ${assistant}`);
      }
    );
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });
});
