import { test } from "../../../fixtures/base.fixture";
import { testPolicyPrivacySubscriptionLinks } from "../../../components/cnx-chat-login";

test.describe("Test Acceptance Use Policy", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });

  test("should display the Acceptance Use Policy pdf", async ({ page, assert }) => {
    const isSuccess = await testPolicyPrivacySubscriptionLinks(page, "Acceptable Use Policy", "acceptable-use-policy");
    await assert.assertTrue(isSuccess);
  });
});
