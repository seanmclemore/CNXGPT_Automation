/**
 * @module TokenRequests
 */
import { waitForLoader } from "../../utils/admin-center-helper";
export class TokenRequestsPage {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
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

  /*
   * This method is to reject token request for the user
   * @param {userName} -passing userName to reject token request
   * @author Lalitha
   */
  async rejectTokenRequestUsers(userName) {
    console.log("entered rejectTokenRequestUsers");
    await this.page.getByText(userName);
    await this.rejectUserBtn.click();
    await this.confirmBtn.click();
  }

  /*
   * This method is to add users in token request page as the precondition
   * @param {userNames} -passing user names to reject token request
   * @author Lalitha
   */
  async addUsersInTokenRequests(userNames) {
    const numRow = 1;
    await waitForLoader(this.page);
    for (const userName of userNames) {
      await this.searchRequest(userName);

      try {
        // Locate the element with the specific text
        const noPendingMsg = await this.page.getByText("No pending token requests available.");

        await this.page.waitForTimeout(3000);
        // Check if the element exists
        //const elementExists = await noPendingMsg.count() > 0;

        if ((await noPendingMsg.count()) > 0) {
          console.log(`No pending requests for: ${userName}`);
          // Continue to the next user if the element is found
          continue;
        } else {
          // If the element does not exist, proceed to reject token request for the user
          await this.rejectTokenRequest(numRow);
        }
      } catch (error) {
        console.error(`Error processing ${userName} (timeout or other issue):`, error);
      }
    }
  }
}
