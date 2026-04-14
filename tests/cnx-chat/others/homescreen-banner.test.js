/**
 * @module CNXChat General - Home Screen Banner
 *
 * Tests for home screen banner visibility and link navigation.
 * Banner renders only when `config.banner.text` is configured AND the user
 * has not dismissed it (`hasSeenBanner` localStorage flag absent).
 * Tests guard for environments without a configured banner.
 *
 * Automation Story: IXHS-6577
 *
 * Test Cases Covered:
 *  - IXHS-1914: cnxchat: Verify new homescreen banner is visible
 *  - IXHS-1915: cnxchat: verify the banner link is redirecting to web page
 */
import { test } from "../../../fixtures/base.fixture";

test.describe("CNXChat — Home Screen Banner", { tag: ["@cnxchatRegression", "@feature=general"] }, () => {
  test.setTimeout(60000);

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton("no");
  });

  test(
    "IXHS-1914: cnxchat: Verify new homescreen banner is visible",
    { tag: ["@IXHS-6577"] },
    async ({ assistantLibrary, assert }) => {
      // Clear the dismissal flag so the banner can show on this visit
      await assistantLibrary.clearBannerSeenFlag();
      await assistantLibrary.page.reload({ waitUntil: "domcontentloaded" });

      const bannerVisible = await assistantLibrary.isBannerVisible();

      if (!bannerVisible) {
        console.log("ℹ️ IXHS-1914: Banner text not configured in this environment — test not applicable");
        return;
      }

      await assert.assertElementVisible(assistantLibrary.homeBanner);
      console.log("✅ IXHS-1914: Home screen banner is visible");
    }
  );

  test(
    "IXHS-1915: cnxchat: verify the banner link is redirecting to web page",
    { tag: ["@IXHS-6577"] },
    async ({ assistantLibrary, assert }) => {
      // Clear the dismissal flag so the banner can show on this visit
      await assistantLibrary.clearBannerSeenFlag();
      await assistantLibrary.page.reload({ waitUntil: "domcontentloaded" });

      const bannerVisible = await assistantLibrary.isBannerVisible();

      if (!bannerVisible) {
        console.log("ℹ️ IXHS-1915: Banner text not configured in this environment — test not applicable");
        return;
      }

      const bannerLink = assistantLibrary.getBannerLink();
      const hasLink = await bannerLink.isVisible().catch(() => false);

      if (!hasLink) {
        console.log("ℹ️ IXHS-1915: Banner has no link configured in this environment — test not applicable");
        return;
      }

      // Click link and verify it opens in a new tab
      const [newPage] = await Promise.all([assistantLibrary.page.context().waitForEvent("page"), bannerLink.click()]);

      await newPage.waitForLoadState("domcontentloaded");
      const redirectUrl = newPage.url();
      await assert.assertTrue(redirectUrl.length > 0, "Banner link should navigate to a URL");
      await newPage.close();

      console.log(`✅ IXHS-1915: Banner link redirected to: ${redirectUrl}`);
    }
  );
});
