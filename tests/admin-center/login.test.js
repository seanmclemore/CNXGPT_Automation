import { test } from "@playwright/test";
import { CnxLoginPage } from "../../pages/cnx-chat/login-page";
//TODO: Create and call login steps for admin center
test("should login and verify success element is visible", async ({ page }) => {
  const loginPage = new CnxLoginPage(page);

  // Navigate to the login page
  await loginPage.navigateToLogin();

  // Perform login
  await loginPage.clickSignInButton();
  await loginPage.isHeadingVisible();
});
