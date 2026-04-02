import { test } from "../../../fixtures/base.fixture";

// Automation Story: IXHS-6569 (branch: story/IXHS-6569-automation-cnxchat-general-part1)
test.describe("CNXChat General (Part 1)", { tag: ["@cnxchatRegression", "@feature=general"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton("no");
  });

  test(
    "IXHS-1433: Verify x icon is present in the search bar to clear the input text",
    { tag: ["@IXHS-6569"] },
    async ({ assistantLibrary, assert }) => {
      await assistantLibrary.navigateToLibrary();

      // Verify clear button is NOT visible when search bar is empty
      const isVisibleBeforeTyping = await assistantLibrary.isSearchBarClearButtonVisible();
      await assert.assertFalse(isVisibleBeforeTyping, "Clear button should not be visible when search bar is empty");

      // Type text into the search bar
      await assistantLibrary.searchAssistant("test search text");

      // Verify clear (X) button appears after typing
      const isVisibleAfterTyping = await assistantLibrary.isSearchBarClearButtonVisible();
      await assert.assertTrue(isVisibleAfterTyping, "Clear button should be visible after typing in search bar");

      // Click the clear button and verify input is cleared
      await assistantLibrary.clickSearchBarClearButton();

      const inputValue = await assistantLibrary.getSearchBarInputValue();
      await assert.assertEquals("", inputValue, "Search bar should be empty after clicking clear button");

      // Verify clear button disappears after clearing
      const isVisibleAfterClearing = await assistantLibrary.isSearchBarClearButtonVisible();
      await assert.assertFalse(isVisibleAfterClearing, "Clear button should not be visible after clearing search bar");
    }
  );

  test(
    "IXHS-1454: Verify + button should be disabled if the side panel is opened",
    { tag: ["@IXHS-6569"] },
    async ({ assistantLibrary, assert }) => {
      await assistantLibrary.navigateToLibrary();

      // Verify + button is enabled when side panel is collapsed
      const isDisabledInitially = await assistantLibrary.isCreateAssistantButtonDisabled();
      await assert.assertFalse(
        isDisabledInitially,
        "Create assistant button should be enabled when side panel is closed"
      );

      // Click the + button to open the create assistant side panel
      await assistantLibrary.clickCreateAssistantButton();

      // Verify + button is now disabled because the side panel is open
      const isDisabledAfterOpen = await assistantLibrary.isCreateAssistantButtonDisabled();
      await assert.assertTrue(
        isDisabledAfterOpen,
        "Create assistant button should be disabled when side panel is open"
      );
    }
  );
});
