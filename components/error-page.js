//@ts-check

/**
 * Represents error pages (403, 500, etc.) rendered by the ErrorContainer component.
 * Provides locators and methods for verifying rebranded UI elements and help section.
 */
export class ErrorPage {
  constructor(page, baseURL) {
    this.page = page;
    this.baseURL = baseURL || process.env.CNXCHAT_URL || "http://localhost:3080";
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;

    // Page container and card layout
    this.pageContainer = page.locator(".min-h-screen.bg-white");
    this.cardLayout = page.locator(".login-card");

    // Branding elements
    // TODO: Request data-testid="header-logo" on ErrorContainer in CNXChatGPT app
    this.headerLogo = page.locator(".login-card img").first();
    this.concentrixLogo = page.getByRole("img", { name: "Concentrix Logo" });

    // Error code and message
    // TODO: Request data-testid="error-code" and data-testid="error-message" on ErrorContainer
    this.errorCode = page.locator(".login-card p").first();
    this.errorMessage = page.locator(".login-card p").nth(1);

    // Help section
    // TODO: Request data-testid="help-heading" on ErrorContainer
    this.helpHeading = page.locator(".login-card .text-sm.text-gray-600").first();
    this.userGuideInfo = page.getByTestId("user-guide-info");
    this.supportInfoConcentrix = page.getByTestId("support-info-concnetrix");
    this.supportLinkConcentrix = page.getByTestId("support-link-concnetrix");
    this.supportInfoNonConcentrix = page.getByTestId("support-info-non-concnetrix");
    this.supportLinkNonConcentrix = page.getByTestId("support-link-non-concnetrix");
  }

  /**
   * Navigates to the error page with a specific status code.
   * @param {number} statusCode - The HTTP status code to display (e.g., 403, 500)
   * @param {string} [statusType] - Optional status type (e.g., "restricted", "license-expired")
   */
  async navigateToErrorPage(statusCode, statusType) {
    let url = `${this.baseURL}/error?statuscode=${statusCode}`;
    if (statusType) {
      url += `&statustype=${statusType}`;
    }
    await this.page.goto(url);
    await this.page.waitForLoadState("domcontentloaded");
  }

  /**
   * Returns the displayed error code text.
   * @returns {Promise<string>} The error code text (e.g., "403")
   */
  async getErrorCodeText() {
    return await this.errorCode.textContent();
  }

  /**
   * Returns the displayed error message text.
   * @returns {Promise<string>} The error message text
   */
  async getErrorMessageText() {
    return await this.errorMessage.textContent();
  }

  /**
   * Returns the alt text of the header logo image.
   * @returns {Promise<string>} The logo alt attribute value
   */
  async getHeaderLogoAlt() {
    return await this.headerLogo.getAttribute("alt");
  }

  /**
   * Returns the computed background color of the page container.
   * @returns {Promise<string>} The background color CSS value (e.g., "rgb(255, 255, 255)")
   */
  async getPageBackgroundColor() {
    return await this.pageContainer.evaluate((el) => getComputedStyle(el).backgroundColor);
  }

  /**
   * Checks whether the support section for Concentrix users is visible.
   * @returns {Promise<boolean>} True if the Concentrix support section is visible
   */
  async isConcentrixSupportVisible() {
    return await this.supportInfoConcentrix
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Checks whether the support section for non-Concentrix users is visible.
   * @returns {Promise<boolean>} True if the non-Concentrix support section is visible
   */
  async isNonConcentrixSupportVisible() {
    return await this.supportInfoNonConcentrix
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
  }
}
