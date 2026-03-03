import * as dotenv from "dotenv";
import { validateAnyAlertMessage } from "../../utils/e-alerts-helper";
import config from "../../playwright.config.js";
const { voiceworxURL } = config.use;

dotenv.config();
/**
 * Represents the login section of the voiceworx web application.
 */
export class VoiceworxLoginPage {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.banner = page.locator('[data-tid="banner-accept"]');
    this.email = page.locator("#signInName");
    this.password = page.locator("#Password");
    this.signInButton = page.locator("#loginLink");
  }

  /**
   * Signs in to the Voiceworx platform using credentials stored in environment variables.
   * The method navigates to the login page, fills in the email and password fields,
   * and clicks the sign-in button. It waits for navigation to complete after the sign-in.
   *
   * @async
   * @throws {Error} Throws an error if the email or password environment variables are missing.
   *
   * @author Sean McLemore
   */
  async signInToVoiceworx() {
    const userName = process.env.email;
    const password = process.env.password;
    if (!userName || !password) {
      throw new Error("Missing environment variables: email or password");
    }
    await this.navigateToVoiceworxUrl();
    await this.signInButton.waitFor({ state: "visible" });
    await this.signInButton.click();
    //await this.banner.waitFor({ state: "visible" });
    //await this.banner.click();
    await this.email.fill(userName);
    console.log("Filled email");
    await this.password.fill(password);
    console.log("Filled password");

    await Promise.all([this.signInButton.click(), this.page.waitForNavigation({ waitUntil: "load" })]);
    await validateAnyAlertMessage(this.page.getByText("Loading").nth(2), "Loading");
    console.log("Signed in to voiceworx page");
  }

  async navigateToVoiceworxUrl() {
    console.log("Environment: " + voiceworxURL);
    await this.page.goto(voiceworxURL);
    console.log("Navigated to the login page.");
  }
}
