import { test } from "../../../fixtures/admin-center.fixture";

const SUPPORT_MEMBER_EMAIL = process.env.SUPPORT_MEMBER_EMAIL;

test.describe(
  "Access Control - Support Member visibility",
  { tag: ["@feature=access-control", "@adminCenterRegression"] },
  () => {
    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
      test.skip(!SUPPORT_MEMBER_EMAIL, "SUPPORT_MEMBER_EMAIL not set — set it in .env to run this test");
      if (!SUPPORT_MEMBER_EMAIL) {
        return;
      }
      await adminCenterLoginPage.navigateToAdminLogin({ email: SUPPORT_MEMBER_EMAIL });
      await adminCenterLeftPanel.navigateToMenuByTestId("access-control-nav-link", "Access Control");
    });

    test.afterEach(async ({ context }) => {
      await context.clearCookies();
    });

    test(
      "IXHS-3127: Add / Edit / Remove controls are hidden for Support Member",
      { tag: ["@IXHS-6417"] },
      async ({ assert, accessControlPage }) => {
        await accessControlPage.pageTitle.waitFor({ state: "visible" });

        const addVisible = await accessControlPage.addSuperAdminBtn.isVisible().catch(() => false);
        const editVisible = await accessControlPage.anyEditSuperAdminBtn.isVisible().catch(() => false);
        const deleteVisible = await accessControlPage.firstSuperAdminDeleteBtn.isVisible().catch(() => false);

        await assert.assertFalse(addVisible, "Add Super Admin button should be hidden for Support Member");
        await assert.assertFalse(editVisible, "Edit super admin button should be hidden for Support Member");
        await assert.assertFalse(deleteVisible, "Delete (trash) icon should be hidden for Support Member");
        console.log("✅ IXHS-3127: Add/Edit/Remove hidden for Support Member verified");
      }
    );
  }
);
