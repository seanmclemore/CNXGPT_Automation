import config from "../../playwright.config.js";
import { loginWithout2fa } from "../../utils/login-b2c-helper";
import {
  isEmployeeProdEnvironment,
  isGpoDemoEnvironment,
  isGpoEnvironment,
  isInternalProdEnvironment,
} from "../../utils/env-helper.js";
import { validateEmailForEnvironment } from "../../utils/email-validation.js";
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

    if (!url) {
      throw new Error("adminURL is undefined.");
    }

    console.log("Environment URL: ", url);
    await this.page.goto(url);
    console.log("Navigated to:", url);

    const email = process.env.email || "";

    // Determine which environment is being used
    switch (true) {
      case isGpoEnvironment() || isInternalProdEnvironment(): {
        await validateEmailForEnvironment(this.page, email, "gpo");
        await loginWithout2fa(this.page, email, process.env.password);
        break;
      }

      case isGpoDemoEnvironment(): {
        await validateEmailForEnvironment(this.page, email, "gpoDemo");
        await loginWithout2fa(this.page, email, process.env.password);
        break;
      }

      case isEmployeeProdEnvironment(): {
        await validateEmailForEnvironment(this.page, email, "production");
        break;
      }

      default: {
        console.log("Non-GPO environment. Proceeding with standard login.");
      }
    }
  }
}
