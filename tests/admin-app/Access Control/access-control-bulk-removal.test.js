import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Access Control - Bulk User Roles Removal",
  { tag: ["@feature=access-control", "@adminCenterRegression"] },
  () => {
    test.describe.configure({ mode: "serial" });

    const generateEmail = (prefix) => `${prefix}.${Date.now()}@concentrix.com`;

    const createdEmails = [];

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
      createdEmails.length = 0;
    });

    test(
      "IXHS-2870: Allow Bulk User Roles removal for Super Admin",
      { tag: ["@IXHS-6413"] },
      async ({ assert, accessControlPage }) => {
        // ARRANGE - create 2 super admins
        const email1 = generateEmail("bulk-super-a");
        const email2 = generateEmail("bulk-super-b");
        createdEmails.push(email1, email2);

        await accessControlPage.addNewAdmin(email1, "super");
        await accessControlPage.verifyEmailExists(email1);
        console.log(`Created super admin: ${email1}`);

        await accessControlPage.addNewAdmin(email2, "super");
        await accessControlPage.verifyEmailExists(email2);
        console.log(`Created super admin: ${email2}`);

        // ACT - select both rows and bulk remove. Clear the cleanup list *before*
        // the assertions so afterEach does not try to delete already-removed rows.
        await accessControlPage.bulkRemoveAdminsByEmail([email1, email2]);
        createdEmails.length = 0;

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

    test(
      "IXHS-3148: Verify Delete Selected option is shown on Bulk user selection for Super Admin",
      { tag: ["@IXHS-6417"] },
      async ({ assert, accessControlPage }) => {
        // ARRANGE - create a throwaway super admin to select
        const email = generateEmail("bulk-visibility-super");
        createdEmails.push(email);

        await accessControlPage.addNewAdmin(email, "super");
        await accessControlPage.verifyEmailExists(email);

        // The Delete Selected button should not be visible before any row is selected
        const visibleBefore = await accessControlPage.isBulkRemoveBtnVisible(2000);
        await assert.assertFalse(visibleBefore, "Delete Selected should be hidden before any row is selected");

        // ACT - select the row checkbox
        await accessControlPage.selectRowCheckboxByEmail(email);

        // ASSERT - Delete Selected becomes visible
        const visibleAfter = await accessControlPage.isBulkRemoveBtnVisible();
        await assert.assertTrue(visibleAfter, "Delete Selected should be visible after selecting a super admin row");
        console.log("✅ IXHS-3148: Delete Selected visibility for Super Admin verified");
      }
    );

    test(
      "IXHS-3149: Verify Delete Selected option is shown on Bulk user selection for OrgAdmin",
      { tag: ["@IXHS-6417"] },
      async ({ assert, accessControlPage }) => {
        // ARRANGE — Org admins are provisioned via team-role assignment (no "Add Org Admin"
        // button in the Access Control UI), so we exercise the visibility check against an
        // existing org admin row.
        await accessControlPage.orgAdminTab.click();
        await accessControlPage.pageTitle.waitFor({ state: "visible" });

        const firstOrgAdminEmail = (
          await accessControlPage.firstEmail.textContent({ timeout: 15000 }).catch(() => null)
        )?.trim();
        test.skip(
          !firstOrgAdminEmail,
          "No org admin exists in this environment — IXHS-3149 requires an existing org admin"
        );

        const visibleBefore = await accessControlPage.isBulkRemoveBtnVisible(2000);
        await assert.assertFalse(visibleBefore, "Delete Selected should be hidden before any row is selected");

        // ACT - select the existing org admin row
        await accessControlPage.selectRowCheckboxByEmail(firstOrgAdminEmail);

        // ASSERT - Delete Selected becomes visible on the Org Admin tab
        const visibleAfter = await accessControlPage.isBulkRemoveBtnVisible();
        await assert.assertTrue(visibleAfter, "Delete Selected should be visible after selecting an org admin row");
        console.log("✅ IXHS-3149: Delete Selected visibility for Org Admin verified");
      }
    );

    test(
      "IXHS-3150: Allow Bulk User Roles removal for Org Admin",
      { tag: ["@IXHS-6417"] },
      async ({ assert, accessControlPage }) => {
        // ARRANGE — Org admins are provisioned via team-role assignment (cannot be created
        // through this page), and deleting real org admins would destabilize the shared
        // environment. This test verifies the bulk-remove flow is available for the Org
        // Admin tab — selection, Delete Selected button, and confirmation modal — then
        // cancels out without actually deleting.
        await accessControlPage.orgAdminTab.click();
        await accessControlPage.pageTitle.waitFor({ state: "visible" });

        const firstOrgAdminEmail = (
          await accessControlPage.firstEmail.textContent({ timeout: 15000 }).catch(() => null)
        )?.trim();
        test.skip(
          !firstOrgAdminEmail,
          "No org admin exists in this environment — IXHS-3150 requires an existing org admin"
        );

        // ACT - select, open bulk-remove confirmation, verify, then cancel
        await accessControlPage.selectRowCheckboxByEmail(firstOrgAdminEmail);
        const bulkBtnVisible = await accessControlPage.isBulkRemoveBtnVisible();
        await assert.assertTrue(bulkBtnVisible, "Delete Selected must be enabled for Org Admin bulk removal");

        await accessControlPage.clickBulkRemoveBtn();
        const message = await accessControlPage.getBulkRemovalConfirmationMessage();
        console.log(`Org Admin bulk delete confirmation text: "${message}"`);
        await assert.assertTrue(
          message.length > 0,
          "Org admin bulk-remove confirmation modal should display a message"
        );

        await accessControlPage.cancelBulkRemoval();

        // ASSERT — the row still exists after cancelling; flow was reachable end-to-end
        const stillExists = await accessControlPage.verifyEmailExists(firstOrgAdminEmail);
        await assert.assertIsTruthy(
          stillExists,
          "Org admin should remain in the table after cancelling the bulk-remove modal"
        );
        console.log("✅ IXHS-3150: Bulk User Roles removal flow for Org Admin verified");
      }
    );

    test(
      "IXHS-3151: Verify the confirmation message for Bulk Delete for Super Admin",
      { tag: ["@IXHS-6417"] },
      async ({ assert, accessControlPage }) => {
        // ARRANGE - create a throwaway super admin so a row is selectable
        const email = generateEmail("bulk-confirm-msg");
        createdEmails.push(email);

        await accessControlPage.addNewAdmin(email, "super");
        await accessControlPage.verifyEmailExists(email);

        await accessControlPage.selectRowCheckboxByEmail(email);
        await accessControlPage.clickBulkRemoveBtn();

        // ACT - read the confirmation modal body text
        const message = await accessControlPage.getBulkRemovalConfirmationMessage();
        console.log(`Bulk delete confirmation text: "${message}"`);

        // ASSERT - confirmation modal shows a non-empty, delete-related message
        await assert.assertTrue(
          message.length > 0,
          "Bulk delete confirmation modal should display a non-empty message"
        );
        await assert.assertTrue(
          /delete|remove|confirm/i.test(message),
          `Confirmation message should mention delete/remove/confirm. Got: "${message}"`
        );

        // Cancel the modal so the row remains and afterEach cleanup works
        await accessControlPage.cancelBulkRemoval();
        console.log("✅ IXHS-3151: Bulk delete confirmation message verified");
      }
    );
  }
);
