//@ts-check
import { PageFactory } from "../../components/pageFactory";
let adminCenterLeftPanel;
let addAssistantPage;

/**
 * @module ManageAssistants
 * Represents the manage assistant of the admin center web application.
 * Provides methods to interact with elements in the manage assistant page.
 * @author Sean Mclemore
 */
export class ManageAssistantsPage {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    const factory = new PageFactory(page);
    adminCenterLeftPanel = factory.createComponent("adminCenterLeftPanel");
    this.searchBox = page.locator('input[type="text"]').first();
    this.removeAssistantconfirmationBtn = page.locator("button", { hasText: "Remove" });
    this.addAssistantBtn = page.getByRole("button", { name: "Add Assistant" });
    this.searchBtn = page.locator("form button.btn.rounded-circle").first();
    addAssistantPage = factory.createPage("addAssistantPage");
    this.showHideBtn = page.getByRole("button", { name: "Show/Hide" });
    this.selectAllBtn = page.getByRole("button", { name: "Select All" });
    this.clearAllBtn = page.getByRole("button", { name: "Clear All" });
    this.bulkModelUpdateBtn = page.getByRole("button", { name: "Bulk Model Update" });
    this.itemsPerPage = page.locator("form input[type='text']").nth(3);
    this.gotoPageTxtBox = page.locator("form input[type='text']").nth(2);
    this.paginationArrowBtn = page.locator("button.btn.rounded-circle").nth(1);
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
  }

  async updateAssistant(assistantName, updatedDescription) {
    console.log("Navigating to manage assistant page...");
    await adminCenterLeftPanel.navigateToManageAssistantsUrl();
    await this.searchAssistant(assistantName);
    const teamCell = this.page.locator(`div.divTableCell`, {
      hasText: assistantName,
    });
    const row = teamCell.locator("..");
    const editBtn = row.locator("div.divTableCell i.fa-regular.fa-pen-to-square.icon-small");
    await editBtn.waitFor({ state: "visible" });
    await editBtn.click();

    await addAssistantPage.description.waitFor({ state: "visible" });
    await addAssistantPage.description.fill(updatedDescription);

    await addAssistantPage.UpdateBtn.waitFor({ state: "visible" });
    await addAssistantPage.UpdateBtn.click();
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
    await this.searchBox.fill("");
    await this.searchBox.fill(assistantName);
    await this.page.waitForTimeout(2000);
    await this.searchBox.press("Enter");
    await this.page.waitForTimeout(3000);
  }

  async addAssistant(assistantFieldsObj) {
    console.log("Manage page: " + assistantFieldsObj.name);
    await addAssistantPage.assistantName.fill(assistantFieldsObj.name);
    await addAssistantPage.assistantName.press("Tab");

    await addAssistantPage.category.selectOption(assistantFieldsObj.category);

    await addAssistantPage.description.fill(assistantFieldsObj.description);
    await addAssistantPage.instructions.fill(assistantFieldsObj.instruction);

    if (assistantFieldsObj.model !== "") {
      await addAssistantPage.model.selectOption(assistantFieldsObj.model);
    }

    await this.page.locator("form").filter({ hasText: "Assistant Name Category" }).getByRole("textbox").nth(4).click();
    await this.page
      .locator("form")
      .filter({ hasText: "Assistant Name Category" })
      .getByRole("textbox")
      .nth(4)
      .fill(assistantFieldsObj.ownerSearchKeyword);

    await this.page.getByLabel(assistantFieldsObj.ownerName).check();
    addAssistantPage.sharedWith.waitFor({ state: "visible" });
    addAssistantPage.sharedWith.selectOption(assistantFieldsObj.sharedWith);

    console.log(assistantFieldsObj.teams);
    if (assistantFieldsObj.teams.length !== 0) {
      for (const teamName of assistantFieldsObj.teams) {
        const teams = this.page.locator(`input#${teamName}`);
        await teams.waitFor({ state: "visible", timeout: 5000 });
        await teams.check({ trial: true });
        await teams.check();
      }
    }

    await addAssistantPage.addBtn.click();
    await this.searchBox.fill(assistantFieldsObj.name);
    await this.searchBox.press("Enter");
  }
}
