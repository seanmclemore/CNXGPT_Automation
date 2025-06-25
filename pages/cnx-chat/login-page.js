import config from "../../playwright.config.js";
import { loginWithout2fa } from "../../utils/login-b2c-helper";
import {
  isCnxProdEnvironment,
  isEmployeeProdEnvironment,
  isEUProdEnvironment,
  isGpoDemoEnvironment,
  isGpoEnvironment,
  isInternalProdEnvironment,
} from "../../utils/env-helper.js";
import { validateEmailForEnvironment } from "../../utils/email-validation.js";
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
    const urlToUse = this.baseURL || baseURL;
    console.log("Environment: " + urlToUse);
    await this.page.goto(this.baseURL || baseURL); // Navigate if not GPO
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
    const homePageIcon = this.page.getByTestId("home-button");

    // Wait for the page to fully load
    await this.page.waitForLoadState("load");

    // Check if the homepage icon is already visible, this validation is needed when running a test
    //for the first time without having an existing session file.
    const isHomePageVisible = await homePageIcon.isVisible({ timeout: 5000 }).catch(() => false);
    if (isHomePageVisible) {
      console.log("Already on the homepage, skipping sign-in step.");
      return; // If already on homepage, skip sign-in
    }

    try {
      await this.page.waitForLoadState("networkidle");
      //If you are using an environment which uses session files, then the sign in button should be ignored
      if (!isEmployeeProdEnvironment() && !isEUProdEnvironment() && !isCnxProdEnvironment()) {
        console.log("Clicking on sign in button");
        await this.signInButton.waitFor({ state: "visible" });
        await this.signInButton.click();
      }
      const email = process.env.email || "";

      switch (true) {
        case isEmployeeProdEnvironment():
          console.log("Found Employee Production environment");
          await validateEmailForEnvironment(this.page, email, "production");
          break;

        case isGpoEnvironment() || isInternalProdEnvironment():
          console.log("Found GPO environment");
          await validateEmailForEnvironment(this.page, email, "gpo");
          await loginWithout2fa(this.page, email, process.env.password);
          break;

        case isGpoDemoEnvironment(): //GPO DEMO env is the only one which can use test accounts
          console.log("Found DEMO environment");
          await validateEmailForEnvironment(this.page, email, "gpoDemo");
          await loginWithout2fa(this.page, email, process.env.password);
          break;

        default:
          console.log("Unknown environment detected. Using default login flow.");
          break;
      }

      console.log("Navigation to homepage completed.");
      // Wait for the homepage icon to be visible
      await homePageIcon.waitFor({ state: "visible" });
      console.log("Homepage icon is visible.");
    } catch (error) {
      console.error("Error during sign-in process:", error.message);
      // Handle the error as needed, such as logging or further actions
    }
    if (clickOnAssistantLibraryIcon.toLowerCase() === "yes") {
      await homePageIcon.click();
    }
  }
}
