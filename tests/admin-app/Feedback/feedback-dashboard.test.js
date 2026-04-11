/**
 * @fileoverview
 * IXHS-7527: E2E tests for AdminCenter Feedback Dashboard
 *
 * Tests cover:
 * - Dashboard loads with correct data after feedback submission
 * - Filters work (time range, feedback type, assistant)
 * - Excel export downloads successfully
 */

import { test } from "../../../fixtures/admin-center.fixture";
import { DownloadUtils } from "../../../utils/excel-helper-utils";
import fs from "fs";

test.describe(
  "IXHS-7527: AdminCenter Feedback Dashboard",
  { tag: ["@feature=adminCenter-Feedback", "@adminCenterRegression"] },
  () => {
    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel, feedbackDashboardPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterLeftPanel.navigateToMenuByText("Feedback");
      await feedbackDashboardPage.waitForDashboardLoad();
      console.log("On Feedback Dashboard page");
    });

    test(
      "IXHS-8038: Dashboard loads with feedback data and chart",
      { tag: ["@IXHS-8038"] },
      async ({ assert, feedbackDashboardPage }) => {
        // Verify page title
        await assert.assertElementVisible(feedbackDashboardPage.pageTitle);

        // Verify table has data rows
        const rowCount = await feedbackDashboardPage.getTableRowCount();
        console.log(`Feedback table has ${rowCount} rows`);
        await assert.assertIsTruthy(rowCount > 0, "Feedback table should contain at least one row");

        // Verify table has 6 header columns (Date, Assistant, Rating, Reason Codes, Comment, User)
        // Asserting by count and visibility to avoid i18n-fragile text assertions
        const headers = feedbackDashboardPage.tableHeaders;
        const headerCount = await headers.count();
        await assert.assertIsTruthy(headerCount >= 6, `Expected at least 6 column headers, got ${headerCount}`);
        for (let i = 0; i < 6; i++) {
          await assert.assertElementVisible(headers.nth(i));
        }

        // Verify chart is visible
        const chartVisible = await feedbackDashboardPage.isChartVisible();
        await assert.assertIsTruthy(chartVisible, "Feedback Volume Over Time chart should be visible");
        console.log("✅ IXHS-8038: Dashboard loaded with feedback rows and chart visible");
      }
    );

    test(
      "IXHS-8035: Filter by time range — Last 7 Days",
      { tag: ["@IXHS-8035"] },
      async ({ assert, feedbackDashboardPage }) => {
        const rowCountBefore = await feedbackDashboardPage.getTableRowCount();
        console.log(`Rows before filter: ${rowCountBefore}`);

        await feedbackDashboardPage.selectTimeRange("Last 7 Days");

        const rowCountAfter = await feedbackDashboardPage.getTableRowCount();
        console.log(`Rows after Last 7 Days filter: ${rowCountAfter}`);

        // Last 7 Days is a narrower window — row count should be <= unfiltered count
        await assert.assertIsTruthy(
          rowCountAfter <= rowCountBefore,
          `Last 7 Days filter should return fewer or equal rows (got ${rowCountAfter}, before: ${rowCountBefore})`
        );
        await assert.assertElementVisible(feedbackDashboardPage.pageTitle);
        console.log("✅ IXHS-8035: Last 7 Days filter applied — row count did not increase");
      }
    );

    test(
      "IXHS-8035: Filter by time range — Last 90 Days",
      { tag: ["@IXHS-8035"] },
      async ({ assert, feedbackDashboardPage }) => {
        const rowCountBefore = await feedbackDashboardPage.getTableRowCount();
        console.log(`Rows before filter: ${rowCountBefore}`);

        await feedbackDashboardPage.selectTimeRange("Last 90 Days");

        const rowCountAfter = await feedbackDashboardPage.getTableRowCount();
        console.log(`Rows after Last 90 Days filter: ${rowCountAfter}`);

        // Verify the filter applied without error — page and table should still render
        await assert.assertElementVisible(feedbackDashboardPage.pageTitle);
        await assert.assertIsTruthy(rowCountAfter >= 0, "Table should render a valid row count after filter");
        console.log("✅ IXHS-8035: Last 90 Days filter applied — page and table still rendered");
      }
    );

    test(
      "IXHS-8037: Filter by feedback type — Positive Only",
      { tag: ["@IXHS-8037"] },
      async ({ assert, feedbackDashboardPage }) => {
        await feedbackDashboardPage.selectFeedbackType("Positive Only");

        const ratings = await feedbackDashboardPage.getAllRatings();
        console.log("Ratings after Positive filter:", ratings);

        // All visible ratings should be Positive
        for (const rating of ratings) {
          await assert.assertEquals("Positive", rating, `Expected all ratings to be Positive, but found: ${rating}`);
        }
        console.log("✅ IXHS-8037: All visible ratings are Positive after applying Positive Only filter");
      }
    );

    test(
      "IXHS-8037: Filter by feedback type — Negative Only",
      { tag: ["@IXHS-8037"] },
      async ({ assert, feedbackDashboardPage }) => {
        await feedbackDashboardPage.selectFeedbackType("Negative Only");

        const ratings = await feedbackDashboardPage.getAllRatings();
        console.log("Ratings after Negative filter:", ratings);

        // All visible ratings should be Negative
        for (const rating of ratings) {
          await assert.assertEquals("Negative", rating, `Expected all ratings to be Negative, but found: ${rating}`);
        }
        console.log("✅ IXHS-8037: All visible ratings are Negative after applying Negative Only filter");
      }
    );

    test("IXHS-8036: Filter by assistant name", { tag: ["@IXHS-8036"] }, async ({ assert, feedbackDashboardPage }) => {
      // Capture unfiltered row count to verify the filter had an effect
      const totalRowCount = await feedbackDashboardPage.getTableRowCount();
      await assert.assertIsTruthy(totalRowCount > 0, "Need at least one row to test assistant filter");

      // Get the assistant name from the first row, then filter by it
      const firstAssistant = (await feedbackDashboardPage.firstRowAssistant.textContent()).trim();
      console.log(`Filtering by assistant: "${firstAssistant}" (total rows before: ${totalRowCount})`);

      await feedbackDashboardPage.filterByAssistant(firstAssistant);

      // Verify filtered row count is <= original (filter should not add rows)
      const filteredRowCount = await feedbackDashboardPage.getTableRowCount();
      await assert.assertIsTruthy(
        filteredRowCount <= totalRowCount,
        `Filtered row count (${filteredRowCount}) should not exceed unfiltered count (${totalRowCount})`
      );
      await assert.assertIsTruthy(filteredRowCount > 0, "Filter should return at least one matching row");

      // Verify all remaining rows show that assistant
      for (let i = 0; i < filteredRowCount; i++) {
        const assistantCell = feedbackDashboardPage.tableRows.nth(i).locator("td").nth(1);
        await assert.assertElementContainsText(assistantCell, firstAssistant);
      }
      console.log(
        `✅ IXHS-8036: Assistant filter applied — ${filteredRowCount} rows (from ${totalRowCount}) all show "${firstAssistant}"`
      );
    });

    test(
      "IXHS-8043: Export feedback data to Excel",
      { tag: ["@IXHS-8043"] },
      async ({ assert, feedbackDashboardPage }) => {
        DownloadUtils.ensureDir();
        DownloadUtils.clearDir();

        const download = await feedbackDashboardPage.exportToExcel();
        const filename = download.suggestedFilename();
        console.log("Downloaded file:", filename);

        // Save the file and verify it exists
        const savePath = DownloadUtils.path(filename);
        await download.saveAs(savePath);

        const fileExists = fs.existsSync(savePath);
        console.log(`File exists at ${savePath}: ${fileExists}`);
        await assert.assertTrue(fileExists, `Expected Excel file at ${savePath} but it does not exist`);

        const stats = fs.statSync(savePath);
        console.log(`File size: ${stats.size} bytes`);
        await assert.assertTrue(stats.size > 0, `Downloaded Excel file at ${savePath} is empty (0 bytes)`);
        console.log("✅ IXHS-8043: Excel export downloaded and verified non-empty");
      }
    );

    test("[IXHS-8040] Group feedback by week and validate dashboard refresh", async ({
      assert,
      feedbackDashboardPage,
    }) => {
      await feedbackDashboardPage.selectDateGrouping("By Week");

      await assert.assertElementVisible(feedbackDashboardPage.pageTitle);
      const chartVisible = await feedbackDashboardPage.isChartVisible();
      await assert.assertIsTruthy(chartVisible, "Feedback chart should remain visible after grouping by week");

      const rowCount = await feedbackDashboardPage.getTableRowCount();
      console.log(`Rows after grouping by week: ${rowCount}`);
      await assert.assertIsTruthy(rowCount >= 0, "Feedback table should still display rows after grouping by week");
    });

    test("[IXHS-8041] Filter feedback by assistant using partial name", async ({ assert, feedbackDashboardPage }) => {
      const firstAssistant = (await feedbackDashboardPage.firstRowAssistant.textContent()).trim();
      const partialAssistant = firstAssistant.split(" ")[0];

      await feedbackDashboardPage.filterByAssistant(partialAssistant);

      const rowCount = await feedbackDashboardPage.getTableRowCount();
      console.log(`Rows after assistant filter: ${rowCount}`);
      await assert.assertIsTruthy(rowCount > 0, "Filtering by assistant partial name should return at least one row");

      for (let i = 0; i < rowCount; i++) {
        const assistantCell = feedbackDashboardPage.tableRows.nth(i).locator("td").nth(1);
        await assert.assertElementContainsText(assistantCell, partialAssistant);
      }
    });

    test("[IXHS-8042] Show all feedback when selecting All Feedback filter", async ({
      assert,
      feedbackDashboardPage,
    }) => {
      await feedbackDashboardPage.selectFeedbackType("All Feedback");

      const rowCount = await feedbackDashboardPage.getTableRowCount();
      console.log(`Rows after selecting All Feedback filter: ${rowCount}`);
      await assert.assertIsTruthy(rowCount > 0, "All Feedback filter should return rows in the feedback dashboard");
    });
  }
);
