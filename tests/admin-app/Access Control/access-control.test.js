/**
 * @module Navigations
 * This test involves admin center pages such as teams, team assistant, Team configuration,
 * Token Request, and Redis cache navigation.
 * @author Lalitha
 */

import { test } from "../../../fixtures/admin-center.fixture";

test.describe("Access Control", { tag: ["@feature=adminCenter-Access-control", "@adminCenterSmoke"] }, () => {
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
    { tag: ["@adminCenterSmoke", "@productionSmoke"] },
    async ({ assert, accessControlPage, page }) => {
      await accessControlPage.pageTitle.waitFor({ state: "visible" });
      await assert.assertElementVisible(accessControlPage.pageTitle);

      // Check if target email exists in the table
      //const emailCell = page.locator(`.divTableCell:has-text("${targetEmail}")`).first();
      // await emailCell.waitFor({ state: "visible", timeout: 10000 });
      //  if (!(await emailCell.isVisible())) {
      //   throw new Error(`Email ${targetEmail} not found in Access Control table`);
      // }
      await accessControlPage.verifyEmailExists(page, targetEmail);

      // Click "Add Super Admin" button
      await page.locator('button.btn.btn-primary:has-text("Add Super Admin")').click();

      // Fill the email input
      await page.locator('input[type="email"][placeholder="Enter email address"]').fill(targetEmail);
      await page.locator('input[type="email"][placeholder="Enter email address"]').press("Enter");
      // Click "Add Super Admin" button in the modal/form
      await page.locator('button.btn.btn-primary:has-text("Add Super Admin")').last().click();

      // Verify error message
      const errorLocator = page.locator("div.toast-body", { hasText: targetEmail });
      await errorLocator.waitFor({ state: "visible" });
      await assert.assertIsTruthy(await errorLocator.isVisible());
    }
  );
});
