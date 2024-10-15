import { expect } from '@playwright/test';
import config from '../sessions.config.js';
const { baseURL } = config.use;


/**
 * Represents the login section of the web application.
 * Provides methods to interact with elements within the login page.
 */
export class LoginPage {
  constructor(page) {
    this.page = page;
    this.signInButton = page.getByTestId('openid');
    this.heading = page.getByRole('heading');
  }

  async navigateToLogin() {
    await this.page.goto(baseURL); // Base URL is automatically prefixed
    console.log('Navigated to the login page.');
  }

  async clickSignInButton() {
    await this.signInButton.click();
  }

  async isHeadingVisible() {
    await expect(this.heading).toBeVisible();
  }

  

 async tryClickSignInButton(maxRetries = 10, retryDelay = 3000) {
  const homePageIcon = this.page.getByTestId('presets-button'); // Using data-testid for the homepage icon
  // Wait for the page to fully load
  await this.page.waitForLoadState('load');
  await this.page.waitForTimeout(1000);
  // Check if the homepage icon is already visible
  const isHomePageVisible = await homePageIcon.isVisible({ timeout: 5000 }).catch(() => false);

  if (isHomePageVisible) {
    console.log('Already on the homepage, skipping sign-in step.');
    return; // If already on homepage, skip sign-in
  }
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      // Wait for the sign-in button to be visible
      await this.signInButton.waitFor({ state: 'visible'});
      await this.signInButton.click();
      console.log('Clicked the "Sign In" button.');

      // Wait for navigation to complete
      await this.page.waitForNavigation({ waitUntil: 'load' });
      console.log('Navigation to homepage completed.');
      
      // Wait for the homepage icon to be visible
      await homePageIcon.waitFor({ state: 'visible'});
      console.log('Homepage icon is visible.');
      return; // Exit if successful

    } catch (error) {
      console.error(`Attempt ${attempt}: ${error.message}`);

      // If the homepage icon is not visible, retry clicking the sign-in button
      if (attempt < maxRetries) {
        console.log(`Retrying to click "Sign In" in ${retryDelay} ms...`);
        await this.page.waitForTimeout(retryDelay);
      }
    }
  }
  throw new Error('Failed to sign in and show the homepage icon after multiple attempts.');
}


}