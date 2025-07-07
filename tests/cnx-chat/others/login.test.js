import { test } from "@playwright/test";
import { CnxLoginPage } from "../../../pages/cnx-chat/login-page";
import { Assertions } from "../../../utils/assertions";

test.describe("Test CNX Chat Login Page", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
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

  test("should display the login page elements and perform login @testCoverage", async ({ page }) => {
    try {
      await assert.assertElementVisible(loginPage.signInButton);

      // Verify that ixHello logo is displayed
      const ixHelloLogo = page.locator("img[alt='IX Hellow Logo']");
      await assert.assertElementVisible(ixHelloLogo);

      // Verify that Concentrix logo is displayed
      const cnxLogo = page.locator("img[alt='CNX Logo']");
      await assert.assertElementVisible(cnxLogo);

      // Verify that the expected background image is rendered
      const backgroundLogo = page.locator("div.bg-cover");
      const isBackgroundLogoVisible = await backgroundLogo.evaluate((element) => {
        const bgImage = getComputedStyle(element).backgroundImage;
        return bgImage.includes("/assets/Image_Background_ixHello.png");
      });
      await assert.assertTrue(isBackgroundLogoVisible);

      // Use the login steps from the page object
      await loginPage.tryClickSignInButton();

      // Wait for navigation or the appearance of the next expected element
      await page.waitForLoadState("networkidle");

      // Verify that 2FA or the next page is visible
      const textInputElement = await page.locator("[data-testid='search-bar-input']");
      await assert.assertElementVisible(textInputElement);
    } catch (error) {
      console.error("Test failed: ", error.message);
      throw error;
    }
  });
});
