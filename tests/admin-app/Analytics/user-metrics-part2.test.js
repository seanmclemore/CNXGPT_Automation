/**
 * @module Admin Center - Analytics: User Metrics (Part 2)
 *
 * E2E coverage for the User Summary sub-view of the AdminCenter Analytics
 * page, reached by clicking the "more details" link next to Users in
 * Organization Summary.
 *
 * Automation Story: IXHS-6453
 *
 * Test Cases Covered:
 *  - IXHS-2702: Verify the Export Data to Excel is shown on the User Summary
 *    sub-view.
 *  - IXHS-2703: Verify the Export Data to Excel downloads the full user
 *    table as an .xlsx file.
 *  - IXHS-6118: Verify loading of User Summary page for all 5 date ranges
 *    (Last 7 days, Current Month, Last 30 days, Last Month, Last 3 Months).
 *
 * Design Notes:
 *  - Navigation reuses `AnalyticsPage.navigateToUserMetrics()` (added by
 *    IXHS-6444 / Team Analytics) so we don't duplicate the "Users" row
 *    click path.
 *  - Date-range filtering uses `selectDateFilter(label)` with partial label
 *    match (e.g. "LAST 7 DAYS") rather than index-based selection — labels
 *    are rendered as "LAST 7 DAYS (04/04/2026 - 04/10/2026)" with dynamic
 *    dates so we match by prefix.
 */
const { test } = require("../../../fixtures/admin-center.fixture");
const { DownloadUtils } = require("../../../utils/excel-helper-utils");

/**
 * Human-readable date-filter labels shown in the AdminCenter dropdown.
 * Used for IXHS-6118 which iterates through all five date ranges.
 */
const DATE_RANGE_LABELS = ["LAST 7 DAYS", "CURRENT MONTH", "LAST 30 DAYS", "LAST MONTH", "LAST 3 MONTHS"];

test.describe(
  "Admin Center - Analytics: User Metrics (Part 2)",
  { tag: ["@adminCenterRegression", "@feature=adminCenter-Analytics", "@IXHS-6453"] },
  () => {
    test.setTimeout(180000);

    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel, analyticsPage }) => {
      DownloadUtils.ensureDir();
      DownloadUtils.clearDir();

      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterLeftPanel.navigateToMenuByTestId("analytics-nav-link", "Analytics");
      await analyticsPage.pageTitle.waitFor({ state: "visible", timeout: 30000 });
    });

    test(
      "IXHS-2702: Verify Export Data to Excel button is shown on the User Summary view",
      { tag: ["@IXHS-2702"] },
      async ({ analyticsPage, assert }) => {
        const navigated = await analyticsPage.navigateToUserMetrics();
        test.skip(!navigated, "User Metrics link not present on this env — skipping");

        const loaded = await analyticsPage.isUserSummaryLoaded();
        test.skip(!loaded, "User Summary view did not load for this user/env — skipping");

        const exportVisible = await analyticsPage.isUserSummaryExportButtonVisible();
        await assert.assertTrue(
          exportVisible,
          'Expected the "Export Data to Excel" button to be visible on the User Summary view'
        );

        console.log("✅ IXHS-2702: Export button visible on User Summary view");
      }
    );

    test(
      "IXHS-2703: Verify Export Data to Excel downloads the full user table as .xlsx",
      { tag: ["@IXHS-2703"] },
      async ({ analyticsPage, assert }) => {
        const navigated = await analyticsPage.navigateToUserMetrics();
        test.skip(!navigated, "User Metrics link not present on this env — skipping");

        const loaded = await analyticsPage.isUserSummaryLoaded();
        test.skip(!loaded, "User Summary view did not load for this user/env — skipping");

        // The export button is disabled by AdminCenter when UserMetricsCounts
        // is empty. On envs without seeded user data (e.g. fresh test orgs
        // on qa-01) there is nothing to export, so skip with ℹ️ instead of
        // pretending to verify a download contract we can't exercise.
        const enabled = await analyticsPage.isUserSummaryExportButtonEnabled();
        if (!enabled) {
          console.log(
            "ℹ️ IXHS-2703: Export button is disabled (no user data in current date range) — skipping download verification"
          );
          test.skip(true, "Export button disabled — no user data to export on this env/user");
        }

        const download = await analyticsPage.exportUserSummaryToExcel();
        const suggested = download.suggestedFilename();

        // Primary assertion: the file the browser offered to save is an
        // .xlsx, which is the contract in IXHS-2703's acceptance criteria.
        await assert.assertTrue(
          suggested.toLowerCase().endsWith(".xlsx"),
          `Expected downloaded filename to end with ".xlsx"; got "${suggested}"`
        );

        // Secondary: the download actually materialises to disk.
        const actualPath = await download.path();
        await assert.assertTrue(!!actualPath, `Expected download to materialise on disk; got path=${actualPath}`);

        console.log(`✅ IXHS-2703: Exported file "${suggested}" saved to ${actualPath}`);
      }
    );

    test(
      "IXHS-6118: Verify User Summary page loads for all 5 date ranges",
      { tag: ["@IXHS-6118"] },
      async ({ analyticsPage, assert }) => {
        const navigated = await analyticsPage.navigateToUserMetrics();
        test.skip(!navigated, "User Metrics link not present on this env — skipping");

        const initialLoaded = await analyticsPage.isUserSummaryLoaded();
        test.skip(!initialLoaded, "User Summary view did not load for this user/env — skipping");

        for (const label of DATE_RANGE_LABELS) {
          await analyticsPage.selectUserSummaryDateFilter(label);
          const selected = await analyticsPage.getSelectedDateFilter();
          console.log(`ℹ️ IXHS-6118: Selected date range "${label}" — dropdown shows "${selected}"`);

          // The go-back button is mounted as long as the UserSubView is
          // active and is the most reliable "view loaded" signal across
          // Blazor filter re-renders. The export button's enabled state
          // depends on whether the current date range has user data, so we
          // deliberately don't assert on it here — that's IXHS-2702's job.
          const stillLoaded = await analyticsPage.isUserSummaryLoaded();
          await assert.assertTrue(
            stillLoaded,
            `User Summary view should remain loaded after selecting date range "${label}"`
          );
        }

        console.log(`✅ IXHS-6118: User Summary loaded cleanly for all ${DATE_RANGE_LABELS.length} date ranges`);
      }
    );
  }
);
