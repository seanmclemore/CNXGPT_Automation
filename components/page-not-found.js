/**
 * Represents the 404 Page Not Found view.
 * Provides locators and methods for verifying the redesigned brand theme elements.
 */
export class PageNotFound {
  constructor(page, baseURL) {
    this.page = page;
    this.baseURL = baseURL || process.env.CNXCHAT_URL || "http://localhost:3080";
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.ixHelloLogo = page.locator('img[alt="iX Hello Logo"]');
    this.heading404 = page.locator("text=404");
    this.pageNotFoundMessage = page.locator("text=Page not found");
    this.backToChatLink = page.locator('a[href="/"]').filter({ hasText: /back to chat/i });
    this.concentrixLogo = page.locator('img[alt="Concentrix Logo"]');
  }

  /**
   * Navigates to a non-existent URL path to trigger the 404 page.
   * @param {string} [path="/this-page-does-not-exist"] - The invalid path to navigate to
   */
  async navigateToInvalidPage(path = "/this-page-does-not-exist") {
    await this.page.goto(`${this.baseURL}${path}`);
    await this.page.waitForLoadState("domcontentloaded");
  }

  /**
   * Returns the text content of the "Back to Chat" link.
   * @returns {Promise<string>} The inner text of the link
   */
  async getBackToChatText() {
    return await this.backToChatLink.innerText();
  }

  /**
   * Clicks the "Back to Chat" link and waits for navigation.
   */
  async clickBackToChat() {
    await this.backToChatLink.click();
    await this.page.waitForLoadState("domcontentloaded");
  }

  /**
   * Returns the current page URL after navigation.
   * @returns {string} The current page URL
   */
  getCurrentUrl() {
    return this.page.url();
  }
}
