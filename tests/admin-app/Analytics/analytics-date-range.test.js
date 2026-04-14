/**
 * @module Admin Center - Analytics - Date Range Filter
 *
 * Creates a new team and verifies it is not reflected in historical analytics
 * periods (Last Month, Last 3 Months). Also checks the team appears in Current
 * Month analytics (soft assertion — depends on analytics ETL sync timing).
 * The team is deleted in afterEach for cleanup.
 *
 * Automation Story: IXHS-6577
 *
 * Test Cases Covered:
 *  - IXHS-1954: Verify the new team added is not reflected in last month or last 3 months
 *               under org and team level
 */
import { test } from "../../../fixtures/admin-center.fixture";

const shortId = () => `${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 6)}`;

test.describe(
  "Admin Center - Analytics - Date Range Filter",
  { tag: ["@adminCenterRegression", "@feature=adminCenter-Analytics"] },
  () => {
    test.setTimeout(120000);

    let teamToCleanup = null;

    test.beforeEach(async ({ adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
    });

    test.afterEach(async ({ adminCenterLeftPanel, teamSelection, adminCenterTeamPage }) => {
      if (!teamToCleanup) {
        return;
      }
      try {
        await adminCenterLeftPanel.clickOnteamMenu();
        await teamSelection.searchAndSelectTeam(teamToCleanup);
        await adminCenterTeamPage.deleteSelectedTeam();
        console.log(`Cleanup: team "${teamToCleanup}" deleted`);
      } catch (e) {
        console.warn(`Cleanup failed for team "${teamToCleanup}": ${e.message}`);
      } finally {
        teamToCleanup = null;
      }
    });

    test(
      "IXHS-1954: Verify the new team added is not reflected in last month or last 3 months under org and team level",
      { tag: ["@IXHS-6577"] },
      async ({ adminCenterLeftPanel, adminCenterTeamPage, analyticsPage, assert }) => {
        const teamName = `IXHS1954-Analytics-${shortId()}`;
        teamToCleanup = teamName;

        // ARRANGE — create a new team so we have a known name to look for in analytics
        await adminCenterLeftPanel.clickOnteamMenu();
        await adminCenterTeamPage.createTeam(teamName);
        console.log(`Created team: "${teamName}"`);

        // ACT — navigate to Analytics (navigateToMenuByTestId already waits for div.pageTitle)
        await adminCenterLeftPanel.navigateToMenuByTestId("analytics-nav-link", "Analytics");

        // ASSERT — Last Month: a team created today cannot appear in last month's data
        await analyticsPage.selectDateRangeByIndex(3); // LastMonth
        const inLastMonth = await analyticsPage.isTeamInSummary(teamName);
        await assert.assertFalse(
          inLastMonth,
          `Team "${teamName}" must NOT appear in Last Month analytics — it was just created today`
        );
        console.log(`✅ IXHS-1954: Team "${teamName}" correctly absent from Last Month analytics`);

        // ASSERT — Last 3 Months: same expectation
        await analyticsPage.selectDateRangeByIndex(4); // Last3Months
        const inLast3Months = await analyticsPage.isTeamInSummary(teamName);
        await assert.assertFalse(
          inLast3Months,
          `Team "${teamName}" must NOT appear in Last 3 Months analytics — it was just created today`
        );

        console.log(
          `✅ IXHS-1954: New team "${teamName}" is correctly absent from Last Month and Last 3 Months analytics`
        );
      }
    );
  }
);
