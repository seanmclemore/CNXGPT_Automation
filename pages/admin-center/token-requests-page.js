/**
 * @module TokenRequests
 */
import { waitForLoader } from "../../utils/admin-center-helper";
import { validateToastAlertMessage } from "../../utils/e-alerts-helper";
export class TokenRequestsPage {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.searchBtn = page.getByRole("button").filter({ has: page.locator("i.fas.fa-search") });
    this.searchBox = page.locator('input[type="text"]').first();
    this.selectAllBtn = page.locator("button.btn.btn-link", { hasText: "Select All" });
    this.clearAllBtn = page.locator("button.btn.btn-link", { hasText: "Clear All" });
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
      await this.searchBtn.waitFor({ state: "visible" });
      await this.searchBtn.click({ timeout: 5000 });
      await this.searchBox.press("Enter");
      const emailLocator = this.page.locator("div.divTableCell", { hasText: requestName });
      await emailLocator.waitFor({ state: "visible", timeout: 5000 }); // adjust timeout as needed

      return true;
    } catch (error) {
      console.error(`Error searching for: ${requestName}`, error);
      return false;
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

  /**
   * Handles acceptance or rejection of a user request in a UI table.
   *
   * Finds the row matching the provided user name, clicks the appropriate action button
   * (e.g., "Approve" or "Reject"), confirms the action in a dialog, and validates
   * the toast message confirming success.
   *
   * @async
   * @function acceptOrRejectRequest
   * @param {string} userName - The name of the user whose request will be handled.
   * @param {"Approve" | "Reject"} action - The action to perform on the request.
   * @returns {Promise<boolean>} Resolves to true if the action was completed successfully, false otherwise.
   *
   * @throws Will log and return false if any step fails (e.g., element not found or timeout).
   *
   * @author Sean McLemore
   */
  async acceptOrRejectRequest(userName, action) {
    try {
      const row = this.page.locator("div.divTableRow", { hasText: userName }).first();
      await row.waitFor({ state: "visible", timeout: 5000 });

      const actionBtn = row.locator("button", { hasText: action }).first();
      await actionBtn.waitFor({ state: "visible", timeout: 5000 });
      await actionBtn.click();

      console.log(`Clicked ${action} for user: ${userName}`);

      const dialogButtonClass = action === "Reject" ? "btn-danger" : "btn-primary";
      const confirmBtn = this.page.locator(`button.btn.${dialogButtonClass}`, { hasText: action });
      await confirmBtn.waitFor({ state: "visible", timeout: 5000 });
      await confirmBtn.click();

      const expectedToast = action === "Reject" ? "Rejected" : "Approved";
      await validateToastAlertMessage(this.page, expectedToast);

      return true;
    } catch (error) {
      console.error(`Failed to ${action.toLowerCase()} request for user ${userName}:`, error);
      return false;
    }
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

  /**
   * Polls the Pending Token Requests page for a row whose AIReviewResult cell contains
   * the expected prefix ("REJECTED:" or "APPROVED:"). The row is matched by user name
   * in the second divTableCell. Reloads the page each poll cycle to pick up the
   * asynchronous AI-review completion.
   *
   * @param {string} userName - User whose request we are waiting on.
   * @param {"REJECTED:"|"APPROVED:"|"System Error:"} expectedPrefix
   * @param {number} [timeoutMs=60000]
   * @returns {Promise<boolean>} true if expected row appeared in time, false otherwise.
   */
  async waitForAIReviewResult(userName, expectedPrefix, timeoutMs = 60000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      await this.page.reload();
      await waitForLoader(this.page);
      const row = this.page.locator("div.divTableRow", {
        has: this.page.locator("div.divTableCell", { hasText: userName }),
      });
      const rowCount = await row.count();
      if (rowCount > 0) {
        const aiCell = row.first().locator("div.divTableCell").nth(6);
        const title = (await aiCell.getAttribute("title")) || "";
        const text = (await aiCell.innerText()).trim();
        const cellContent = title || text;
        if (cellContent.startsWith(expectedPrefix)) {
          return true;
        }
      }
      // Reload + waitForLoader on the next iteration is the throttle — no extra sleep needed.
    }
    return false;
  }

  /**
   * Returns the AIReviewResult cell text for a pending request row matched by user name,
   * or null if the row is not present.
   *
   * @param {string} userName
   * @returns {Promise<string|null>}
   */
  async getAIReviewResultForUser(userName) {
    const row = this.page.locator("div.divTableRow", {
      has: this.page.locator("div.divTableCell", { hasText: userName }),
    });
    if ((await row.count()) === 0) {
      return null;
    }
    const aiCell = row.first().locator("div.divTableCell").nth(6);
    const title = await aiCell.getAttribute("title");
    return title && title.length > 0 ? title : (await aiCell.innerText()).trim();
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
