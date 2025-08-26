/**
 * @module Navigations
 * This test involves admin center pages such as teams, team assistant, Team configuration,
 * Token Request, and Redis cache navigation.
 * @author Lalitha
 */

import { test } from "../../../fixtures/admin-center.fixture";

test.describe("Access Control", { tag: ["@feature=adminCenter-Access-control"] }, () => {
  const targetEmail = "bharathsimha.koneti@concentrix.com";

  test.beforeEach(async ({ adminCenterLeftPanel, adminCenterLoginPage }) => {
    await adminCenterLoginPage.navigateToAdminLogin();
    await adminCenterLeftPanel.navigateToMenuByTestId("access-control-nav-link");
  });

  test.afterEach(async ({ adminTab }) => {
    await adminTab.close();
  });

  test(
    "IXHS-2712: Add existing super admin",
    { tag: ["@productionSmoke"] },
    async ({ assert, accessControlPage, page }) => {
      await accessControlPage.pageTitle.waitFor({ state: "visible" });
      await assert.assertElementVisible(accessControlPage.pageTitle);

      await accessControlPage.verifyEmailExists(targetEmail);

      await accessControlPage.addNewSuperAdmin(targetEmail);

      // Verify error message
      const errorLocator = page.locator("div.toast-body", { hasText: targetEmail });
      await errorLocator.waitFor({ state: "visible" });
      await assert.assertIsTruthy(await errorLocator.isVisible());
    }
  );
});
