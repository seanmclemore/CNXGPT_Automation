import config from "../../playwright.config.js";
const { adminURL } = config.use;

/**
 * Represents the login section of the Admin Center web application.
 * Provides methods to interact with elements within the login page.
 */
export class AdminCenterLoginPage {
  constructor(page) {
    this.page = page;
  }

  async navigateToAdminLogin() {
    console.log("Environment: " + adminURL);
    await this.page.goto(adminURL); // Base URL is automatically prefixed
    console.log("Navigated to the login page.");
  }
}
