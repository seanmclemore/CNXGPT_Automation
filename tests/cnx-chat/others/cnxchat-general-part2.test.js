import { test } from "../../../fixtures/base.fixture";

// Automation Story: IXHS-6573 (branch: story/IXHS-6573-cnxchat-general-part2)
test.describe("CNXChat General (Part 2)", { tag: ["@cnxchatRegression", "@feature=general"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton("no");
  });

  test(
    "IXHS-1458: Verify x button is displayed on top right corner to close the right side panel",
    { tag: ["@IXHS-6573"] },
    async ({ assistantLibrary, rightMenu, assert }) => {
      await assistantLibrary.navigateToLibrary();

      // Open the create assistant side panel by clicking the + button
      await assistantLibrary.createBtn.waitFor({ state: "visible" });
      await assistantLibrary.createBtn.click();

      // Verify the X button is visible on the side panel
      const isXButtonVisible = await rightMenu.isSidePanelCloseButtonVisible();
      await assert.assertTrue(isXButtonVisible, "X button should be visible on the right side panel");

      // Verify the side panel is open
      const isPanelOpenBefore = await rightMenu.isSidePanelOpen();
      await assert.assertTrue(isPanelOpenBefore, "Side panel should be open after clicking create button");

      // Click the X button to close the panel
      await rightMenu.closeSidePanelWithXButton();

      // Verify the side panel is closed
      const isPanelOpenAfter = await rightMenu.isSidePanelOpen();
      await assert.assertFalse(isPanelOpenAfter, "Side panel should be closed after clicking X button");
    }
  );

  test(
    "IXHS-1492: Verify search results should be displayed after typing 3 chars in the search box",
    { tag: ["@IXHS-6573"] },
    async ({ assistantLibrary, assert }) => {
      await assistantLibrary.navigateToLibrary();

      // Get the initial card count before search
      const initialCount = await assistantLibrary.getAssistantCardCount();
      await assert.assertTrue(initialCount > 0, "Assistant library should have cards initially");

      // Type only 2 characters — results should not filter yet
      const searchInput = assistantLibrary.searchInput;
      await searchInput.waitFor({ state: "visible" });
      await searchInput.clear();
      await searchInput.pressSequentially("He", { delay: 30 });
      await assistantLibrary.page.waitForTimeout(1000);

      const countAfter2Chars = await assistantLibrary.assistantCards.count();

      // Type a 3rd character to trigger search filtering
      await searchInput.pressSequentially("l", { delay: 30 });
      await assistantLibrary._waitForCardCountToChange(countAfter2Chars);

      const countAfter3Chars = await assistantLibrary.assistantCards.count();
      await assert.assertTrue(countAfter3Chars > 0, "Search results should be displayed after typing 3 characters");
      await assert.assertTrue(
        countAfter3Chars <= initialCount,
        "Search results should be filtered (fewer or equal to initial count)"
      );
    }
  );
});
