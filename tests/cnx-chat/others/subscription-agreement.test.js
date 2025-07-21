import { test } from "../../../fixtures/base.fixture";
import { testPolicyPrivacySubscriptionLinks } from "../../../components/cnx-chat-login";

test.describe("Test Subscription Policy", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });

  test("should display the Subscription Policy pdf", async ({ page, assert }) => {
    const isSuccess = await testPolicyPrivacySubscriptionLinks(page, "Subscription Agreement", "SubscriptionAgreement");
    await assert.assertTrue(isSuccess);
  });
});
