/**
 * @module Chat History — Time Period Grouping
 *
 * Tests that conversations are grouped by time period in the sidebar.
 *
 * Test Cases Covered:
 * - IXHS-1369: Verify conversation should be grouped by time period Today, Yesterday, Last Week, and Last Month
 *
 * Automation Story: IXHS-6501
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6501
 */
import { test } from "../../../fixtures/base.fixture";

const EXPECTED_TIME_BUCKETS = ["Today", "Yesterday", "Last Week", "Last Month"];

test.describe("Chat History — Time Period Grouping", { tag: ["@feature=conversations", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton("no");
  });

  test(
    "IXHS-1369: Verify conversations are grouped by time period",
    { tag: ["@IXHS-1369"] },
    async ({ chatHistory, assert }) => {
      // Step 1: User is on the home page (handled by beforeEach login)

      // Step 2: Verify conversation groups have valid time period headings
      await chatHistory.verifyBucketHeadingsAreValid(assert, EXPECTED_TIME_BUCKETS);

      // Verify all displayed buckets have at least one conversation
      await chatHistory.verifyAllBucketsHaveConversations(assert);

      console.log("IXHS-1369: Conversations are grouped by valid time periods");
    }
  );
});
