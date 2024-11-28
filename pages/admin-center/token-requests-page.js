/**
 * @module TokenRequests
 */
export class TokenRequestsPage {
  constructor(page) {
    this.page = page;

    this.pageTitle = page.locator("div.pageTitle", { hasText: "Pending Token Requests" });
    this.searchBtn = page.locator("button.btn.rounded-circle i.fas.fa-search");
    this.searchBox = page.locator('input[type="text"]').first();

    this.selectAllBtn = page.locator("button.btn.btn-link", { hasText: "Select All" });
    this.clearAllBtn = page.locator("button.btn.btn-link", { hasText: "Clear All" });

    // Show when we search a non-existing request
    this.alertLabel = page.locator("div.alert.alert-info[role='alert']");
  }

  async searchRequest(requestName) {
    try {
      await this.searchBox.waitFor({ state: "visible" });
      await this.searchBtn.waitFor({ state: "visible" });
      await this.searchBox.fill(requestName);
      await this.searchBtn.click();
      await this.page.waitForLoadState();
    } catch (error) {
      console.error(`Error searching for: ${requestName}`, error);
    }
  }
}
