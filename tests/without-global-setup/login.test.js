import { test } from '@playwright/test';
import { LoginPage } from '../../page-objects/login-page';

test('should login and verify success element is visible', async ({ page }) => {
  const loginPage = new LoginPage(page);

  // Navigate to the login page
  await loginPage.navigateToLogin();

  // Perform login
  await loginPage.clickSignInButton();
  await loginPage.isHeadingVisible();
});