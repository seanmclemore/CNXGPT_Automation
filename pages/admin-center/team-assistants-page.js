/**
 * @module TeamAssistants
 * Represents the team assistant of the admin center web application.
 * Provides methods to interact with elements in the team assistant page.
 * @author Sean Mclemore
 */
export class TeamAssistantsPage {
  constructor(page) {
    this.page = page;
    this.addteamBtn = page.getByText("Add Team");
    this.newAssistantsTab = page.locator("div.cnx-tabs", { hasText: "New assistants" });
    this.approveAssistantconfirmationBtn = page.locator("button.btn.btn-primary", { hasText: "Approve" });
    this.approvedMsg = page.locator("div.modalfinal-header", { hasText: "Approved Successfully" });
  }

  /**
   * Clicks on a team from the list based on the team name.
   *
   * This method locates the team in the list by its name, waits for the element to be visible,
   * and then clicks on it. After the click, it waits for a section title that matches the given team name.
   *
   *
   * @async
   * @function clickOnTeamFromList
   * @param {string} teamname - The name of the team to click on.
   *
   * @example
   * await clickOnTeamFromList("CX");
   *
   * @returns {Promise<void>} Resolves once the team is clicked and the section title is visible.
   * @throws {Error} Throws an error if the team item is not found or cannot be clicked.
   */
  async clickOnTeamFromList(teamname) {
    console.log("Select team from the list...");
    const teamItem = this.page.locator("div.divTableRow.team-row >> div.divTableCell", {
      hasText: teamname,
    });
    await teamItem.waitFor({ state: "visible" });
    await teamItem.click();
    const sectionTitle = this.page.locator("span.sectionTitle", {
      hasText: teamname,
    });
    await sectionTitle.waitFor({ state: "visible" });
  }

  /**
   * This method approves or rejects an assistant based on the provided assistant name and button text.
   * It performs the following actions:
   * 1. Waits for and clicks the new assistants tab to make it visible.
   * 2. Locates the row containing the specified assistant name.
   * 3. Locates the button (either approve or reject) in the same row by its text.
   * 4. Waits for the button to be visible, then clicks it.
   * 5. Waits for the confirmation button to appear, then clicks it.
   * 6. Waits for the approval message to be visible.
   * 7. Logs the action taken for the assistant.
   *
   * @param {string} assistantName - The name of the assistant to approve or reject.
   * @param {string} buttonText - The text of the button to click (e.g., "Approve" or "Reject").
   * @returns {Promise<void>} A promise that resolves once the assistant is approved or rejected.
   * @throws {Error} If any element is not found or there is an issue clicking the button.
   *
   * @author Sean McLemore
   */
  async approveOrRejectAssistants(assistantName, buttonText) {
    console.log("Verifying button: " + buttonText);
    await this.newAssistantsTab.waitFor({ state: "visible" });
    await this.newAssistantsTab.click();
    try {
      const teamCell = this.page.locator(`div.divTableCell`, {
        hasText: assistantName,
      });

      const row = teamCell.locator("..");
      const approveOrRejectBtn = row.locator(`div.divTableCell button:has-text("${buttonText}")`);
      await approveOrRejectBtn.waitFor({ state: "visible" });
      await approveOrRejectBtn.click();
      await await this.approveAssistantconfirmationBtn.waitFor({ state: "visible" });
      await this.approveAssistantconfirmationBtn.click();
      await this.approvedMsg.waitFor({ state: "visible" });
      console.log(`Clicked the '${buttonText}' button for team '${assistantName}'`);
    } catch (error) {
      console.error(`Error clicking the button for team '${assistantName}':`, error);
    }
  }
}
