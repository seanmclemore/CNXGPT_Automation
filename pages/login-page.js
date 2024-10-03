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
    await this.page.waitForTimeout(10000);
  }

  async clickSignInButton() {
    await this.signInButton.click();
  }

  async isHeadingVisible() {
    await expect(this.heading).toBeVisible();
  }

  async tryClickSignInButton() {
    try {
      await this.page.waitForLoadState('load');
      console.log('Waiting for login page to fully load');
      await this.signInButton.waitFor({ state: 'visible', timeout: 100000 });
      await this.signInButton.click();
      console.log('Clicked the "Sign in" button.');
    } catch (error) {
      console.log('Sign in button not found or could not be clicked:', error);
    }
  }
  
}