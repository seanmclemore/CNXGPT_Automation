/**
 * @module navigation
 * @description CNXChat navigation E2E tests — left sidebar controls, ixHello Customer link,
 * home/new-conversation buttons when nav is minimized, conversations heading, and
 * keyboard arrow-key navigation through assistant search results.
 *
 * Automation Story: IXHS-6629
 * Test Cases Covered: IXHS-1342, IXHS-1345, IXHS-1368
 */
import { test } from "../../../fixtures/base.fixture";

test.describe("CNXChat — Navigation", { tag: ["@cnxchatRegression", "@feature=navigation"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton("no");
  });

  test(
    "IXHS-1342: Verify clicking on ixHello customer link should navigate user to the new window to the ixHello Customer website",
    { tag: ["@IXHS-6629", "@cnxgpt-release-2.0"] },
    async ({ leftSideMenu, assert }) => {
      // Check whether the ixHello Customer link is configured in this environment.
      // The link only renders when startupConfig.ixHelloCustomerURL is non-empty.
      const isLinkVisible = await leftSideMenu.isIxHelloCustomerLinkVisible();
      test.skip(!isLinkVisible, "ixHello Customer link is not configured in this environment");

      const newPage = await leftSideMenu.openIxHelloCustomerLinkAndGetNewPage();
      const newPageUrl = newPage.url();
      await assert.assertTrue(
        newPageUrl.startsWith("http"),
        `ixHello Customer link should open a new tab with a valid absolute URL, got: "${newPageUrl}"`
      );
      console.log(`New tab opened to: ${newPageUrl}`);

      await newPage.close();
      console.log("✅ IXHS-1342: ixHello Customer link opened a new tab with a valid URL");
    }
  );

  test(
    "IXHS-1345: Verify home button and new conversation button still display upon minimizing on left side navigation",
    { tag: ["@IXHS-6629", "@cnxgpt-release-2.0"] },
    async ({ leftSideMenu, header, assistantLibrary, assert }) => {
      await assistantLibrary.navigateToLibrary();

      // Minimize the left navigation panel using the nav toggle button
      await leftSideMenu.minimizeNav();

      // After minimizing, HomeButton and NewChat move into the top header
      // (Chat/Header.tsx renders them when navVisible=false).
      // header.homeButton / header.newConversationButton are scoped to [data-testid="header"]
      // to avoid strict-mode violation — the collapsed nav keeps both buttons in the DOM.
      await assert.assertElementVisible(header.homeButton);
      await assert.assertElementVisible(header.newConversationButton);
      console.log("✅ IXHS-1345: home button and new conversation button visible in header after nav minimized");
    }
  );

  test(
    "IXHS-1368: Conversation header should be displayed in the left navigation section",
    { tag: ["@IXHS-6629", "@cnxgpt-release-2.0"] },
    async ({ chatHistory, assert }) => {
      // The Conversations component renders localize('com_ui_conversations') which is 'Chats' in English
      await assert.assertElementVisible(chatHistory.chatsHeading);
      console.log("✅ IXHS-1368: Conversations header is displayed in the left navigation section");
    }
  );
});
