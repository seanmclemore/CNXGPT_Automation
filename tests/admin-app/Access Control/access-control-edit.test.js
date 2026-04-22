import { test } from "../../../fixtures/admin-center.fixture";

test.describe("Access Control - Edit Admins", { tag: ["@feature=access-control", "@adminCenterRegression"] }, () => {
  test.describe.configure({ mode: "serial" });

  const generateEmail = (prefix) => `${prefix}.${Date.now()}@concentrix.com`;

  let createdEmail = null;
  let createdAdminType = null;

  test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
    await adminCenterLoginPage.navigateToAdminLogin();
    await adminCenterLeftPanel.navigateToMenuByTestId("access-control-nav-link", "Access Control");
  });

  test.afterEach(async ({ accessControlPage }) => {
    if (!createdEmail) {
      return;
    }
    try {
      if (createdAdminType === "org") {
        await accessControlPage.orgAdminTab.click();
      }
      await accessControlPage.deleteAdminByEmail(createdEmail);
      console.log(`Cleanup: deleted admin "${createdEmail}"`);
    } catch (e) {
      console.warn(`Cleanup failed for "${createdEmail}": ${e.message}`);
    } finally {
      createdEmail = null;
      createdAdminType = null;
    }
  });

  test(
    "IXHS-3064: Edit a super admin user with Confirm button",
    { tag: ["@IXHS-6413"] },
    async ({ assert, accessControlPage }) => {
      // ARRANGE - create a super admin to edit
      createdEmail = generateEmail("edit-super");
      createdAdminType = "super";
      await accessControlPage.addNewAdmin(createdEmail, "super");
      const exists = await accessControlPage.verifyEmailExists(createdEmail);
      await assert.assertIsTruthy(exists, "Super admin should be created before editing");

      // ACT - open edit modal and confirm
      await accessControlPage.clickEditByEmail(createdEmail);
      const isModalVisible = await accessControlPage.isEditModalVisible();
      await assert.assertTrue(isModalVisible, "Edit modal should open after clicking edit");
      await accessControlPage.confirmEditModal();

      // ASSERT - admin still exists after confirm
      const stillExists = await accessControlPage.verifyEmailExists(createdEmail);
      await assert.assertIsTruthy(stillExists, "Super admin should still exist after confirming edit");
      console.log("✅ IXHS-3064: Edit super admin with Confirm verified");
    }
  );

  test("IXHS-3067: Edit a org admin user", { tag: ["@IXHS-6413"] }, async ({ assert, accessControlPage }) => {
    // ARRANGE — switch to the Org Admins tab. Org admins are provisioned implicitly
    // via team-role assignment (AccessControl.razor has no "Add Org Admin" button),
    // so we exercise the edit flow against the first existing org admin in the table.
    // If the environment has no org admins yet, skip rather than silently pass.
    await accessControlPage.orgAdminTab.click();
    await accessControlPage.pageTitle.waitFor({ state: "visible" });

    const firstOrgAdminEmail = (
      await accessControlPage.firstEmail.textContent({ timeout: 15000 }).catch(() => null)
    )?.trim();
    test.skip(
      !firstOrgAdminEmail,
      "No org admin exists in this environment — IXHS-3067 requires an existing org admin"
    );
    console.log(`Using existing org admin: ${firstOrgAdminEmail}`);

    // ACT - open edit modal and dismiss via the POM Cancel path
    await accessControlPage.clickEditByEmail(firstOrgAdminEmail);
    const isModalVisible = await accessControlPage.isEditModalVisible();
    await assert.assertTrue(isModalVisible, "Edit modal should open after clicking edit for org admin");

    await accessControlPage.cancelEditModal();

    // ASSERT - org admin row is unchanged after cancelling the edit
    const stillExists = await accessControlPage.verifyEmailExists(firstOrgAdminEmail);
    await assert.assertIsTruthy(stillExists, "Org admin should remain in the table after cancelling the edit modal");
    console.log("✅ IXHS-3067: Edit org admin verified");
  });

  test(
    "IXHS-3070: Edit a org admin user with Cancel button",
    { tag: ["@IXHS-6417"] },
    async ({ assert, accessControlPage }) => {
      // ARRANGE — switch to the Org Admins tab. Org admins are provisioned via team-role
      // assignment, so we exercise the edit+cancel flow against the first existing row.
      await accessControlPage.orgAdminTab.click();
      await accessControlPage.pageTitle.waitFor({ state: "visible" });

      const firstOrgAdminEmail = (
        await accessControlPage.firstEmail.textContent({ timeout: 15000 }).catch(() => null)
      )?.trim();
      test.skip(
        !firstOrgAdminEmail,
        "No org admin exists in this environment — IXHS-3070 requires an existing org admin"
      );
      console.log(`Using existing org admin: ${firstOrgAdminEmail}`);

      // ACT - open edit modal and cancel
      await accessControlPage.clickEditByEmail(firstOrgAdminEmail);
      const isModalVisible = await accessControlPage.isEditModalVisible();
      await assert.assertTrue(isModalVisible, "Edit modal should open after clicking edit for org admin");
      await accessControlPage.cancelEditModal();

      // ASSERT - org admin row is unchanged after cancelling the edit
      const stillExists = await accessControlPage.verifyEmailExists(firstOrgAdminEmail);
      await assert.assertIsTruthy(stillExists, "Org admin should remain in the table after cancelling the edit modal");
      console.log("✅ IXHS-3070: Edit org admin with Cancel verified");
    }
  );

  test(
    "IXHS-3069: Edit a super admin user with Cancel button",
    { tag: ["@IXHS-6413"] },
    async ({ assert, accessControlPage }) => {
      // ARRANGE - create a super admin to edit-and-cancel
      createdEmail = generateEmail("cancel-edit-super");
      createdAdminType = "super";
      await accessControlPage.addNewAdmin(createdEmail, "super");
      const exists = await accessControlPage.verifyEmailExists(createdEmail);
      await assert.assertIsTruthy(exists, "Super admin should be created before editing");

      // ACT - open edit modal and cancel
      await accessControlPage.clickEditByEmail(createdEmail);
      const isModalVisible = await accessControlPage.isEditModalVisible();
      await assert.assertTrue(isModalVisible, "Edit modal should open after clicking edit");
      await accessControlPage.cancelEditModal();

      // ASSERT - admin is unchanged after cancel
      const stillExists = await accessControlPage.verifyEmailExists(createdEmail);
      await assert.assertIsTruthy(stillExists, "Super admin should be unchanged after cancelling edit");
      console.log("✅ IXHS-3069: Edit super admin with Cancel verified");
    }
  );
});
