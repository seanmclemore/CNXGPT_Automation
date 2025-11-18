import { waitForLoader } from "../../utils/admin-center-helper";
import { validateToastAlertMessage } from "../../utils/e-alerts-helper";
import { PaginationComponent } from "../../components/admin-center/pagination-component";

/**
 * This component contains all elements of add, rename and delete Teams under Teams menu
 * Provides methods to interact with elements within the teams page.
 * @author Lalitha / Sean McLemore
 */
export class AdminCenterTeamPage {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.addteamBtn = page.getByText("Add Team").first();
    this.enterteamname = page.locator('input[name="model.TeamName"]');
    this.createTeamBtn = page.getByRole("button", { name: "Create" });
    this.goBackBtn = page.getByText("Go Back");
    this.deleteBtn = page.getByText("Delete Team");
    this.confirmBtn = page.getByRole("button", { name: "Confirm" });
    this.renameBtn = page.getByText("Rename Team");
    this.addTeamMemberBtn = page.getByRole("button", { name: "Add Team Member" });
    this.memberSearch = page.locator(".form-control");
    this.addmemberSearch = page.getByRole("button", { name: "Add", exact: true });
    this.itemsPerPage = page.getByRole("Textbox").nth(2);
    this.editIcon = page.locator("i.fa-pen-to-square").first();
    this.roleComboBox = page.getByRole("combobox");
    this.roleUpdateBtn = page.getByRole("button", { name: "Update" });
    this.firstMemberChk = page.getByRole("checkbox").nth(1);
    this.secondMemberChk = page.getByRole("checkbox").nth(2);
    this.editSeletedBtn = page.getByRole("button", { name: "Edit Selected" });
    this.deleteSeletedBtn = page.getByRole("button", { name: "Delete Selected" });
    this.okBtn = page.getByRole("button", { name: "Ok", exact: true });
    this.showOrHideBtn = page.locator('button:has-text("Show/Hide")');
    this.tokenRequestIcon = page.locator(".fa-regular").first();
    this.requestBtn = page.getByRole("button", { name: "Request", exact: true });
    this.updateBtn = page.getByText("Update");
    this.addTeamMemberssearchIcon = page.getByTestId("member-search-button");
    this.selectBtn = page.getByText("Select All", { exact: true });
    this.clearAllBtn = page.getByText("Clear All", { exact: true });

    // Pagination selectors for this page
    this.paginationSelectors = {
      nextButton: (page) => page.getByTestId("next-button-team-selection-pagination"),
      prevButton: (page) => page.getByTestId("go-previous-page-button-team-selection-pagination"),
      firstButton: (page) => page.getByTestId("go-first-page-button-team-selection-pagination"),
      lastButton: (page) => page.getByTestId("last-page-button-team-selection-pagination"),
      currentPageNumber: (page) => () => page.locator("li.page-item.active > button.page-link"),
      goToPageInput: (page) => page.getByTestId("go-to-page-button-team-selection-pagination"),
      itemsPerPageInput: (page) => page.getByTestId("change-page-size-selection-team-selection-pagination"),
      updateItemsPerPageBtn: (page) => page.getByTestId("update-page-size-button-team-selection-pagination"),
      pageButtons: (page) => page.getByTestId(/^go-to-page-button-team-selection-pagination-/),
    };

    // Lazy initialization
    this.pagination = null;
  }

  // ========= Private helpers =========

  /**
   * Returns the locator for the team member search box in the Teams table.
   * @private
   */
  _getTeamMemberSearchBox() {
    return this.page
      .getByRole("article")
      .locator("div", { hasText: "Select All | Clear All (Current page) Show/Hide" })
      .getByRole("textbox");
  }

  // ========= Core methods =========
  /**
   * Creates a new team and verifies its creation.
   * @param {string} teamName
   * @param {any} assert
   */
  async createTeamAndVerify(teamName, assert) {
    console.log(`➡ Creating new team: ${teamName}`);
    await this.addTeam(teamName);
    const toast = this.page.getByText(`Team ${teamName} created.`);
    await assert.assertElementVisible(toast);

    const teamVisible = this.page.getByText(teamName, { exact: true });
    await assert.assertElementVisible(teamVisible);
    console.log("Team created successfully");
  }
  /**
   * Adds members to a team and verifies they were added.
   * @param {string} teamName
   * @param {string[]} members
   * @param {any} assert
   */
  async addMembersToTeam(teamName, members, assert) {
    console.log(`➡ Adding members to ${teamName}`);
    await this.addTeamMemberButton();
    await this.addTeamMember(members);

    const actualMembers = await this.captureTeamNameFromTable();
    await assert.assertArrayContainsAllElements(actualMembers, members);
    console.log("Team members added successfully");
  }

  /**
   * Deletes a team and verifies deletion.
   * @param {string} teamName
   * @param {any} assert
   */
  async deleteTeamAndVerify(teamName, assert) {
    await this.goBack();
    await this.selectNewTeamName(teamName);
    await this.deleteTeam(teamName);

    const deleteToast = this.page.getByText(`${teamName} was deleted.`);
    await assert.assertElementVisible(deleteToast);
    console.log(`Team '${teamName}' deleted successfully`);
  }

  /**
   * Deletes multiple members and verifies deletion.
   * @param {any} assert
   */
  async deleteMultipleMembersAndVerify(assert) {
    await this.deleteMultipleTeamMember();
    const toast = this.page.getByText("(2) Members Deleted");
    await assert.assertElementVisible(toast);
    console.log("Multiple members deleted");
  }

  /**
   * Deletes a single member and verifies deletion.
   * @param {any} assert
   */
  async deleteSingleMemberAndVerify(assert) {
    const deletedMember = await this.deleteSingleTeamMember();
    const toast = this.page.getByText(`${deletedMember} was deleted.`);
    await assert.assertElementVisible(toast);
    console.log(`Member '${deletedMember}' deleted successfully`);
  }

  /**
   * Adds a team using the UI.
   * @param {string} teamName
   */
  async addTeam(teamName) {
    console.log("entered add team method");
    await this.addteamBtn.click();
    await this.enterteamname.click();
    await this.enterteamname.fill(teamName);
    await this.createTeamBtn.click();
  }

  /**
   * Navigates back in Teams page.
   */
  async goBack() {
    await this.goBackBtn.click();
  }

  /**
   * Search for a single team member by name and delete them if found.
   * Returns true if deleted, false if not found.
   */
  async searchAndDeleteSingleTeamMember(memberName) {
    console.log("Show member:", memberName);

    const searchBox = this._getTeamMemberSearchBox();
    await searchBox.fill(memberName);

    const searchButton = this.page.getByRole("button", { name: "" });
    await searchButton.click();

    await this.page.waitForTimeout(1000);

    const memberCell = this.page.getByText(memberName, { exact: true });

    try {
      await memberCell.waitFor({ state: "visible", timeout: 5000 });

      const row = memberCell.locator("..");
      const trashIcon = row.locator('i[data-testid^="delete-team-member-button"]');
      await trashIcon.waitFor({ state: "visible", timeout: 3000 });
      await trashIcon.click();

      await this.confirmBtn.waitFor({ state: "visible", timeout: 3000 });
      await this.confirmBtn.click();

      await closeAllToasts(this.page);

      console.log(`Deleted: ${memberName}`);
      return true;
    } catch {
      console.log(`Not found or not visible: ${memberName}`);
      return false;
    }
  }

  /*
   * This method is to return the column header locator to perform verification steps n the team member and team assistant table
   * @param {string} showStatus - checks for both "Hide" and "Show" locators in the same method
   * @param {string} columnNames - passing column names one by one and perform validation.
   * @author Lalitha
   */
  async getColumnHeaderLocator(showStatus, columnName) {
    const columnLocator = this.page
      .locator(`.divTableHead`, {
        hasText: columnName,
      })
      .first();

    if (showStatus === "Hide") {
      console.log(`Validating column '${columnName}' is hidden`);
      await columnLocator.waitFor({ state: "hidden" });
      return columnLocator;
    } else if (showStatus === "Show") {
      console.log(`Validating column '${columnName}' is visible`);
      await columnLocator.waitFor({ state: "visible" });
      return columnLocator;
    } else {
      throw new Error(`Invalid showStatus: ${showStatus}`);
    }
  }
  /**
   * Searches for a team by name using the team search bar.
   * Waits for the team to appear after searching.
   * @param {string} teamName - The name of the team to search for.
   */
  async searchTeam(teamName) {
    console.log(`Searching for team: ${teamName}`);
    const searchBox = this.page.getByTestId("search-input-team-search");
    await searchBox.fill("");
    await searchBox.fill(teamName);
    await searchBox.press("Enter");
    const teamCell = this.page.locator(".divTableCell", { hasText: teamName });

    try {
      await teamCell.waitFor({ state: "visible", timeout: 5000 });
      console.log(`Team "${teamName}" found.`);
      return true;
    } catch {
      console.warn(`Team "${teamName}" not found.`);
      return false;
    }
  }

  /**
   * Selects a team by name from the table.
   * @param {string} teamName
   */
  async selectNewTeamName(teamName) {
    try {
      // Step 1: Use search bar to locate the team first
      //const found = await this.searchTeam(teamName);
      const found = true;
      // Step 2: If found, click it
      if (found) {
        console.log(`Team "${teamName}" found. Selecting team.`);
        const teamElement = this.page.locator("div.divTableRow.team-row >> div.divTableCell", {
          hasText: teamName,
        });
        await teamElement.waitFor({ state: "visible", timeout: 5000 });
        await teamElement.click({ force: true });
      } else {
        console.warn(`Team "${teamName}" not found in search results.`);
      }
    } catch (error) {
      console.error("Error selecting team:", error);
    }
  }

  /**
   * Searches for a team member by name.
   * Returns true if the member is visible in the table, false otherwise.
   */
  async searchSingleTeamMember(memberName) {
    console.log(`Searching for member in teams list: ${memberName}`);

    const searchBox = this._getTeamMemberSearchBox();
    await searchBox.waitFor({ state: "visible" });
    await searchBox.fill("");
    await searchBox.fill(memberName);

    console.log("Triggering search via Enter key");
    await searchBox.press("Enter");

    await this.page.waitForTimeout(500);

    const memberCell = this.page.getByText(memberName, { exact: true });

    try {
      await memberCell.waitFor({ state: "visible", timeout: 5000 });
      console.log(`Member "${memberName}" found`);
      return true;
    } catch {
      console.log(`Member "${memberName}" not found`);
      return false;
    }
  }

  /**
   * Renames a team
   * @param {string} renameTeam
   */
  async editTeam(renameTeam) {
    try {
      await this.renameBtn.click();
      await this.enterteamname.fill(renameTeam);
      await this.updateBtn.click();
      console.log(`Team renamed to "${renameTeam}" successfully.`);
    } catch (error) {
      console.error(`Error renaming team: ${error.message}`);
    }
  }

  /**
   * Deletes a team by clicking Delete button and Confirm.
   * @param {string} teamName
   */
  async deleteTeam(teamName) {
    try {
      await this.deleteBtn.click();
      await this.confirmBtn.click();
      console.log(`Team "${teamName}" successfully deleted.`);
    } catch (error) {
      console.error(`Error deleting team: ${error.message}`);
    }
  }

  async addTeamMemberButton() {
    await this.addTeamMemberBtn.click();
    console.log("Clicked add team member button");
  }

  async addTeamMember(memberList) {
    console.log("Adding team members:", memberList);
    await this.memberSearch.click();

    for (const member of memberList) {
      console.log(`→ Adding member: ${member}`);
      await this.memberSearch.fill(member);
      await this.addTeamMemberssearchIcon.click();

      const button = this.page.getByRole("button", { name: member });
      await button.waitFor({ state: "visible", timeout: 5000 });
      await button.click();
    }

    await this.addmemberSearch.click();

    const toastLocator = this.page.locator('div.toast-body:has-text("added")');
    try {
      await toastLocator.first().waitFor({ state: "visible", timeout: 5000 });
      console.log("Toast appeared after adding members");
    } catch {
      console.warn("No toast appeared after clicking Add");
    }

    await closeAllToasts(this.page);

    console.log("Added all members and closed all popups:", memberList);
  }

  async captureTeamNameFromTable() {
    const actualMembers = [];
    await this.page.locator("div.divTableBody").waitFor({ state: "visible" });
    const tableRows = await this.page.locator("div.divTableBody div.divTableRow").elementHandles();
    for (const row of tableRows) {
      const cells = await row.$$("div.divTableCell");
      const firstCellValue = (await cells[1].textContent()).trim();
      actualMembers.push(firstCellValue);
    }
    console.log("Extracted members:", actualMembers);
    return actualMembers;
  }

  async captureTeamMemberCount() {
    await this.page.getByText("users available").waitFor({ state: "visible" });
    const countText = await this.page.getByText("users available").textContent();
    const count = parseInt(countText.match(/\d+/)[0], 10);
    console.log("Total members Count:", count);
    return count;
  }

  // ========= Pagination & Table methods =========

  /**
   * Checks pagination behavior and returns the row count after clicking a button.
   * @param {import('@playwright/test').Page} page - The Playwright page object.
   * @param {string} buttonSelector - Selector for the pagination button to click.
   * @returns {Promise<{finalCount: number}>} Object containing final row count.
   */
  async checkPaginationAndGetRowCount(page, buttonSelector) {
    try {
      const buttonToClick = page.locator(buttonSelector);
      await page.locator(".divTableBody").waitFor({ state: "visible" });
      const rows = page.locator(".divTableBody div.divTableRow");
      await this.itemsPerPage.fill("2");
      await page.locator("i.fa-solid.fa-arrow-right").click();
      await buttonToClick.click();
      const finalRowCount = await rows.count();
      console.log("Final row count:", finalRowCount);
      return { finalCount: finalRowCount };
    } catch (error) {
      console.error("Error in pagination:", error);
      return { finalCount: 0 };
    }
  }

  // ========= Team Member Edit / Delete =========

  async editSingleTeamMember() {
    await this.editIcon.click();
    await this.roleComboBox.waitFor({ state: "visible" });
    await this.roleComboBox.click();
    const selectElement = this.page.locator("select.form-control");
    await selectElement.selectOption({ value: "3" });
    await this.roleUpdateBtn.click();
    console.log("Updated member role to Admin");
  }

  async editMultipleTeamMember() {
    await this.selectBtn.waitFor({ state: "visible" });
    await this.selectBtn.click();
    await this.page.waitForTimeout(2000);
    await this.editSeletedBtn.click();
    await this.roleComboBox.click();
    await this.page.locator("select.form-control").selectOption({ value: "3" });
    await this.roleUpdateBtn.click();
  }

  async deleteSingleTeamMember() {
    await this.firstMemberChk.check();
    const firstRow = this.page.locator(".divTableBody div.divTableRow").first();
    const deletedMember = (await firstRow.locator(".divTableCell").nth(1).textContent()).trim();
    await firstRow.locator(".fa-trash").click();
    await this.confirmBtn.click();
    await closeAllToasts(this.page);
    return deletedMember;
  }

  async deleteMultipleTeamMember() {
    await this.firstMemberChk.check();
    await this.secondMemberChk.check();
    await this.deleteSeletedBtn.click();
    await this.confirmBtn.click();
  }

  // ========= Token Request Methods =========

  async isRequestMoreTokensAvailable() {
    try {
      await this.page
        .locator('span[aria-label="Request more tokens"]')
        .first()
        .waitFor({ state: "visible", timeout: 10000 });
      return true;
    } catch {
      return false;
    }
  }

  async requestMoreTokens() {
    try {
      await this.page.locator("div.divTableBody").waitFor({ state: "visible" });
      const rows = this.page.locator('div.divTableRow:has(span[aria-label="Request more tokens"])');
      const rowCount = await rows.count();
      if (rowCount === 0) {
        throw new Error("No user with 'Request more tokens' icon found.");
      }
      const firstRow = rows.first();
      const userName = (await firstRow.locator("div.divTableCell").nth(1).innerText()).trim();
      await firstRow.locator('span[aria-label="Request more tokens"]').click();
      await this.requestBtn.click();
      await validateToastAlertMessage(this.page, `Token Requested for ${userName}`);
      return userName;
    } catch (error) {
      console.error("Failed to request more tokens:", error);
      throw error;
    }
  }

  async tokenRequestBtnSingleMember() {
    await waitForLoader(this.page);
    await this.tokenRequestIcon.click();
    await this.requestBtn.click();
    const toastBodyText = await this.page.locator(".toast-body").textContent();
    console.log("Request Message:", toastBodyText);
    return toastBodyText;
  }

  /**
   * Clears any selected filters or checkboxes in the Team page.
   * This method is called before adding or editing team members.
   */
  async selectClearCheck() {
    console.log("Clearing existing team member selections or filters");

    const clearBtn = this.page.locator("button:has-text('Clear')");
    const clearCheck = this.page.locator("label:has-text('Select All') input[type='checkbox']");

    if (await clearBtn.isVisible()) {
      await clearBtn.click();
      console.log("Clicked Clear button");
    } else if (await clearCheck.isVisible()) {
      const isChecked = await clearCheck.isChecked();
      if (isChecked) {
        await clearCheck.click();
        console.log("Unchecked Select All checkbox");
      } else {
        console.log("No items were selected");
      }
    } else {
      console.log("No Clear button or Select All checkbox found on page");
    }

    await this.page.waitForTimeout(1000);
  }

  /*
   * This method is to validate check boxes in show/hide
   * @author Lalitha
   */
  async validateCheckboxes(columnName) {
    await this.showOrHideBtn.first().click();
    const checkboxes = this.page.locator(`input[type="checkbox"][id*="${columnName}"]`);
    const count = await checkboxes.count();

    for (let i = 0; i < count; i++) {
      const checkbox = checkboxes.nth(i);
      const isChecked = await checkbox.isChecked();

      if (!isChecked) {
        await checkbox.check();
        console.log(`Checkbox ${i + 1} (columnName: ${columnName}) was unchecked and is now checked.`);
      } else {
        console.log(`Checkbox ${i + 1} (columnName: ${columnName}) is already checked. Skipping.`);
      }
    }
  }

  /*
   * This method is to show/ hide the columns in the team member and team assistant table
   * @param {string} checkStatus - checkStatus carries "True" or "False" condition to see the column names are checked or not
   * @param {string} columnNames - passing column names as an array that checks for every column names
   * @author Lalitha
   */
  async showOrHide(checkStatus, columnNames) {
    if (!Array.isArray(columnNames)) {
      throw new Error("columnNames must be an array of strings");
    }
    await this.showOrHideBtn.first().click();
    await this.page.locator("button.btn-link >> i.fa-circle-xmark").waitFor({ state: "visible" });
    for (const columnName of columnNames) {
      await this.page.waitForSelector(`input[type="checkbox"][id*="${columnName}"]`, { state: "visible" });
      this.columnCheckbox = this.page.locator(`input[type="checkbox"][id*="${columnName}"]`);
      await this.columnCheckbox.setChecked(checkStatus);
      const isChecked = await this.columnCheckbox.isChecked();
      if (isChecked !== checkStatus) {
        throw new Error(`Checkbox for ${columnName} was not set to the expected state.`);
      }
    }
    await this.okBtn.click();
  }

  /*
   * This method is to fetch the table data "role" and verify the data is modified.
   * contains locator pointing to the first row , third cell and returns the content present in thrid cell.
   * @author Lalitha
   */
  async fetchTableCellData(rowNo) {
    const tableBody = await this.page.locator(".divTableBody");
    const targetRow = await tableBody.locator("div.divTableRow").nth(rowNo - 1);
    const memberStatusCell = targetRow.locator(".divTableCell").nth(3);
    return memberStatusCell.textContent();
  }

  // ========= Utility / Helpers =========

  async findUserEmail(userName) {
    const button = this.page.locator("button.btn.user-select:has(span)").filter({
      hasText: new RegExp(`${userName}.*@`),
    });
    return await button.isVisible();
  }

  //-------- Pagination Component Getter ---------

  /**
   * Use pagination to go to a specific page
   * @param {number} pageNumber
   */
  async goToPage(pageNumber) {
    // Lazy initialization check
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    await this.pagination.goToPage(pageNumber);
  }

  /**
   * Go to next page using pagination
   */
  async nextPage() {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    await this.pagination.goToNextPage();
  }

  /**
   * Get the current active page number from pagination.
   * @returns {Promise<number>} Current page number.
   */
  async getCurrentPageNumber() {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    return await this.pagination.getCurrentPageNumber();
  }

  /**
   * Go to previous page using pagination
   */
  async prevPage() {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    await this.pagination.goToPreviousPage();
  }

  /**
   * Navigate to the first page using pagination.
   */
  async goToFirstPage() {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    await this.pagination.goToFirstPage();
  }

  /**
   * Navigate to the last page using pagination.
   */
  async goToLastPage() {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    await this.pagination.goToLastPage();
  }
  /**
   * Get the total number of pages available in the table.
   * @returns {Promise<number>} Total number of pages.
   */
  async getTotalPages() {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    return await this.pagination.getTotalPages();
  }

  /**
   * Get the current items per page setting from pagination.
   * @returns {Promise<number>} Number of items displayed per page.
   */
  async getItemsPerPage() {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    return await this.pagination.getItemsPerPage();
  }

  /**
   * Change items per page using pagination
   * @param {number} count
   */
  async changeItemsPerPage(count) {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    await this.pagination.changeItemsPerPage(count);
  }
}

/**
 * Closes all visible toast notifications on the page.
 * Loops through all active toasts and clicks their close buttons if visible,
 * waiting for each toast to disappear before moving to the next.
 *
 * @param {import('@playwright/test').Page} page - The Playwright page object where toasts appear.
 * @returns {Promise<void>}
 */
export async function closeAllToasts(page) {
  let toasts = page.locator("div.toast.show");
  let count = await toasts.count();

  while (count > 0) {
    console.log(`Found ${count} toast(s) to close`);

    for (let i = 0; i < count; i++) {
      const toast = toasts.nth(i);
      const closeBtn = toast.locator('button.btn-close[aria-label="Close"]');

      if (await closeBtn.isVisible()) {
        try {
          await closeBtn.click();
          console.log(`Closed toast ${i + 1}`);
        } catch (error) {
          console.warn(`Failed to close toast ${i + 1}:`, error);
        }
      }

      await toast.waitFor({ state: "hidden", timeout: 3000 }).catch(() => {});
    }

    toasts = page.locator("div.toast.show");
    count = await toasts.count();
  }

  console.log("All toasts closed");
}
