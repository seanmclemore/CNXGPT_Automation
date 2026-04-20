/**
 * @module Admin Center - Analytics - Data Display
 *
 * Verifies that analytics data displays correctly for organizations
 * with conversation activity. Navigates to the Analytics tab and
 * confirms that data (team rows) is visible for the default date range.
 *
 * Automation Story: IXHS-6441
 *
 * Test Cases Covered:
 *  - IXHS-5931: Verify analytics data displays correctly for organizations
 *               with conversation activity
 */
import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Admin Center - Analytics - Data Display",
  { tag: ["@adminCenterRegression", "@feature=adminCenter-Analytics"] },
  () => {
    test.setTimeout(120000);

    test.beforeEach(async ({ adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
    });

    test(
      "IXHS-5931: Verify analytics data displays correctly for organizations with conversation activity",
      { tag: ["@IXHS-6441"] },
      async ({ adminCenterLeftPanel, analyticsPage, assert }) => {
        // Navigate to the Analytics tab
        await adminCenterLeftPanel.navigateToMenuByTestId("analytics-nav-link", "Analytics");

        // Verify analytics data is visible (at least one team row is shown)
        const hasData = await analyticsPage.hasAnalyticsData();
        await assert.assertTrue(
          hasData,
          "Analytics page should display data for an organization with conversation activity"
        );
      }
    );
  }
);
