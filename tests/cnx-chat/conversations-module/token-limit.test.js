import { test } from "../../../fixtures/base.fixture";
import { join } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

async function waitForTokenDecrease({ assistant, header, prompt, chatWindow, assert, page, maxAttempts = 5 }) {
  let tokenBefore = await header.getTokenValue();

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    console.log(`Attempt #${attempt} — Token before: ${tokenBefore}%`);

    await prompt.enterTextInTextarea(
      `generate detailed story about a medieval kingdom including characters, conflicts, magic, and a long plot`
    );
    await chatWindow.getAnyContentFromChatResponse(assistant);
    // Wait for backend to update token value before checking
    await new Promise((resolve) => setTimeout(resolve, 3000));
    // Reload the page to force token indicator to refresh from backend
    if (page) {
      await page.reload({ waitUntil: "networkidle" });
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    const tokenAfter = await header.getTokenValue();
    console.log(`Token after: ${tokenAfter}%`);
    if (tokenAfter < tokenBefore) {
      return { before: tokenBefore, after: tokenAfter };
    }
    tokenBefore = tokenAfter;
  }
  await assert.assertFail(`Token never decreased after ${maxAttempts} attempts`);
}

test.describe("IXHS-3701: Token Consumption Tests", { tag: ["@feature=conversations", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  assistants.forEach((assistant) => {
    test(`Token must decrease after generating a long story — ${assistant}`, async ({
      assistantLibrary,
      prompt,
      chatWindow,
      header,
      assert,
      page,
    }) => {
      await assistantLibrary.selectAssistantFromLibrary(assistant);

      const { before, after } = await waitForTokenDecrease({
        assistant,
        header,
        prompt,
        chatWindow,
        assert,
        page,
      });

      console.log(`Final Before: ${before}%, After: ${after}%`);
      await assert.assertTrue(before !== after);
    });
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });
});
