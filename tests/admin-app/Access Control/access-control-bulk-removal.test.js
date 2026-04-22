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
