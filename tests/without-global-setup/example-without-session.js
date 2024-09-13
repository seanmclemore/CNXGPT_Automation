// tests/without-global-setup/login.test.js
import { test, expect } from '@playwright/test';

test('login and verify success element', async ({ page }) => {
  // Replace these with your test credentials if needed
  const email = 'your-email@example.com';
  const password = 'your-password';

  // Navigate to the login page
  await page.goto('/login'); // Base URL is automatically prefixed

  // Perform login
  await page.getByTestId('openid').click();
  await expect(page.getByRole('heading')).toBeVisible();
});