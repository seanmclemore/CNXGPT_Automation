import { test } from "../../../fixtures/admin-center.fixture";

/**
 * IXHS-3127 — When a Super Admin is created with the "Support Role" flag,
 * the Super Admin view must hide the edit (pencil) and remove (trash) icons
 * for that row. Regular super admins continue to show both.
 *
 * The test creates a throwaway support-role super admin, asserts the icons
 * are not visible on its row, and cleans up via the regular delete flow
 * (which still succeeds from the backend side).
 */
test.describe(
  "Access Control - Support Member visibility",
  { tag: ["@feature=access-control", "@adminCenterRegression"] },
  () => {
    test.describe.configure({ mode: "serial" });

    const generateEmail = (prefix) => `${prefix}.${Date.now()}@concentrix.com`;

    let createdEmail = null;

    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterLeftPanel.navigateToMenuByTestId("access-control-nav-link", "Access Control");
    });

    test.afterEach(async ({ accessControlPage }) => {
      if (!createdEmail) {
        return;
      }
      // The UI hides the trash icon for support-role admins by design (the
      // very behaviour this test verifies), so UI deletion cannot be reused
      // for cleanup. Probe the row's delete icon first: when present, delete
      // via the UI; otherwise log a warning so the environment owner knows
      // the row must be reaped out-of-band (DB cleanup script / env reset).
      try {
        const trash = accessControlPage.deleteIconLocatorForEmail(createdEmail).first();
        const trashVisible = await trash.isVisible().catch(() => false);
        if (trashVisible) {
          await accessControlPage.deleteAdminByEmail(createdEmail);
          console.log(`Cleanup: deleted support-role admin "${createdEmail}"`);
        } else {
          console.warn(
            `Cleanup skipped for support-role admin "${createdEmail}": delete icon hidden by design. ` +
              `Reap this row via backend cleanup or environment reset.`
          );
        }
      } catch (e) {
        console.warn(`Cleanup failed for "${createdEmail}": ${e.message}`);
      } finally {
        createdEmail = null;
      }
    });

    test(
      "IXHS-3127: Verify Edit and Remove options for Support Member in SuperAdmin View are hidden",
      { tag: ["@IXHS-6417"] },
      async ({ assert, accessControlPage }) => {
        // ARRANGE - create a super admin with the Support Role flag enabled
        createdEmail = generateEmail("support-member");
        await accessControlPage.addNewAdmin(createdEmail, "super", { supportRole: true });
        await accessControlPage.verifyEmailExists(createdEmail);

        // ACT/ASSERT - the row must not expose the edit or remove icons
        const editVisible = await accessControlPage
          .editIconLocatorForEmail(createdEmail)
          .first()
          .isVisible()
          .catch(() => false);
        const deleteVisible = await accessControlPage
          .deleteIconLocatorForEmail(createdEmail)
          .first()
          .isVisible()
          .catch(() => false);

        await assert.assertFalse(editVisible, `Edit icon should be hidden for Support Member: ${createdEmail}`);
        await assert.assertFalse(deleteVisible, `Remove icon should be hidden for Support Member: ${createdEmail}`);
        console.log("✅ IXHS-3127: Edit/Remove hidden for Support Member verified");
      }
    );
  }
);
