import config from "../../playwright.config.js";
const { adminURL } = config.use;

/**
 * Represents the login section of the Admin Center web application.
 * Provides methods to interact with elements within the login page.
 */
export class AdminCenterLoginPage {
  constructor(page, url = null) {
    this.setPage(page, url);
  }

  setPage(page, url) {
    this.page = page;
    this.adminURL = url;
  }

  async navigateToAdminLogin() {
    console.log("Environment: " + this.adminURL || adminURL);
    await this.page.goto(this.adminURL || adminURL); // Base URL is automatically prefixed
    console.log("Navigated to the login page.");
  }
}
