import { test } from "../../../fixtures/base.fixture";

// Automation Story: IXHS-6633 (branch: story/IXHS-6633-cnxchat-online-search)
test.describe("CNXChat Online Search / Browse", { tag: ["@cnxchatRegression", "@feature=onlineSearch"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton("no");
  });

  test(
    "IXHS-1443: Upon refreshing the browser, default selected featured tab should be displayed",
    { tag: ["@IXHS-6633", "@cnxgpt-release-2.0"] },
    async ({ assistantLibrary, assert, page }) => {
      await assistantLibrary.navigateToLibrary();

      // Verify Featured is the first group header before refresh
      const firstGroupBefore = await assistantLibrary.getFirstGroupName();
      await assert.assertEquals(
        "groupNameHeader-Featured",
        firstGroupBefore,
        "Featured should be the first group header before refresh"
      );

      // Navigate to a different tab to change the view state
      const tabNames = await assistantLibrary.getLibraryTabNames();
      const nonFeaturedTab = tabNames.find((name) => name !== "Featured");
      if (nonFeaturedTab) {
        await assistantLibrary.clickLibraryTab(nonFeaturedTab);
        await page.waitForTimeout(500);
      }

      // Refresh the browser
      await page.reload({ waitUntil: "networkidle" });
      await page.waitForLoadState("domcontentloaded");

      // Navigate back to library after reload
      await assistantLibrary.navigateToLibrary();

      // Verify Featured is still the first group header after refresh
      const firstGroupAfter = await assistantLibrary.getFirstGroupName();
      await assert.assertEquals(
        "groupNameHeader-Featured",
        firstGroupAfter,
        "Featured should be the default selected group after browser refresh"
      );

      // Verify Featured section content is visible (cards are loaded)
      const cardCount = await assistantLibrary.getAssistantCardCount();
      await assert.assertTrue(cardCount > 0, "Assistant cards should be visible after refresh");
    }
  );
});
