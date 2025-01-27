import { expect } from "@playwright/test";
import config from "../../playwright.config.js";
const { baseURL } = config.use; // TODO: remove when all login instantiation passes the url

/**
 * Represents the login section of the web application.
 * Provides methods to interact with elements within the login page.
 */
export class CnxLoginPage {
  constructor(page, url = null) {
    this.setPage(page, url);
  }

  setPage(page, url) {
    this.page = page;
    this.signInButton = page.getByTestId("openid");
    this.heading = page.getByRole("heading");
    this.privacyPolicyLink = page.locator("a", { hasText: "Privacy Policy" });
    this.baseURL = url;
  }

  async navigateToLogin() {
    console.log("Environment: " + this.baseURL || baseURL);
    await this.page.goto(this.baseURL || baseURL); // Base URL is automatically prefixed
    console.log("Navigated to the login page.");
  }

  /**
   * Clicks on the acceptance policy link and waits for the page to load.
   *
   * @async
   * @description This function clicks on the acceptance policy link
   * and waits for the `domcontentloaded` event to ensure the page is fully loaded.
   *
   * @author Sean McLemore
   */
  async clickOnAcceptancePolicy() {
    console.log("Clicked on acceptance policy");
    await this.privacyPolicyLink.click();
    await this.page.waitForLoadState("domcontentloaded");
  }
  async clickSignInButton() {
    await this.signInButton.click();
  }

  async isHeadingVisible() {
    await expect(this.heading).toBeVisible();
  }

  async tryClickSignInButton() {
    const homePageIcon = this.page.getByTestId("presets-button"); // Using data-testid for the homepage icon

    // Wait for the page to fully load
    await this.page.waitForLoadState("load");
    await this.page.waitForTimeout(1000);

    // Check if the homepage icon is already visible, this validation is needed when running a test
    //for the first time without having an existing session file.
    const isHomePageVisible = await homePageIcon.isVisible({ timeout: 5000 }).catch(() => false);
    if (isHomePageVisible) {
      console.log("Already on the homepage, skipping sign-in step.");
      return; // If already on homepage, skip sign-in
    }

    try {
      // Wait for the sign-in button to be visible, and ensure that there are no ongoing requests.
      await this.page.waitForLoadState("networkidle");
      await this.signInButton.waitFor({ state: "visible" });
      await this.signInButton.click();
      console.log('Clicked the "Sign In" button.');

      // Wait for navigation to complete
      await this.page.waitForNavigation({ waitUntil: "load" });
      console.log("Navigation to homepage completed.");

      // Wait for the homepage icon to be visible
      await homePageIcon.waitFor({ state: "visible" });
      console.log("Homepage icon is visible.");

      const productivityMessage = this.page.locator("div.text-token-text-secondary", {
        hasText: "Accelerating productivity to transform CX",
      });
      await productivityMessage.waitFor({ state: "visible", timeout: 30000 });
    } catch (error) {
      console.error("Error during sign-in process:", error.message);
      // Handle the error as needed, such as logging or further actions
    }
  }
}
