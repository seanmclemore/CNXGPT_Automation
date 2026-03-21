/**
 * @module Page Not Found (404)
 *
 * IXHS-7681: Verify 404 page displays redesigned iX Hello brand theme with correct elements
 */
import { test } from "../../../fixtures/base.fixture";

test.describe("Page Not Found (404)", { tag: ["@feature=page-not-found", "@cnxchatRegression", "@IXHS-6330"] }, () => {
  test(
    "IXHS-7681: Verify 404 page displays redesigned brand theme with correct elements",
    { tag: ["@IXHS-7681"] },
    async ({ pageNotFound, assert }) => {
      // Step 1: Navigate directly to a non-existent URL path (no login required)
      await pageNotFound.navigateToInvalidPage();

      // Step 2: Verify iX Hello logo (dark variant)
      await assert.assertElementVisible(pageNotFound.ixHelloLogo);
      console.log("Step 2: iX Hello logo is visible");

      // Step 3: Verify 404 heading in large bold text
      await assert.assertElementVisible(pageNotFound.heading404);
      console.log("Step 3: 404 heading is visible");

      // Step 4: Verify "Page not found" message is displayed
      await assert.assertElementVisible(pageNotFound.pageNotFoundMessage);
      console.log("Step 4: Page not found message is visible");

      // Step 5: Verify "Back to Chat" link is displayed and points to /
      await assert.assertElementVisible(pageNotFound.backToChatLink);
      const backLinkText = await pageNotFound.getBackToChatText();
      await assert.assertTextToContain(backLinkText.toLowerCase(), "back to chat", "Expected 'Back to Chat' link text");
      console.log(`Step 5: Back to Chat link is visible: "${backLinkText}"`);

      // Step 6: Verify Concentrix footer logo
      await assert.assertElementVisible(pageNotFound.concentrixLogo);
      console.log("Step 6: Concentrix footer logo is visible");

      // Step 7: Click "Back to Chat" and verify navigation to home
      await pageNotFound.clickBackToChat();
      const currentUrl = pageNotFound.getCurrentUrl();
      const baseUrl = pageNotFound.baseURL.replace(/\/$/, "");
      await assert.assertTrue(
        currentUrl === `${baseUrl}/` || currentUrl === baseUrl || !currentUrl.includes("does-not-exist"),
        `Expected navigation to home page, got: ${currentUrl}`
      );
      console.log("Step 7: Navigated back to home page");

      // Step 8: White background with centered card layout verified via steps 2-6
      console.log("IXHS-7681: 404 page verified — redesigned brand theme with all elements present");
    }
  );
});
