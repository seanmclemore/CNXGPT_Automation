/**
 * @module Assistant Library
 *
 * IXHS-1445: Verify featured tab should be the first tab in the assistant library
 * IXHS-1999: After logging in, user sees the Assistant Library (not a Hello conversation)
 * IXHS-2000: From iX Hello, navigate to assistant library
 */
import { test } from "../../../fixtures/base.fixture";

test.describe("Assistant Library", { tag: ["@feature=assistantLibrary", "@cnxchatRegression", "@IXHS-6461"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test(
    "IXHS-1999, IXHS-1445: Verify assistant library is shown after login and Featured is the first tab",
    {},
    async ({ assistantLibrary, assert }) => {
      // IXHS-1999: After login, the user should land on the assistant library (not a conversation)
      // The search bar is the definitive indicator that we're on the library page
      await assistantLibrary.searchInput.waitFor({ state: "visible", timeout: 15000 });
      await assert.assertElementVisible(assistantLibrary.searchInput);
      console.log("IXHS-1999: Assistant library is displayed after login (search bar visible)");

      // Verify assistant cards are displayed
      await assistantLibrary.assistantCards.first().waitFor({ state: "visible", timeout: 10000 });
      const cardCount = await assistantLibrary.assistantCards.count();
      await assert.assertTrue(cardCount >= 1, `Expected at least 1 assistant card, got ${cardCount}`);
      console.log(`IXHS-1999: ${cardCount} assistant card(s) displayed in library`);

      // Verify Create Assistant button is visible
      await assert.assertElementVisible(assistantLibrary.createBtn);
      console.log("IXHS-1999: Create Assistant button is visible");

      // IXHS-1445: Verify "Featured" is the first tab/group header in the library
      const firstGroupTestId = await assistantLibrary.getFirstGroupName();
      await assert.assertTrue(
        firstGroupTestId === "groupNameHeader-Featured",
        `Expected first group to be "Featured", got "${firstGroupTestId}"`
      );
      console.log("IXHS-1445: Featured tab is the first group in the assistant library");
    }
  );

  test(
    "IXHS-2000: Verify user can navigate to assistant library from anywhere in the app",
    {},
    async ({ assistantLibrary, chatWindow, assert }) => {
      // Navigate away from the library by selecting an assistant (enters chat view without an LLM call)
      await assistantLibrary.selectAssistantFromLibrary("Hello");
      await chatWindow.prompt.promptTextarea.waitFor({ state: "visible", timeout: 15000 });
      console.log("Selected assistant — now in chat view");

      // Verify we're NOT on the library page (search bar should not be visible)
      const searchVisible = await assistantLibrary.searchInput.isVisible().catch(() => false);
      await assert.assertFalse(searchVisible, "Should not see library search bar while in chat view");
      console.log("Confirmed: not on library page");

      // Navigate back to the library using the home button
      await assistantLibrary.navigateToLibrary();

      // Verify we're back on the library page
      await assert.assertElementVisible(assistantLibrary.searchInput);
      await assistantLibrary.assistantCards.first().waitFor({ state: "visible", timeout: 10000 });
      const cardCount = await assistantLibrary.assistantCards.count();
      await assert.assertTrue(cardCount >= 1, `Expected assistant cards after navigating back, got ${cardCount}`);
      console.log(`IXHS-2000: Successfully navigated back to library — ${cardCount} cards visible`);
    }
  );
});
