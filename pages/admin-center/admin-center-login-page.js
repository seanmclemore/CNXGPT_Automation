//import config from "../../playwright.config.js";
import { loginWithout2fa } from "../../utils/login-b2c-helper";
//const { adminURL } = config.use;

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
    console.log("Environment URL: ", this.adminURL);
    if (!this.adminURL) {
      throw new Error("adminURL is undefined. Check fixture setup.");
    }
    await this.page.goto(this.adminURL);
    console.log("Navigated to the login page.");

    await loginWithout2fa(this.page, process.env.email, process.env.password);
  }
}
