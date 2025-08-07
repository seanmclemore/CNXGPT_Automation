import { test } from "../../../fixtures/base.fixture";

test.describe("Test CNX Chat Login Page", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });

  test("should display the login page elements and perform login @testCoverage", async ({
    page,
    loginPage,
    assert,
  }) => {
    // Wait for navigation to complete and get the current URL
    await page.waitForLoadState("load");
    const currentURL = page.url();

    const allowedUrls = ["https://qa-01-employee.ixplatform.ai/", "https://qa-02-employee.ixplatform.ai/"];

    const isAllowed = allowedUrls.some((allowed) => currentURL.startsWith(allowed));

    if (!isAllowed) {
      test.skip(`Skipping login test: not running on an allowed QA environment. Current URL is: ${currentURL}`);
    }

    try {
      // Verify sign-in button is visible
      await assert.assertElementVisible(loginPage.signInButton);

      // Verify the IX Hello logo is displayed
      const ixHelloLogo = page.locator("img[alt='IX Hellow Logo']");
      await assert.assertElementVisible(ixHelloLogo);
      console.log("Logo visible");

      // Perform login
      await loginPage.tryClickSignInButton();

      // Wait for navigation or next UI
      await page.waitForLoadState("networkidle");

      // Verify that 2FA or search bar is visible
      const textInputElement = page.locator("[data-testid='search-bar-input']");
      await assert.assertElementVisible(textInputElement);
    } catch (error) {
      console.error("Test failed: ", error.message);
      throw error;
    }
  });
});
