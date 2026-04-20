/**
 * @module Assistants: Search
 *
 * IXHS-1321: Verify user can search for an assistant with Search Online tool
 * IXHS-1429: Verify user is able to search assistant using assistant name
 * IXHS-1430: Verify user is able to search assistant using assistant category
 * IXHS-1431: Verify user is able to search assistant using team
 * IXHS-1432: Verify user is able to search assistant using assistant description
 */
import { test } from "../../../fixtures/base.fixture";
import { getCurrentEnvProfile } from "../../../utils/env-helper.js";

test.describe(
  "Assistant Library — Search",
  {
    tag: ["@feature=assistantLibrary", "@cnxchatRegression", "@IXHS-6486"],
  },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test(
      "IXHS-1429, IXHS-1321: Verify search by assistant name returns matching results",
      { tag: ["@cnxgpt-release-2.0"] },
      async ({ assistantLibrary, assert }) => {
        // Ensure we're on the library page
        await assistantLibrary.searchInput.waitFor({ state: "visible", timeout: 15000 });

        // IXHS-1429: Search by a known assistant name
        const resultCount = await assistantLibrary.searchLibrary("Hello");
        await assert.assertTrue(resultCount >= 1, `Expected at least 1 result for "Hello", got ${resultCount}`);

        // Verify the matching card contains the search term
        const firstCard = assistantLibrary.assistantCards.first();
        await assert.assertElementContainsText(firstCard, "Hello");
        console.log(`IXHS-1429: Search by name "Hello" returned ${resultCount} result(s)`);

        // IXHS-1321: Search for an assistant with Search Online capability
        await assistantLibrary.clearSearch();
        const smartHelpCount = await assistantLibrary.searchLibrary("SmartHelp");
        await assert.assertTrue(
          smartHelpCount >= 1,
          `Expected at least 1 result for "SmartHelp", got ${smartHelpCount}`
        );
        await assert.assertElementContainsText(assistantLibrary.assistantCards.first(), "SmartHelp");
        console.log(`IXHS-1321: Search for assistant with Search Online tool returned ${smartHelpCount} result(s)`);

        // Verify no results for a non-existent assistant
        await assistantLibrary.clearSearch();
        const noResultCount = await assistantLibrary.searchLibrary("ZZZZNONEXISTENT999");
        await assert.assertTrue(noResultCount === 0, `Expected 0 results for nonsense query, got ${noResultCount}`);
        console.log("IXHS-1429: Search for non-existent assistant returns 0 results");
      }
    );

    test(
      "IXHS-1430, IXHS-1432: Verify search by category and description",
      {},
      async ({ assistantLibrary, assert }) => {
        // Ensure we're on the library page
        await assistantLibrary.searchInput.waitFor({ state: "visible", timeout: 15000 });

        // Record total card count before searching
        await assistantLibrary.assistantCards.first().waitFor({ state: "visible", timeout: 10000 });
        const totalCards = await assistantLibrary.assistantCards.count();
        console.log(`Total assistant cards before search: ${totalCards}`);

        // IXHS-1430: Search by category name — verify search returns results and cards contain the term
        const categoryCount = await assistantLibrary.searchLibrary("General");
        await assert.assertTrue(categoryCount >= 1, `Expected results for category "General", got ${categoryCount}`);
        const firstCardText = await assistantLibrary.assistantCards.first().innerText();
        await assert.assertTrue(
          firstCardText.toLowerCase().includes("general"),
          `Expected matching card to contain "General", got: "${firstCardText.substring(0, 100)}"`
        );
        console.log(`IXHS-1430: Search by category "General" returned ${categoryCount} result(s)`);

        // IXHS-1432: Search by description text — use the first card's description as a dynamic search term
        await assistantLibrary.clearSearch();
        // Get a snippet from the first assistant card's description to use as search term
        await assistantLibrary.assistantCards.first().waitFor({ state: "visible", timeout: 10000 });
        const cardText = await assistantLibrary.assistantCards.first().innerText();
        // Extract a meaningful word from the card text (skip the title line, use description)
        const lines = cardText.split("\n").filter((l) => l.trim().length > 3);
        const descSnippet = lines.length > 1 ? lines[1].trim().split(" ").slice(0, 2).join(" ") : "Hello";
        console.log(`Using description snippet for search: "${descSnippet}"`);

        const descCount = await assistantLibrary.searchLibrary(descSnippet);
        await assert.assertTrue(descCount >= 1, `Expected results for description "${descSnippet}", got ${descCount}`);
        console.log(`IXHS-1432: Search by description "${descSnippet}" returned ${descCount} result(s)`);
      }
    );

    test("IXHS-1431: Verify search by team name returns matching results", {}, async ({ assistantLibrary, assert }) => {
      test.skip(!getCurrentEnvProfile()?.hasSeededData, "Skipped: requires seeded team data");

      await assistantLibrary.searchInput.waitFor({ state: "visible", timeout: 15000 });

      const teamCount = await assistantLibrary.searchLibrary("testOrg");
      await assert.assertTrue(teamCount >= 1, `Expected at least 1 result for team "testOrg", got ${teamCount}`);
      console.log(`IXHS-1431: Search by team "testOrg" returned ${teamCount} result(s)`);
    });
  }
);
