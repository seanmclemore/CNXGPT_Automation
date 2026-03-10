const { test } = require("../../../fixtures/admin-center.fixture");

test.describe(
  "Access Control create/delete admins",
  { tag: ["@feature=adminCenter-Access-control", "@adminCenterRegression"] },
  () => {
    test.describe.configure({ mode: "serial" });

    let createdEmail = null;
    let adminType = null;

    const generateEmail = (prefix) => `${prefix}.${Date.now()}@concentrix.com`;

    test.beforeEach(async ({ adminCenterLeftPanel, adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterLeftPanel.navigateToMenuByTestId("access-control-nav-link", "Access Control");
    });

    test.afterEach(async ({ accessControlPage }) => {
      if (createdEmail) {
        console.log("IXHS-2787-Deleting created admin:", createdEmail);
        await accessControlPage.deleteAdminByEmail(createdEmail, adminType);
      }
      createdEmail = null;
      adminType = null;
    });

    test("IXHS-2786: Create new Super Admin", { tag: ["@adminCenterSmoke"] }, async ({ assert, accessControlPage }) => {
      createdEmail = generateEmail("super");
      adminType = "super";

      await accessControlPage.addNewAdmin(createdEmail, adminType);
      const exists = await accessControlPage.verifyEmailExists(createdEmail);
      await assert.assertIsTruthy(exists);
    });

    test("IXHS-3282: Create new Org Admin", { tag: ["@adminCenterSmoke"] }, async ({ assert, accessControlPage }) => {
      createdEmail = generateEmail("org");
      adminType = "org";

      await accessControlPage.orgAdminTab.click();
      await accessControlPage.addNewAdmin(createdEmail, adminType);
      const exists = await accessControlPage.verifyEmailExists(createdEmail);
      await assert.assertIsTruthy(exists);
    });
  }
);
