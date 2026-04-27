/**
 * @module Token Balance Notification
 *
 * Automation Story: IXHS-1024
 * Test Cases Covered:
 *  - IXHS-9107: Verify token balance notification toast appears when balance crosses the threshold
 *
 * Requires MONGO_URI in .env pointing at the target environment's database.
 * Skips gracefully when MONGO_URI is not set or when no Balance document exists for the user.
 */
import { test } from "../../../fixtures/base.fixture";
import { getTokenCredits, setTokenCredits } from "../../../utils/balance-helper.js";

test.describe("Token balance — notification toast", { tag: ["@cnxchatRegression", "@feature=general"] }, () => {
  test.setTimeout(60000);

  const cleanup = { savedTokenCredits: null, testUserId: null, testOrgId: null };

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton("no");
  });

  test.afterEach(async () => {
    if (cleanup.savedTokenCredits !== null && cleanup.testUserId && cleanup.testOrgId && process.env.MONGO_URI) {
      try {
        await setTokenCredits(process.env.MONGO_URI, cleanup.testUserId, cleanup.testOrgId, cleanup.savedTokenCredits);
        console.log(`Restored tokenCredits for user ${cleanup.testUserId}: ${cleanup.savedTokenCredits}`);
      } catch (e) {
        console.log(`Cleanup failed — could not restore tokenCredits: ${e.message}`);
      }
    }
    cleanup.savedTokenCredits = null;
    cleanup.testUserId = null;
    cleanup.testOrgId = null;
  });

  test(
    "IXHS-9107: Verify token balance notification toast appears when balance crosses the threshold",
    { tag: ["@IXHS-1024"] },
    async ({ page, assert }) => {
      if (!process.env.MONGO_URI) {
        console.log("ℹ️ IXHS-9107: MONGO_URI not set — cannot manipulate token balance; skipping test");
        return;
      }

      const baseUrl = page.url().split("/").slice(0, 3).join("/");

      const userResponse = await page.request.get(`${baseUrl}/api/user`);
      await assert.assertTrue(userResponse.ok(), "GET /api/user should succeed");
      const user = await userResponse.json();
      cleanup.testUserId = user.id;
      cleanup.testOrgId = user.orgId;
      console.log(`Test user: ${cleanup.testUserId}, org: ${cleanup.testOrgId}`);

      const configResponse = await page.request.get(`${baseUrl}/api/config`);
      if (!configResponse.ok()) {
        console.log(`ℹ️ IXHS-9107: /api/config returned ${configResponse.status()} — skipping test`);
        return;
      }
      const config = await configResponse.json();
      const threshold = config.notifyOnBalanceThreshold;
      if (!threshold) {
        console.log("ℹ️ IXHS-9107: notifyOnBalanceThreshold not set in startup config — skipping test");
        return;
      }
      console.log(`Notification threshold: ${threshold}%`);

      cleanup.savedTokenCredits = await getTokenCredits(process.env.MONGO_URI, cleanup.testUserId, cleanup.testOrgId);
      if (cleanup.savedTokenCredits === null) {
        console.log("ℹ️ IXHS-9107: No Balance document found for this user — skipping test");
        return;
      }
      console.log(`Saved tokenCredits: ${cleanup.savedTokenCredits}`);

      // Set tokenCredits to 1 — usedBalance becomes ~100%, exceeding any threshold.
      // Keeping it > 0 ensures hasBalance=true so the percentage toast fires
      // (not the "balance exceeded" error toast).
      await setTokenCredits(process.env.MONGO_URI, cleanup.testUserId, cleanup.testOrgId, 1);
      console.log("Set tokenCredits to 1");

      await page.reload();
      await page.waitForLoadState("domcontentloaded");

      const toast = page.locator("[role='alert']").filter({ hasText: "% of your allotted tokens" });
      await toast.waitFor({ state: "visible", timeout: 10000 });
      const toastText = await toast.textContent();
      await assert.assertTextToContain(
        toastText,
        threshold.toString(),
        "Toast should reference the configured threshold percentage"
      );

      console.log(`✅ IXHS-9107: Token balance notification toast appeared: "${toastText}"`);
    }
  );
});
