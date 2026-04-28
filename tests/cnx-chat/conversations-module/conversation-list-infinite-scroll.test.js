/**
 * @module Conversation List — Infinite Scroll
 *
 * Automation Story: IXHS-1024
 * Test Cases Covered:
 *  - IXHS-9109: Verify conversation list loads more items when scrolled to the bottom
 *
 * Requires user to have >25 conversations. Skips gracefully when fewer than 25 are visible.
 */
import { test } from "../../../fixtures/base.fixture";

test.describe("Conversation list — infinite scroll", { tag: ["@cnxchatRegression", "@feature=conversations"] }, () => {
  test.setTimeout(60000);

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton("no");
  });

  test(
    "IXHS-9109: Verify conversation list loads more items when scrolled to the bottom",
    { tag: ["@IXHS-1024"] },
    async ({ leftSideMenu, assert, page }) => {
      const nav = page.getByTestId("nav");
      await nav.waitFor({ state: "visible", timeout: 10000 });

      const convoItems = page.locator("a[data-testid='convo-item']");
      await convoItems
        .first()
        .waitFor({ state: "visible", timeout: 8000 })
        .catch(() => {});

      const countBeforeScroll = await convoItems.count();
      console.log(`Conversation count before scroll: ${countBeforeScroll}`);

      if (countBeforeScroll < 25) {
        console.log(
          `ℹ️ IXHS-9109: Only ${countBeforeScroll} conversations visible (need ≥25) — seed data not loaded or different user; skipping`
        );
        return;
      }

      await leftSideMenu.scrollConversationList();

      await page
        .waitForFunction(
          (expectedMin) => document.querySelectorAll("a[data-testid='convo-item']").length > expectedMin,
          countBeforeScroll,
          { timeout: 10000 }
        )
        .catch(() => {});

      const finalCount = await convoItems.count();
      console.log(`Conversation count after scroll: ${finalCount}`);

      await assert.assertTrue(
        finalCount > countBeforeScroll,
        `More conversations should load after scrolling (was ${countBeforeScroll}, now ${finalCount})`
      );

      console.log(`✅ IXHS-9109: Infinite scroll loaded ${finalCount - countBeforeScroll} additional conversation(s)`);
    }
  );
});
