
import { test, expect } from '@playwright/test';

import config from '../../sessions.config.js';
const { baseURL } = config.use;

test('login and verify success element', async ({ page }) => {
  // Replace these with your test credentials if needed
  const email = 'your-email@example.com';
  const password = 'your-password';

  // Navigate to the login page
  await page.goto(baseURL); // Base URL is automatically prefixed

  // Perform login
  await page.getByTestId('openid').click();
  await expect(page.getByRole('heading')).toBeVisible();
});