/**
 * @fileoverview
 * E2E tests for Admin Center Analytics — Team Analytics.
 *
 * Test tickets covered:
 *   - IXHS-2946: Verify user can filter by 7, 30 days and past 3 months
 *   - IXHS-2957: Verify all team summary table column names
 *   - IXHS-5917: Verify updated team name is reflected in analytics
 */

import { test } from "../../../fixtures/admin-center.fixture";

const EXPECTED_TEAM_SUMMARY_COLUMNS = [
  "Team (Active)",
  "Users",
  "Assistants (active)",
  "Assistants (total)",
  "Conversations",
  "Messages",
  "Files",
  "Tokens",
];

test.describe(
  "Analytics - Team Analytics",
  { tag: ["@feature=adminCenter-Analytics", "@adminCenterRegression"] },
  () => {
    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel, analyticsPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin("Concentrix");
      await adminCenterLeftPanel.navigateToMenuByTestId("analytics-nav-link", "Analytics");
      await analyticsPage.waitForPageLoad();
      console.log("On Analytics page, URL:", analyticsPage.page.url());
    });

    // ─── IXHS-2946 ───────────────────────────────────────────────────
    // The date filter is a <select> dropdown with these options:
    //   "LAST 7 DAYS (...)", "CURRENT MONTH (...)", "LAST 30 DAYS (...)",
    //   "LAST MONTH (...)", "LAST 3 MONTHS (...)"
    const dateFilters = ["LAST 7 DAYS", "LAST 30 DAYS", "LAST 3 MONTHS"];

    for (const filter of dateFilters) {
      test(
        `IXHS-2946: Analytics date filter updates when selecting ${filter}`,
        { tag: "@IXHS-2946" },
        async ({ analyticsPage, assert }) => {
          console.log(`Selecting date filter: ${filter}`);
          await analyticsPage.selectDateFilter(filter);

          const selected = await analyticsPage.getSelectedDateFilter();
          console.log(`Currently selected filter: ${selected}`);

          await assert.assertTrue(
            selected.toUpperCase().includes(filter),
            `Expected selected filter to contain "${filter}" but got "${selected}"`
          );

          const hasData = await analyticsPage.hasTeamData();
          if (hasData) {
            const rowCount = await analyticsPage.getTeamSummaryRowCount();
            console.log(`Team summary has ${rowCount} row(s) for "${filter}"`);
            await assert.assertTrue(rowCount > 0, `Expected at least one team row for "${filter}"`);
          } else {
            console.log(`No team data available for "${filter}" — filter applied correctly`);
            await assert.assertElementVisible(analyticsPage.noDataMessage);
          }
        }
      );
    }

    // ─── IXHS-2957 ───────────────────────────────────────────────────
    test(
      "IXHS-2957: Verify all team summary table column names",
      { tag: "@IXHS-2957" },
      async ({ analyticsPage, assert }) => {
        // Try each filter until we find one with data to verify column headers
        const filtersToTry = ["LAST 3 MONTHS", "LAST 30 DAYS", "LAST 7 DAYS", "CURRENT MONTH", "LAST MONTH"];
        let foundData = false;

        for (const filter of filtersToTry) {
          await analyticsPage.selectDateFilter(filter);
          const hasData = await analyticsPage.hasTeamData();
          if (hasData) {
            console.log(`Found team data with filter: ${filter}`);
            foundData = true;
            break;
          }
          console.log(`No data for "${filter}", trying next...`);
        }

        if (!foundData) {
          console.log("No team data available for any date range — skipping column header validation");
          test.skip();
          return;
        }

        const actualHeaders = await analyticsPage.getTeamSummaryColumnHeaders();
        console.log("Actual column headers:", actualHeaders);
        console.log("Expected column headers:", EXPECTED_TEAM_SUMMARY_COLUMNS);

        await assert.assertEquals(
          EXPECTED_TEAM_SUMMARY_COLUMNS.length,
          actualHeaders.length,
          `Expected ${EXPECTED_TEAM_SUMMARY_COLUMNS.length} columns but found ${actualHeaders.length}`
        );

        for (const expected of EXPECTED_TEAM_SUMMARY_COLUMNS) {
          const found = actualHeaders.some((h) => h.toLowerCase().includes(expected.toLowerCase()));
          await assert.assertTrue(found, `Expected column "${expected}" to be present in team summary table`);
        }
      }
    );

    // ─── IXHS-5917 ───────────────────────────────────────────────────
    test(
      "IXHS-5917: Verify updated team name is reflected in Admin Center Analytics",
      { tag: "@IXHS-5917" },
      async ({ analyticsPage, assert }) => {
        const expectedTeamName = process.env.QA_ANALYTICS_TEST_TEAM ?? "IXHE-QA-Test1";

        // Try each filter until we find one with data
        const filtersToTry = ["LAST 3 MONTHS", "LAST 30 DAYS", "LAST 7 DAYS", "CURRENT MONTH", "LAST MONTH"];
        let foundData = false;

        for (const filter of filtersToTry) {
          await analyticsPage.selectDateFilter(filter);
          const hasData = await analyticsPage.hasTeamData();
          if (hasData) {
            console.log(`Found team data with filter: ${filter}`);
            foundData = true;
            break;
          }
          console.log(`No data for "${filter}", trying next...`);
        }

        if (!foundData) {
          console.log("No team data available for any date range — skipping team name validation");
          test.skip();
          return;
        }

        const teamNames = await analyticsPage.getTeamNames();
        console.log("Team names in analytics table:", teamNames);

        const isVisible = teamNames.some((name) => name.includes(expectedTeamName));
        await assert.assertTrue(
          isVisible,
          `Expected team "${expectedTeamName}" to appear in the Analytics team summary table`
        );
      }
    );
  }
);
