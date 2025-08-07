import { test } from "../../../fixtures/base.fixture";

test.describe("cnxchat UI enhancements", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test("Validate header elements", async ({ assert, header }) => {
    console.log(`Running test: ${test.info().title}`);
    const isStarIconVisible = await header.verifyStarIconIsVisible();
    await assert.assertTrue(isStarIconVisible, "star icon is not visible");
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });
});
