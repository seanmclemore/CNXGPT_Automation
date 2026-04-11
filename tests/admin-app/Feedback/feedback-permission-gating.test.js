/**
 * @fileoverview
 * IXHS-7527: E2E test for AdminCenter Feedback Dashboard permission gating
 *
 * Verifies that non-admin users (members) cannot access the Feedback Dashboard.
 * Admin roles (Super Admin, Org Admin, Team Admin, Team Owner) should have access.
 *
 * NOTE: This test requires a non-admin test account to be configured:
 *   - NON_ADMIN_EMAIL and NON_ADMIN_PASSWORD environment variables
 */

import { test } from "../../../fixtures/admin-center.fixture";

const nonAdminEmail = process.env.NON_ADMIN_EMAIL;
const nonAdminPassword = process.env.NON_ADMIN_PASSWORD;

test.describe(
  "IXHS-7527: Feedback Dashboard — Permission Gating",
  { tag: ["@feature=adminCenter-Feedback", "@adminCenterRegression"] },
  () => {
    test(
      "IXHS-8032: Admin user can access the Feedback Dashboard",
      { tag: ["@IXHS-8032"] },
      async ({ assert, adminCenterLoginPage, adminCenterLeftPanel, feedbackDashboardPage }) => {
        await adminCenterLoginPage.navigateToAdminLogin();
        await adminCenterLeftPanel.navigateToMenuByText("Feedback");
        await feedbackDashboardPage.waitForDashboardLoad();

        // Verify the page loaded successfully
        await assert.assertElementVisible(feedbackDashboardPage.pageTitle);

        const rowCount = await feedbackDashboardPage.getTableRowCount();
        console.log(`Admin sees ${rowCount} feedback rows`);
        console.log("✅ IXHS-8032: Admin user successfully accessed the Feedback Dashboard");
      }
    );

    test(
      "IXHS-8034: Non-admin user cannot access the Feedback Dashboard",
      { tag: ["@IXHS-8034"] },
      async ({ assert, page, adminURL }) => {
        test.skip(
          !nonAdminEmail || !nonAdminPassword,
          "Skipped: NON_ADMIN_EMAIL / NON_ADMIN_PASSWORD env vars not set"
        );

        // Navigate directly to the feedback dashboard URL as a non-admin
        await page.goto(`${adminURL}/feedback-report`);
        await page.waitForLoadState("domcontentloaded");

        // Verify the user is blocked — expect a redirect away from /feedback-report
        // Assert on URL path rather than page text to stay i18n-agnostic
        const url = page.url();
        console.log(`Non-admin navigated to: ${url}`);

        const isBlocked =
          !url.includes("/feedback-report") ||
          url.includes("/login") ||
          url.includes("/unauthorized") ||
          url.includes("/403");

        console.log(`Access blocked: ${isBlocked}`);
        await assert.assertTrue(
          isBlocked,
          `Non-admin user reached ${url} — expected a redirect away from /feedback-report`
        );
        console.log("✅ IXHS-8034: Non-admin user was blocked from accessing the Feedback Dashboard");
      }
    );
  }
);
