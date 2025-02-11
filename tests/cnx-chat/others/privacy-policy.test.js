import { test } from "@playwright/test";
import { testPolicyPrivacySubscriptionLinks } from "../../../components/cnx-chat-login";
import { CnxLoginPage } from "../../../pages/cnx-chat/login-page";
import { Assertions } from "../../../utils/assertions";

test.describe("Test Privacy Policy", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  let loginPage;
  let assert;

  test.beforeEach(async ({ page }) => {
    loginPage = new CnxLoginPage(page);
    assert = new Assertions(page);
    await loginPage.navigateToLogin();
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });

  test("should display the Privacy Policy pdf", async ({ page }) => {
    const isSuccess = await testPolicyPrivacySubscriptionLinks(page, "Privacy Policy", "PrivacyPolicy");
    await assert.assertTrue(isSuccess);
  });
});
