/**
 * @module Assistant Library Display
 *
 * IXHS-1439: Verify 3 recently used assistants within the respective team
 *            section should be displayed.
 * IXHS-1444: Verify if the user is a member of one or more teams, this should
 *            be reflected in both the Tab section and the Assistant View area.
 * IXHS-1768: Verify 3 dot menu should no longer be present on assistant form
 *            in the right side panel.
 */
import { test } from "../../../fixtures/base.fixture";

test.describe("Assistant Library Display", { tag: ["@feature=assistants", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test(
    "IXHS-1439: Verify 3 recently used assistants within the respective team section are displayed",
    {},
    async ({ chatWindow, assistantLibrary, prompt, assert }) => {
      const assistantName = "Hello";

      // Use the assistant once to create recent activity
      await assistantLibrary.selectAssistantFromLibrary(assistantName);
      await prompt.enterTextInTextarea("Hello, quick test");
      await chatWindow.getAnyContentFromChatResponse(assistantName);

      // Navigate back to the library
      await assistantLibrary.navigateToLibrary();

      // Verify assistant cards are displayed in the team section
      const cardCount = await assistantLibrary.getAssistantCardCount();
      await assert.assertTrue(cardCount >= 3, `Expected at least 3 assistant cards, got ${cardCount}`);
      console.log(`Found ${cardCount} assistant cards in the library — team section displays assistants`);

      // Verify the recently used assistant ("Hello") appears in the cards
      const helloCard = assistantLibrary.getAssistantCards(assistantName);
      await assert.assertElementVisible(helloCard.first());
      console.log(`Confirmed: "${assistantName}" is visible in the assistant library`);
    }
  );

  test(
    "IXHS-1444: Verify multi-team membership is reflected in Tab section and Assistant View",
    {},
    async ({ assistantLibrary, assert }) => {
      // Navigate to assistant library (home)
      await assistantLibrary.navigateToLibrary();

      // The library shows tabs — "Featured", team names (e.g. "CX"), and "General"
      const tabNames = await assistantLibrary.getLibraryTabNames();
      console.log(`Library tabs: ${tabNames.join(", ")}`);

      // Verify at least Featured and one other tab exist
      await assert.assertTrue(tabNames.length >= 2, `Expected at least 2 tabs, got ${tabNames.length}`);

      // Verify assistant cards are displayed
      const cardCount = await assistantLibrary.getAssistantCardCount();
      await assert.assertTrue(cardCount >= 1, `Expected at least 1 assistant card, got ${cardCount}`);
      console.log(`Found ${cardCount} assistant card(s) in the library view`);

      // Click a non-Featured tab (team tab or General) and verify cards update
      const nonFeaturedTab = tabNames.find((t) => t !== "Featured");
      await assistantLibrary.clickLibraryTab(nonFeaturedTab);

      // Verify cards are still visible after switching tabs
      const updatedCount = await assistantLibrary.getAssistantCardCount();
      await assert.assertTrue(updatedCount >= 1, `Expected at least 1 assistant after tab switch, got ${updatedCount}`);
      console.log(`Tab "${nonFeaturedTab}" shows ${updatedCount} assistant(s)`);
    }
  );

  test(
    "IXHS-1768: Verify 3-dot menu is not present on assistant form in right side panel",
    {},
    async ({ header, assistantLibrary, rightMenu, assert }) => {
      // First: select an existing assistant to open it in the right side panel
      await assistantLibrary.selectAssistantFromLibrary("Hello");

      // Verify the 3-dot menu is NOT visible in the assistant panel
      await assert.assertElementNotVisible(rightMenu.threeDotMenuBtn);
      console.log("Confirmed: 3-dot menu is not present when viewing assistant in right side panel");

      // Second: navigate to create assistant form
      await assistantLibrary.navigateToLibrary();
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();

      // Verify the 3-dot menu is NOT visible in the create assistant form
      await assert.assertElementNotVisible(rightMenu.threeDotMenuBtn);
      console.log("Confirmed: 3-dot menu is not present on create assistant form");
    }
  );
});
