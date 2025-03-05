import config from "../../playwright.config.js";
import { loginWithout2fa } from "../../utils/login-b2c-helper";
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
    const url = this.adminURL || adminURL;
    console.log("Environment URL: ", url);
    if (!url) {
      throw new Error("adminURL is undefined.");
    }
    await this.page.goto(url);
    console.log("Navigated to:" + url);

    await loginWithout2fa(this.page, process.env.email, process.env.password);
  }
}
