import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Access Control - Bulk User Roles Removal",
  { tag: ["@feature=access-control", "@adminCenterRegression"] },
  () => {
    test.describe.configure({ mode: "serial" });

    const generateEmail = (prefix) => `${prefix}.${Date.now()}@concentrix.com`;

    let createdEmails = [];

    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterLeftPanel.navigateToMenuByTestId("access-control-nav-link", "Access Control");
    });

    test.afterEach(async ({ accessControlPage }) => {
      for (const email of createdEmails) {
        try {
          await accessControlPage.deleteAdminByEmail(email);
          console.log(`Cleanup: deleted admin "${email}"`);
        } catch (e) {
          console.warn(`Cleanup: "${email}" may already be removed — ${e.message}`);
        }
      }
      createdEmails = [];
    });

    test(
      "IXHS-2870: Allow Bulk User Roles removal for Super Admin",
      { tag: ["@IXHS-6413"] },
      async ({ assert, accessControlPage }) => {
        // ARRANGE - create 2 super admins
        const email1 = generateEmail("bulk-super-a");
        const email2 = generateEmail("bulk-super-b");
        createdEmails = [email1, email2];

        await accessControlPage.addNewAdmin(email1, "super");
        await accessControlPage.verifyEmailExists(email1);
        console.log(`Created super admin: ${email1}`);

        await accessControlPage.addNewAdmin(email2, "super");
        await accessControlPage.verifyEmailExists(email2);
        console.log(`Created super admin: ${email2}`);

        // ACT - select both rows and bulk remove. Clear the cleanup list *before*
        // the assertions so afterEach does not try to delete already-removed rows.
        await accessControlPage.bulkRemoveAdminsByEmail([email1, email2]);
        createdEmails = [];

        // ASSERT - both admins are no longer visible in the table
        const email1Visible = await accessControlPage.page
          .locator(`.divTableCell:has-text("${email1}")`)
          .isVisible()
          .catch(() => false);
        const email2Visible = await accessControlPage.page
          .locator(`.divTableCell:has-text("${email2}")`)
          .isVisible()
          .catch(() => false);

        await assert.assertFalse(email1Visible, `${email1} should not be visible after bulk removal`);
        await assert.assertFalse(email2Visible, `${email2} should not be visible after bulk removal`);

        console.log("✅ IXHS-2870: Bulk User Roles removal verified");
      }
    );
  }
);
