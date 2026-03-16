/**
 * @module Team Assistants - Sync Count
 *
 * IXHS-2656: Team Assistants - Verify Sync Team Assistant Count functionality
 *            refresh and updates the screen
 */
import { test } from "../../../fixtures/base.fixture";

test.describe(
  "Team Assistants - Sync Count",
  { tag: ["@feature=assistants", "@cnxchatRegression", "@IXHS-6473"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test(
      "IXHS-2656: Verify Sync Team Assistant Count refreshes and updates the screen",
      {},
      async ({ assistantLibrary, assert }) => {
        // Navigate to the assistant library
        await assistantLibrary.navigateToLibrary();

        // Get the initial assistant card count
        const initialCount = await assistantLibrary.getAssistantCardCount();
        console.log(`Initial team assistant count: ${initialCount}`);
        await assert.assertTrue(initialCount >= 1, `Expected at least 1 assistant, got ${initialCount}`);

        // Get the tab names to verify team tabs are loaded
        const tabNames = await assistantLibrary.getLibraryTabNames();
        console.log(`Library tabs: ${tabNames.join(", ")}`);
        await assert.assertTrue(tabNames.length >= 1, `Expected at least 1 tab, got ${tabNames.length}`);

        // Click a non-Featured tab (team tab) to view team-specific assistants
        const teamTab = tabNames.find((t) => t !== "Featured");
        await assert.assertIsTruthy(teamTab, "Expected a non-Featured team tab to exist");
        await assistantLibrary.clickLibraryTab(teamTab);
        const teamCount = await assistantLibrary.getAssistantCardCount();
        console.log(`Team "${teamTab}" assistant count: ${teamCount}`);
        await assert.assertTrue(teamCount >= 1, `Expected at least 1 team assistant, got ${teamCount}`);

        // Navigate away (back to Featured) and return to force a re-render
        await assistantLibrary.clickLibraryTab("Featured");
        const featuredCount = await assistantLibrary.getAssistantCardCount();
        await assert.assertTrue(featuredCount >= 1, `Expected at least 1 featured assistant, got ${featuredCount}`);

        // Navigate fully away and back to the library to trigger a fresh data fetch
        await assistantLibrary.navigateToLibrary();
        await assistantLibrary.clickLibraryTab(teamTab);
        const refreshedCount = await assistantLibrary.getAssistantCardCount();
        console.log(`Refreshed count after full re-navigation: ${refreshedCount}`);

        // Verify the count is consistent after refresh (not zero, not drastically different)
        await assert.assertTrue(
          refreshedCount >= 1,
          `Expected at least 1 assistant after refresh, got ${refreshedCount}`
        );
        await assert.assertEquals(
          refreshedCount,
          teamCount,
          `Expected count ${teamCount} after refresh, got ${refreshedCount}`
        );
        console.log("Confirmed: team assistant count is consistent after refresh");
      }
    );
  }
);
