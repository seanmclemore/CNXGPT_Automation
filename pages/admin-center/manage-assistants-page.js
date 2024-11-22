import { PageFactory } from "../../components/pageFactory";
let adminCenterLeftPanel;

/**
 * @module ManageAssistants
 * Represents the manage assistant of the admin center web application.
 * Provides methods to interact with elements in the manage assistant page.
 * @author Sean Mclemore
 */
export class ManageAssistantsPage {
  constructor(page) {
    this.page = page;
    const factory = new PageFactory(page);
    adminCenterLeftPanel = factory.createComponent("adminCenterLeftPanel");
    this.searchBox = page.locator('input[type="text"]').first();
    this.removeAssistantconfirmationBtn = page.locator("button", { hasText: "Remove" });
  }

  /**
   * Deletes an assistant by navigating to the "Manage Assistants" page and searching for the assistant.
   *
   * @param {string} assistantName - The name of the assistant to delete.
   * @returns {Promise<void>} A promise that resolves once the navigation and search are completed.
   * @author Sean Mclemore
   */
  async deleteAssistant(assistantName) {
    console.log("Navigating to manage assistant page...");
    await adminCenterLeftPanel.navigateToManageAssistantsUrl();
    await this.searchAssistant(assistantName);
    const teamCell = this.page.locator(`div.divTableCell`, {
      hasText: assistantName,
    });
    const row = teamCell.locator("..");
    const button = row.locator("i.fa-trash");
    await button.waitFor({ state: "visible" });
    await button.click();
    await this.removeAssistantconfirmationBtn.waitFor({ state: "visible" });
    await this.removeAssistantconfirmationBtn.click();
    console.log("deleted: " + assistantName);
  }

  /**
   * This method searches for an assistant by entering the assistant's name into a search box and pressing the Enter key.
   * It performs the following actions:
   * 1. Waits for the search box to become visible.
   * 2. Fills the search box with the provided assistant name.
   * 3. Simulates pressing the Enter key to initiate the search.
   *
   * @param {string} assistantName - The name of the assistant to search for.
   * @returns {Promise<void>} A promise that resolves once the search is performed.
   *
   * @author Sean McLemore
   */
  async searchAssistant(assistantName) {
    console.log("Search assistant: " + assistantName);
    await this.searchBox.waitFor({ state: "visible" });
    await this.searchBox.fill(assistantName);
    await this.searchBox.press("Enter");
  }
}
