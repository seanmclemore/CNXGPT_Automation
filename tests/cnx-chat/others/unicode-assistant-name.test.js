/**
 * @module Unicode Assistant Name
 *
 * IXHS-5994: Verify system supports Unicode/UTF-8 characters in Assistant names
 */
import { test } from "../../../fixtures/base.fixture";

let assistantName;

test.describe("Unicode Assistant Name", { tag: ["@feature=assistants", "@cnxchatRegression", "@IXHS-6480"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test.afterEach(async ({ assistantLibrary }) => {
    if (assistantName) {
      await assistantLibrary.deleteAssistant(assistantName);
    }
  });

  test(
    "IXHS-5994: Verify system supports Unicode/UTF-8 characters in Assistant names",
    {},
    async ({ header, assistantLibrary, rightMenu, assert }) => {
      // Use Latin accented characters (representative Unicode)
      assistantName = `Ässistänt-Tëst-${Date.now()}`;

      // Create assistant with Unicode name
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
      await rightMenu.fillAndSubmitAssistantForm({
        name: assistantName,
        description: "Unicode name test with accented Latin characters",
        instructions: "You are a helpful assistant",
      });
      console.log(`Created assistant with Unicode name: "${assistantName}"`);

      // Verify the assistant appears in the library with the correct Unicode name
      await assistantLibrary.reloadAndSelectAssistant(assistantName);
      console.log(`Found assistant "${assistantName}" in library after reload`);

      // Navigate back to library and verify the card displays the Unicode name
      await assistantLibrary.navigateToLibrary();
      await assistantLibrary.searchAssistant(assistantName);

      const card = assistantLibrary.getAssistantCards(assistantName).first();
      await assert.assertElementVisible(card, 10000);

      const cardName = await card.locator("h3").first().textContent();
      await assert.assertTextToContain(cardName, "Ässistänt", "Card should display Unicode characters correctly");
      console.log(`IXHS-5994: Unicode name "${cardName}" displayed correctly on assistant card`);
    }
  );
});
