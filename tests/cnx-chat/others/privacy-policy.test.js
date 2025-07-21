import { test } from "../../../fixtures/base.fixture";
import { testPolicyPrivacySubscriptionLinks } from "../../../components/cnx-chat-login";

test.describe("Test Privacy Policy", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });

  test("should display the Privacy Policy pdf", async ({ page, assert }) => {
    const isSuccess = await testPolicyPrivacySubscriptionLinks(page, "Privacy Policy", "PrivacyPolicy");
    await assert.assertTrue(isSuccess);
  });
});
