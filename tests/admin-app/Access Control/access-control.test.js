/**
 * @module Accesscontrol
 * This test involves admin center access control.
 * Scenarios: try to add an existing email from super admin and org admin tabs
 * @author Sean Mclemore
 */

import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Access Control duplicate emails",
  { tag: ["@feature=adminCenter-Access-control", "@adminCenterRegression"] },
  () => {
    async function setupAndAssertPageTitle(accessControlPage, assert) {
      await accessControlPage.pageTitle.waitFor({ state: "visible" });
      await assert.assertElementVisible(accessControlPage.pageTitle);
    }

    async function addAdminAndAssertToast(accessControlPage, assert, { email, adminType, toastText, cancel = false }) {
      if (adminType === "org") {
        await accessControlPage.orgAdminTab.click();
      }
      if (cancel) {
        const wasCancelled = await accessControlPage.addAndCancelNewAdmin(email, adminType);
        await assert.assertTrue(wasCancelled, "Admin creation should be cancelled successfully");
      } else {
        await accessControlPage.addNewAdmin(email, adminType);
        const isToastVisible = await accessControlPage.isErrorToastVisible(toastText ?? email);
        await assert.assertIsTruthy(isToastVisible);
      }
    }

    test.beforeEach(async ({ adminCenterLeftPanel, adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterLeftPanel.navigateToMenuByTestId("access-control-nav-link", "Access Control");
    });

    test.afterEach(async ({ adminTab }) => {
      await adminTab.close();
    });

    test(
      "IXHS-2712: Add existing super admin",
      { tag: ["@adminCenterSmoke"] },
      async ({ assert, accessControlPage }) => {
        await setupAndAssertPageTitle(accessControlPage, assert);
        const firstEmail = await accessControlPage.firstEmail.textContent();
        await addAdminAndAssertToast(accessControlPage, assert, { email: firstEmail, adminType: "super" });
      }
    );

    test(
      "IXHS-2792: Add invalid super admin",
      { tag: ["@adminCenterSmoke"] },
      async ({ assert, accessControlPage }) => {
        await setupAndAssertPageTitle(accessControlPage, assert);
        await addAdminAndAssertToast(accessControlPage, assert, {
          email: "sdfsdf",
          adminType: "super",
          toastText: "Please enter a valid email address",
        });
      }
    );

    test("IXHS-3061: Add a super admin and cancel it", async ({ assert, accessControlPage }) => {
      await setupAndAssertPageTitle(accessControlPage, assert);
      await addAdminAndAssertToast(accessControlPage, assert, {
        email: "example@example.com",
        adminType: "super",
        cancel: true,
      });
    });

    test("IXHS-2793: Add existing org admin", async ({ assert, accessControlPage }) => {
      await setupAndAssertPageTitle(accessControlPage, assert);
      const firstEmail = await accessControlPage.firstEmail.textContent();
      await addAdminAndAssertToast(accessControlPage, assert, { email: firstEmail, adminType: "org" });
    });

    test("IXHS-2869: Add an invalid org admin", async ({ assert, accessControlPage }) => {
      await setupAndAssertPageTitle(accessControlPage, assert);
      await addAdminAndAssertToast(accessControlPage, assert, {
        email: "sdfsdf",
        adminType: "org",
        toastText: "Please enter a valid email address",
      });
    });
  }
);
