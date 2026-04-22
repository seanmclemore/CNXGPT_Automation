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

  /**
   * Navigates to the Admin Center and signs in.
   *
   * Credentials default to `process.env.email` / `process.env.password` so
   * existing callers (which pass nothing) keep working unchanged. Tests that
   * need a different account — e.g. the IXHS-3127 Support Member case — can
   * override one or both via the options object, or by setting dedicated
   * env vars and passing them in:
   *
   *   await adminCenterLoginPage.navigateToAdminLogin({
   *     email: process.env.SUPPORT_MEMBER_EMAIL,
   *     password: process.env.SUPPORT_MEMBER_PASSWORD,
   *   });
   *
   * @param {Object} [options]
   * @param {string} [options.email]    - Override email (defaults to process.env.email).
   * @param {string} [options.password] - Override password (defaults to process.env.password).
   * @param {string} [options.orgName]  - Org to select on the org-picker (defaults to "Concentrix").
   */
  async navigateToAdminLogin(options = {}) {
    // Back-compat: previous signature was navigateToAdminLogin(orgName?: string).
    // Treat a string argument as the orgName so existing callers don't break.
    if (typeof options === "string") {
      options = { orgName: options };
    }
    const email = options.email || process.env.email || "";
    const password = options.password || process.env.password || "";
    const orgName = options.orgName || "Concentrix";

    const urlToUse = await this.goToAdminCenter();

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
      console.log(`Logging in without 2FA for environment: ${profile.name} as ${email}`);
      await loginWithout2fa(this.page, email, password, orgName);
    } else {
      console.log(`2FA or session handling required for environment: ${profile.name}`);
      // Implement other login flows or 2FA handling here if needed
    }
  }
}
