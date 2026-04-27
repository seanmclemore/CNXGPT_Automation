import { loginWithout2fa } from "../../utils/login-b2c-helper";
import { getEnvProfile } from "../../utils/env-helper.js";
import { validateEmailByProfile } from "../../utils/email-validation.js";

/**
 * Represents the login section of the web application.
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
    const urlToUse = this.baseURL;
    if (!urlToUse) {
      throw new Error("baseURL is undefined. Make sure BASE_URL is set in your .env file or passed via fixture.");
    }
    console.log("Environment: " + urlToUse);
    await this.page.goto(urlToUse);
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

  async tryClickSignInButton(clickOnAssistantLibraryIcon = "yes") {
    const homePageIcon = this.page.getByTestId("home-button").first();

    await this.page.waitForLoadState("load");

    const isHomePageVisible = await homePageIcon.isVisible({ timeout: 5000 }).catch(() => false);
    if (isHomePageVisible) {
      console.log("Already on the homepage, skipping sign-in step.");
      return;
    }

    try {
      await this.page.waitForLoadState("networkidle");

      const currentURL = new URL(this.page.url());
      const hostname = currentURL.hostname;
      const profile = getEnvProfile(hostname);
      const email = process.env.email || "";
      const password = process.env.password;
      if (profile.hasSignInButton && !password) {
        throw new Error("password is not set — required for B2C sign-in");
      }

      // Validate email rules
      try {
        await validateEmailByProfile(this.page, email, profile);
      } catch (error) {
        console.error("Email validation failed:", error.message);
        throw error;
      }

      // If using a saved session, check if already logged in before attempting sign-in
      if (profile.usesSession) {
        const alreadyLoggedIn = await homePageIcon.isVisible().catch(() => false);
        if (alreadyLoggedIn) {
          console.log("Session restored — already logged in, skipping sign-in flow.");
        } else if (profile.hasSignInButton) {
          console.log("Session expired or not loaded — performing sign-in.");
          await this.signInButton.waitFor({ state: "visible" });
          await this.signInButton.click();
          console.log("Completing B2C login after session expiry.");
          await loginWithout2fa(this.page, email, password);
        }
      } else if (profile.hasSignInButton) {
        console.log("Sign-in button will be clicked according to profile.");
        await this.signInButton.waitFor({ state: "visible" });
        await this.signInButton.click();
        console.log("Logging in without 2FA for non-session environment.");
        await loginWithout2fa(this.page, email, password);
      } else {
        console.log("Sign-in button not needed for this environment.");
      }

      await homePageIcon.waitFor({ state: "visible" });
      console.log("Homepage icon is visible.");
    } catch (error) {
      console.error("Error during sign-in process:", error.message);
      throw error;
    }

    if (clickOnAssistantLibraryIcon.toLowerCase() === "yes") {
      await homePageIcon.click();
    }
  }
}
