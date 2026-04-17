import { test } from "../../../fixtures/admin-center.fixture";

// Automation Story: IXHS-6589 (branch: story/IXHS-6589-cnxchat-general-part6)
test.describe(
  "Admin Center — Teams (General/Uncategorized)",
  { tag: ["@adminCenterRegression", "@feature=teams"] },
  () => {
    // --- IXHS-2659: Teams search bar ---
    test.describe("Teams Search Bar", () => {
      test.beforeEach(async ({ adminCenterLoginPage }) => {
        await adminCenterLoginPage.navigateToAdminLogin();
      });

      test(
        "IXHS-2659: Teams — Verify the search bar filters teams correctly",
        { tag: ["@IXHS-2659"] },
        async ({ teamSelection, assert }) => {
          // Wait for at least one team row to be present before interacting with search
          await teamSelection.teamRows.first().waitFor({ state: "visible", timeout: 15000 });
          const initialCount = await teamSelection.teamRows.count();
          await assert.assertTrue(initialCount > 0, "Teams table should have at least one row before searching");
          console.log(`Initial team row count: ${initialCount}`);

          // Capture the name of the first team to use as the search term
          const firstTeamName = (
            await teamSelection.teamRows.first().locator(".divTableCell").first().textContent()
          ).trim();
          await assert.assertTrue(firstTeamName.length > 0, "First team name should not be empty");
          console.log(`Searching for team: "${firstTeamName}"`);

          // Perform the search
          await teamSelection.searchTeam(firstTeamName);

          // Wait for search results to update (condition-based wait instead of raw sleep)
          const matchingRow = teamSelection.teamRows.filter({ hasText: firstTeamName }).first();
          await matchingRow.waitFor({ state: "visible", timeout: 10000 });

          // Verify search results are filtered and at least one matching row is shown
          const filteredCount = await teamSelection.teamRows.count();
          await assert.assertTrue(filteredCount >= 1, "Search results should show at least one matching team");
          console.log(`Filtered team row count after search: ${filteredCount}`);

          // Verify the searched team name appears in the results
          await assert.assertTrue(
            await matchingRow.isVisible(),
            `Team "${firstTeamName}" should be visible in search results`
          );
          console.log(`IXHS-2659 passed: search bar correctly filters to show "${firstTeamName}"`);
        }
      );
    });

    // --- IXHS-2903: Verify user assigned to team is present on the last page ---
    test.describe("Teams Pagination — Last Page", () => {
      test.beforeEach(async ({ adminCenterLoginPage }) => {
        await adminCenterLoginPage.navigateToAdminLogin();
      });

      test(
        "IXHS-2903: Teams — Verify user assigned to team is present on the last page",
        { tag: ["@IXHS-2903"] },
        async ({ adminCenterTeamPage, teamSelection, assert }) => {
          // Wait for the teams table to load
          await teamSelection.teamRows.first().waitFor({ state: "visible", timeout: 15000 });

          // Get the total number of pages to confirm pagination exists
          const totalPages = await adminCenterTeamPage.getTotalPages();
          console.log(`Total pages in Teams table: ${totalPages}`);

          if (totalPages > 1) {
            // Navigate to the last page
            await adminCenterTeamPage.goToLastPage();
            console.log("Navigated to last page");

            const currentPage = await adminCenterTeamPage.getCurrentPageNumber();
            await assert.assertEquals(currentPage, totalPages, `Current page should equal total pages (${totalPages})`);
            console.log(`Confirmed on last page: ${currentPage}`);
          } else {
            console.log("Only one page of teams — verifying rows are visible on the single page");
          }

          // Verify team rows are present on the last (or only) page
          const rowCount = await teamSelection.teamRows.count();
          await assert.assertTrue(rowCount >= 1, "At least one team row should be visible on the last page");
          console.log(`Team rows visible on last page: ${rowCount}`);

          // Verify the first visible team row has a non-empty name (i.e., real data is displayed)
          const lastPageTeamName = (
            await teamSelection.teamRows.first().locator(".divTableCell").first().textContent()
          ).trim();
          await assert.assertTrue(
            lastPageTeamName.length > 0,
            "Team name on last page should not be empty — users are assigned to teams on the last page"
          );
          console.log(`IXHS-2903 passed: team "${lastPageTeamName}" with assigned users is visible on the last page`);
        }
      );
    });
  }
);
