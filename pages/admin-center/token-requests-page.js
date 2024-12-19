/**
 * @module TokenRequests
 */
import { waitForLoader } from "../../utils/admin-center-helper";
export class TokenRequestsPage {
  constructor(page) {
    this.page = page;
    this.pageTitle = page.locator("div.pageTitle", { hasText: "Pending Token Requests" });
    this.searchBtn = page.locator("button.btn.rounded-circle i.fas.fa-search");
    this.searchBox = page.locator('input[type="text"]').first();
    this.selectAllBtn = page.locator("button.btn.btn-link", { hasText: "Select All" });
    this.clearAllBtn = page.locator("button.btn.btn-link", { hasText: "Clear All" });
    this.alertLabel = page.locator("div.alert.alert-info[role='alert']");
    this.confirmBtn = page.getByRole("button", { name: "Confirm" });
    this.rejectUserBtn = page.getByRole("button", { name: "Reject" }).first();
  }

  /*
   * This method is to handle the search field for any team member
   * @param {string} requestName - passing string as a parameter
   * @author Lalitha
   */
  async searchRequest(requestName) {
    try {
      await this.searchBox.click();
      await this.searchBox.clear();
      await this.searchBox.fill(requestName);
      await this.searchBtn.click();
    } catch (error) {
      console.error(`Error searching for: ${requestName}`, error);
    }
  }

  /*
   * This method is to reject the token request for one or more team members
   * @param {string} numRows - passing integer as a parameter
   * @author Lalitha
   */
  async rejectTokenRequest(numRows) {
    await waitForLoader(this.page);
    for (let i = 1; i <= numRows; i++) {
      await this.page.getByRole("checkbox").nth(i).check();
    }
    await this.rejectUserBtn.click();
    await this.confirmBtn.click();
  }

  /*
   * This method is to extract the token request count and validate the token count
   * @returns {int} actualTokenRequestCount - token count for validation
   * @author Lalitha
   */
  async tokenRequestCount() {
    await this.page.waitForSelector("span.badge.text-bg-danger");
    const tokenRequestCount = await this.page.locator("span.badge.text-bg-danger");
    const tokenRequestCountText = await tokenRequestCount.textContent();
    const actualTokenRequestCount = parseInt(tokenRequestCountText);
    return actualTokenRequestCount;
  }
}
