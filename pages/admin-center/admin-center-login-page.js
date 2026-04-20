import { loginWithout2fa } from "../../utils/login-b2c-helper";
import { getEnvProfile } from "../../utils/env-helper.js";
import { validateEmailByProfile } from "../../utils/email-validation.js";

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
  async goToAdminCenter() {
    const urlToUse = this.adminURL;

    if (!urlToUse) {
      throw new Error("baseURL is undefined. Make sure adminURL is set in your .env file or passed via fixture.");
    }
    console.log("Environment: " + urlToUse);

    await this.page.goto(urlToUse);
    console.log("Navigated to:", urlToUse);
    return urlToUse;
  }

  async navigateToAdminLogin(orgName = "Concentrix") {
    const urlToUse = await this.goToAdminCenter();
    const email = process.env.email || "";

    // Get profile for this environment URL
    const profile = getEnvProfile(urlToUse);

    // Validate email based on profile name
    try {
      await validateEmailByProfile(this.page, email, profile);
    } catch (error) {
      console.error("Email validation failed:", error.message);
      // Stop execution here to avoid interacting with closed page
      throw error; // rethrow to abort test or caller must handle
    }

    // If environment uses session and no 2FA needed, login without 2FA
    if (!profile.usesSession) {
      console.log(`Logging in without 2FA for environment: ${profile.name}`);
      await loginWithout2fa(this.page, email, process.env.password, orgName);
    } else {
      console.log(`2FA or session handling required for environment: ${profile.name}`);
      // Implement other login flows or 2FA handling here if needed
    }
  }
}
