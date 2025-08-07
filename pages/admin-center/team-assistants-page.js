import { waitForLoader } from "../../utils/admin-center-helper";

/**
 * @module TeamAssistants
 * Represents the team assistant of the admin center web application.
 * Provides methods to interact with elements in the team assistant page.
 * @author Sean Mclemore
 */
export class TeamAssistantsPage {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.addteamBtn = page.getByText("Add Team");
    this.newAssistantsTab = page.locator("div[class*='cnx-tabs']:has-text('New assistants')");
    this.approveAssistantconfirmationBtn = page.locator("button.btn.btn-primary", { hasText: "Approve" });
    this.approvedMsg = page.locator("div.modalfinal-header", { hasText: "Approved Successfully" });
    this.refreshBtn = page.locator('button[title="Refresh"]');
    this.modalClose = page.locator('div.modal-footer button:has-text("Close")');
    this.btnGoBack = page.locator('button:has-text("Go Back")');
    //this.teamAssistantsTitle = page.locator('"div.pageTitle", { hasText: "Team Assistants" }');
    this.teamAssistantsTitle = page.locator("div.pageTitle", { hasText: "Team Assistants" });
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
    await waitForLoader(this.page);
    console.log("Select team from the list...");
    const teamItem = this.page.locator("div.divTableRow.team-row >> div.divTableCell", {
      hasText: teamname,
    });
    await teamItem.waitFor({ state: "visible" });
    await teamItem.click();
    await waitForLoader(this.page);
    const sectionTitle = this.page.locator("span.sectionTitle", {
      hasText: teamname,
    });
    await sectionTitle.waitFor({ state: "visible" });
    console.log("clicked", teamItem);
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
   * @param {string} goBack - this is a flag to close modal and go back to the main assistant list.
   * @returns {Promise<void>} A promise that resolves once the assistant is approved or rejected.
   * @throws {Error} If any element is not found or there is an issue clicking the button.
   *
   * @author Sean McLemore
   */
  async approveOrRejectAssistants(assistantName, buttonText, goBack = false) {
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
      if (goBack) {
        await this.modalClose.click();
        await this.btnGoBack.click();
      }
    } catch (error) {
      console.error(`Error clicking the button for team '${assistantName}':`, error);
    }
  }

  /*
  * This method captures approve or pending assistant count in the team assistant page 
  * @param {string} statusText - carries "Approved:"/"Pending:" string value to pass in locator 
  * @param {int} indexToExtract - carries 1 or 2 index to handle for approve and pending assistant count
  * @returns {actualAssistantCount,
      assistantCount,}  - to return assistant row count and approved /pending count
  * @throws {Error} - If any error in approve Or Pending Assistant Count 
  * @author Lalitha
  */
  async approveOrPendingAssistantCount(statusText, indexToExtract) {
    try {
      await this.page.locator("div.divTableBody").waitFor({ state: "visible" });
      const assistantTableBody = await this.page.locator("div.divTableBody");
      const assistantTableRows = await assistantTableBody.locator("div.divTableRow");
      if ((await assistantTableRows.count()) === 0) {
        throw new Error("No assistant table rows found");
      }
      await assistantTableRows.nth(0).waitFor({ state: "visible" });
      const assistantRowCount = await assistantTableRows.count();
      const actualAssistantCount = parseInt(assistantRowCount);
      console.log("Assistant Row count:", actualAssistantCount);
      const assistantSpan = await this.page.locator("span").filter({ hasText: statusText });

      if (!assistantSpan || !(await assistantSpan.innerText())) {
        throw new Error(`Span with text "${statusText}" not found or empty`);
      }
      const assistantText = await assistantSpan.innerText();
      const parts = assistantText.split(":");
      const countPart = parts[indexToExtract].trim();
      const assistantCount = parseInt(countPart);
      console.log("Assistant count for Approved/Pending:", assistantCount);
      return {
        actualAssistantCount,
        assistantCount,
      };
    } catch (error) {
      console.error("Error in approveOrPendingAssistantCount:", error.message);

      return {
        actualAssistantCount: null,
        assistantCount: null,
        error: error.message,
      };
    }
  }

  /*
   * This method captures approve or pending assistant tab count in the team assistant page
   * @param {string} assistantTabName - carries New assistants/Active assistants string value to pass in locator
   * @returns assistantTabCount - to return assistant tab count based on the parameter
   * @throws {Error} - if number not found in the New assistants/Active assistants tab.
   * @author Lalitha
   */
  async teamAssistanttab(assistantTabName) {
    if (assistantTabName === "New assistants") {
      const assistantsTabSelector = await this.page.locator(
        "//div[@class='cnx-tabs' and contains(text(), '" + assistantTabName + "')]"
      );
      await assistantsTabSelector.waitFor({ state: "visible" });
      await assistantsTabSelector.click();
    }
    const newAssistantActiveTab = await this.page.locator(`div.cnx-tabs-active:has-text("${assistantTabName}")`);
    await newAssistantActiveTab.waitFor({ state: "visible" });
    const newAssistantText = await newAssistantActiveTab.textContent();
    const numberRegex = /\d+/;
    const match = numberRegex.exec(newAssistantText);
    if (match) {
      const newAssistantTabCount = match[0];
      console.log("Assistant Tab Count:", newAssistantTabCount);
      const assistantTabCount = parseInt(newAssistantTabCount);
      return assistantTabCount;
    } else {
      console.log("Number not found in the text.");
      return 0;
    }
  }
}
