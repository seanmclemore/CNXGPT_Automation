/**
 * @module Help / Support
 *
 * IXHS-1339: Verify SolvNow ticket link is shown for Concentrix users in the help dialog
 * IXHS-1340: Verify support email is shown for non-Concentrix users in the help dialog
 */
import { test } from "../../../fixtures/base.fixture";

test.describe("Help / Support", { tag: ["@feature=helpSupport", "@cnxchatRegression", "@IXHS-6604"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test(
    "IXHS-1339, IXHS-1340: Verify help dialog shows appropriate support option based on user type",
    {},
    async ({ helpDialog, assert }) => {
      // Open the help dialog
      await helpDialog.open();
      await assert.assertElementVisible(helpDialog.dialogContent);

      // Check which user type we're dealing with
      const isConcentrix = await helpDialog.concentrixLink.isVisible().catch(() => false);
      const isNonConcentrix = await helpDialog.nonConcentrixLink.isVisible().catch(() => false);

      if (isConcentrix) {
        // IXHS-1339: Concentrix user — verify SolvNow ticket link
        await assert.assertElementVisible(helpDialog.concentrixLink);
        await assert.assertElementVisible(helpDialog.concentrixInfo);

        const href = await helpDialog.concentrixLink.getAttribute("href");
        await assert.assertIsTruthy(href, "Concentrix support link should have an href");
        console.log(`IXHS-1339: Concentrix support link visible — href: "${href}"`);

        // Non-Concentrix link should NOT be visible
        await assert.assertFalse(isNonConcentrix, "Non-Concentrix link should not be visible for Concentrix users");
        console.log("IXHS-1340: Non-Concentrix support email correctly hidden for Concentrix user");
      } else if (isNonConcentrix) {
        // IXHS-1340: Non-Concentrix user — verify support email
        await assert.assertElementVisible(helpDialog.nonConcentrixLink);
        await assert.assertElementVisible(helpDialog.nonConcentrixInfo);

        const href = await helpDialog.nonConcentrixLink.getAttribute("href");
        await assert.assertIsTruthy(href, "Non-Concentrix support link should have an href");
        await assert.assertTrue(href.startsWith("mailto:"), `Expected mailto link, got "${href}"`);
        console.log(`IXHS-1340: Non-Concentrix support email visible — href: "${href}"`);

        // Concentrix link should NOT be visible
        await assert.assertFalse(isConcentrix, "Concentrix link should not be visible for non-Concentrix users");
        console.log("IXHS-1339: Concentrix SolvNow link correctly hidden for non-Concentrix user");
      } else {
        await assert.assertFail("Neither Concentrix nor non-Concentrix support link is visible in help dialog");
      }

      // Verify the user guide section is also present
      await assert.assertElementVisible(helpDialog.userGuideInfo);
      console.log("User guide info section is visible in help dialog");
    }
  );
});
