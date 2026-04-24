import { validateToastAlertMessage } from "../../utils/e-alerts-helper";
import { PaginationComponent } from "../../components/admin-center/pagination-component";

/**
 * Operator positions in the Blazor-Bootstrap Grid filter dropdown menu (v3.3.1).
 * The dropdown renders operators in a fixed order — the position is stable across
 * locales, whereas the visible label ("Contains", "Starts with") is translated.
 */
export const UNASSIGNED_FILTER_OPERATOR_INDEX = {
  contains: 0,
  doesNotContain: 1,
  startsWith: 2,
  endsWith: 3,
  equals: 4,
  notEquals: 5,
  clear: 6,
};

/**
 * Stable operator symbols displayed on the filter button (e.g. `*a*` for Contains,
 * `=` for Equals). Used to wait for Blazor's server-side re-render to complete
 * after an operator click. The "Clear" option only empties the input value — it
 * does NOT reset the operator — so there is no symbol check for it.
 */
const UNASSIGNED_FILTER_OPERATOR_SYMBOL = {
  contains: "*a*",
  doesNotContain: "!*a*",
  startsWith: "a**",
  endsWith: "**a",
  equals: "=",
  notEquals: "!=",
};
import { waitForLoader } from "../../utils/admin-center-helper";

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
    this.confirmBtn = page.getByRole("button", { name: "Confirm" });
    this.addTeamMemberBtn = page.getByRole("button", { name: "Add Team Member" });
    this.memberSearch = page.locator(".form-control");
    this.addmemberSearch = page.getByRole("button", { name: "Add", exact: true });
    this.itemsPerPage = page.getByRole("Textbox").nth(2);
    this.roleComboBox = page.getByRole("combobox");
    this.roleUpdateBtn = page.getByRole("button", { name: "Update" });
    this.editSeletedBtn = page.getByRole("button", { name: "Edit Selected" });
    this.okBtn = page.getByRole("button", { name: "Ok", exact: true });
    this.showOrHideBtn = page.locator('button:has-text("Show/Hide")');
    this.requestBtn = page.getByRole("button", { name: "Request", exact: true });
    this.addTeamMemberssearchIcon = page.getByTestId("member-search-button");
    this.selectBtn = page.getByText("Select All", { exact: true });
    this.clearAllBtn = page.getByText("Clear All", { exact: true });

    // SuperAdmin sync button — recalculates TotalMembers from UserTeam collection
    this.syncMemberCountButton = page.getByTestId("sync-team-member-count-button");

    // Unassigned users section
    this.viewUnassignedBtn = page.getByTestId("view-unassigned-users-button");
    this.viewTeamsBtn = page.getByTestId("view-teams-button");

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

  async editMultipleTeamMember() {
    await this.selectBtn.waitFor({ state: "visible" });
    await this.selectBtn.click();
    await this.page.waitForTimeout(2000);
    await this.editSeletedBtn.click();
    await this.roleComboBox.click();
    await this.page.locator("select.form-control").selectOption({ value: "3" });
    await this.roleUpdateBtn.click();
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

  // ========= AI-Reviewed Token Request Methods =========

  /**
   * Returns usernames of the first N team members who have 0 tokens and no pending token request.
   * Rows are rendered with the `+` request-tokens icon; we accept either the modern
   * `data-testid="request-tokens-team-member-button-*"` attribute or the older Tooltip-wrapped
   * `span[aria-label="Request more tokens"]` — whichever happens to be present on the deployed
   * build. If neither selector matches any row, returns an empty array (caller should skip).
   *
   * @param {number} count - Number of eligible members to return.
   * @returns {Promise<string[]>} Usernames (from second divTableCell) of eligible rows.
   */
  async getFirstZeroTokenMemberNames(count = 1) {
    await this.page.locator("div.divTableBody").waitFor({ state: "visible" });

    const modernRows = this.page.locator('div.divTableRow:has([data-testid^="request-tokens-team-member-button-"])');
    const legacyRows = this.page.locator('div.divTableRow:has(span[aria-label="Request more tokens"])');

    const modernCount = await modernRows.count();
    const legacyCount = await legacyRows.count();
    const rows = modernCount > 0 ? modernRows : legacyRows;
    const rowCount = modernCount > 0 ? modernCount : legacyCount;

    const take = Math.min(count, rowCount);
    const names = [];
    for (let i = 0; i < take; i++) {
      const name = (await rows.nth(i).locator("div.divTableCell").nth(1).innerText()).trim();
      names.push(name);
    }
    return names;
  }

  /**
   * Opens the single-user "Request increase token" modal by clicking the `+` icon
   * on the row for the given user name, then fills the business justification and submits.
   *
   * @param {string} userName - Name of a user whose row shows the + icon.
   * @param {string} justification - Text to enter into the business justification field.
   * @returns {Promise<void>}
   */
  async requestTokenIncreaseForUser(userName, justification) {
    const row = this.page.locator("div.divTableRow", {
      has: this.page.locator("div.divTableCell", { hasText: userName }),
    });
    await row.first().waitFor({ state: "visible" });

    const plusIcon = row.first().locator('[data-testid^="request-tokens-team-member-button-"]');
    await plusIcon.waitFor({ state: "visible" });
    await plusIcon.click();

    const textarea = this.page.getByTestId("modal-business-justification-textarea");
    await textarea.waitFor({ state: "visible" });
    await textarea.fill(justification);

    const requestBtn = this.page.getByTestId("modal-token-request-request-button");
    await requestBtn.waitFor({ state: "visible" });
    await requestBtn.click();

    // Modal closes on submit; confirmation toast is handled by caller via validateToastAlertMessage.
    await textarea.waitFor({ state: "hidden", timeout: 10000 });
  }

  /**
   * Selects the checkbox on rows whose second divTableCell matches a name in `userNames`.
   *
   * @param {string[]} userNames
   */
  async selectTeamMemberCheckboxes(userNames) {
    for (const name of userNames) {
      const row = this.page.locator("div.divTableRow", {
        has: this.page.locator("div.divTableCell", { hasText: name }),
      });
      await row.first().waitFor({ state: "visible" });
      const checkbox = row.first().locator('input[type="checkbox"]');
      await checkbox.check();
    }
  }

  /**
   * Clicks "Request Tokens for Selected" then fills bulk business justification and confirms.
   *
   * @param {string} justification
   */
  async bulkRequestTokensForSelected(justification) {
    const bulkBtn = this.page.getByTestId("request-tokens-selection-team-management-button");
    await bulkBtn.waitFor({ state: "visible" });
    await bulkBtn.click();

    const textarea = this.page.getByTestId("modal-bulk-business-justification-textarea");
    await textarea.waitFor({ state: "visible" });
    await textarea.fill(justification);

    const confirmBtn = this.page.getByTestId("modal-bulk-confirmation-confirm-button");
    await confirmBtn.waitFor({ state: "visible" });
    await confirmBtn.click();

    await textarea.waitFor({ state: "hidden", timeout: 10000 });
  }

  /**
   * Returns true if the user's row still shows the `+` request-tokens icon
   * (i.e. TokenBalance <= 0 AND IsTokenRequestPending === false).
   *
   * Useful to assert AI-approved path (icon should disappear) vs AI-rejected path
   * (request stays pending, so icon is hidden while pending).
   *
   * @param {string} userName
   * @returns {Promise<boolean>}
   */
  async hasPlusIconForUser(userName) {
    const row = this.page.locator("div.divTableRow", {
      has: this.page.locator("div.divTableCell", { hasText: userName }),
    });
    const plusIcon = row.first().locator('[data-testid^="request-tokens-team-member-button-"]');
    return await plusIcon
      .waitFor({ state: "visible", timeout: 3000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Refreshes the teams page by clicking the currently-selected team from the team list again,
   * which re-fetches team members (needed to pick up the AI-review status change).
   *
   * @param {string} teamName
   */
  async refreshTeamMembers(teamName) {
    await this.page.reload();
    const teamItem = this.page.locator("div.divTableRow.team-row").locator("div.divTableCell", { hasText: teamName });
    await teamItem.first().waitFor({ state: "visible", timeout: 10000 });
    await teamItem.first().click();
    await waitForLoader(this.page);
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

  // ========= Unassigned Users Methods =========

  /**
   * Clicks the "View Unassigned Users" button to switch to the unassigned users view.
   * @returns {Promise<void>}
   */
  async clickViewUnassigned() {
    await this.viewUnassignedBtn.waitFor({ state: "visible" });
    await this.viewUnassignedBtn.click();
    await waitForLoader(this.page);
    console.log("Clicked View Unassigned Users button");
  }

  /**
   * Clicks the "View Teams" button to return from the unassigned users view
   * back to the main Teams view (where tabs including User Mapping are accessible).
   */
  async clickViewTeams() {
    await this.viewTeamsBtn.waitFor({ state: "visible" });
    await this.viewTeamsBtn.click();
    await waitForLoader(this.page);
    console.log("Clicked View Teams button");
  }

  /**
   * Returns whether the unassigned users grid has at least one user entry visible.
   * @returns {Promise<boolean>}
   */
  async isUnassignedGridVisible() {
    return await this.page
      .locator('[data-testid^="unassigned-username-link-"]')
      .first()
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Returns the count of unassigned users listed in the grid.
   * @returns {Promise<number>}
   */
  async getUnassignedUserCount() {
    const links = this.page.locator('[data-testid^="unassigned-username-link-"]');
    await Promise.any([
      links.first().waitFor({ state: "visible", timeout: 10000 }),
      this.page
        .locator("div", { hasText: "No records to display" })
        .first()
        .waitFor({ state: "visible", timeout: 10000 }),
    ]).catch(() => {});
    return await links.count();
  }

  /**
   * Clicks on an unassigned user by zero-based index to open the "Add User to Teams" modal.
   * @param {number} index
   */
  async clickUnassignedUserByIndex(index) {
    const link = this.page.getByTestId(`unassigned-username-link-${index}`);
    await link.waitFor({ state: "visible" });
    await link.click();
    console.log(`Clicked unassigned user at index ${index}`);
  }

  /**
   * Checks whether a specific email address appears in the unassigned users grid.
   * Returns false if the grid is empty or the email is not listed.
   * @param {string} email
   * @returns {Promise<boolean>}
   */
  async isUserEmailInUnassignedList(email) {
    const gridVisible = await this.isUnassignedGridVisible();
    if (!gridVisible) {
      console.log("isUserEmailInUnassignedList(): unassigned grid is empty");
      return false;
    }
    const emailLink = this.page.locator('[data-testid^="unassigned-email-link-"]').filter({ hasText: email });
    return await emailLink
      .waitFor({ state: "visible", timeout: 3000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Reads the TotalMembers count from the team detail view header.
   * The header renders as: [TeamName] · [X Member | X Members]
   * where X is TeamSelected.TotalMembers from MongoDB.
   *
   * Use before and after clickSyncMemberCount() to verify the sync button
   * updates the count in-place without a page reload.
   *
   * @returns {Promise<number>}
   */
  /**
   * Reads the TotalMembers count from the team detail view header.
   * The header renders as: [TeamName] · [X Member | X Members]
   * where X is TeamSelected.TotalMembers from MongoDB.
   *
   * @param {number|null} [expectedCount=null] - When provided, waits up to 10s
   *   for the header to display exactly this count (e.g. pass 1 after sync to
   *   give Blazor's in-place re-render time to propagate). On timeout the method
   *   returns the current value, letting the caller's expect() surface the failure.
   * @returns {Promise<number>}
   */
  async getTeamDetailMemberCount(expectedCount = null) {
    // The team detail header renders the count as a standalone span with text
    // "N Member" (when N==1) or "N Members" (when N!=1). This pattern is unique
    // to that span — the team name uses sectionTitle class and the separator uses
    // the middle-dot character, so neither matches /^\d+ Members?$/.
    if (expectedCount !== null) {
      // Soft wait: give the UI time to update to the expected count.
      // Catch timeout so the caller's expect() reports the failure, not this method.
      const expectedPattern = new RegExp(`^${expectedCount} Members?$`);
      await this.page
        .locator("span")
        .filter({ hasText: expectedPattern })
        .waitFor({ state: "visible", timeout: 10000 })
        .catch(() => {});
    }

    const countSpan = this.page.locator("span").filter({ hasText: /^\d+ Members?$/ });
    await countSpan.waitFor({ state: "visible", timeout: 5000 });
    const text = await countSpan.textContent();
    const count = parseInt(text.match(/\d+/)?.[0] ?? "0", 10);
    console.log(`Team detail TotalMembers: ${count}`);
    return count;
  }

  /**
   * Clicks the "Sync Members Count" button (SuperAdmin-only, Teams page header).
   * SyncTeamMembersCountAsync re-aggregates UserTeam documents to fix denormalized
   * TotalMembers counts that drift when members are added via bulk upload.
   * The button is rendered above the view-mode conditional so it is accessible
   * from both the team list and team detail views.
   *
   * No loader appears after clicking from the team detail view — Blazor updates
   * TotalMembers in-place via SignalR re-render. Callers should wait for the
   * expected count to appear rather than relying on a loader signal.
   */
  async clickSyncMemberCount() {
    await this.syncMemberCountButton.waitFor({ state: "visible" });
    await this.syncMemberCountButton.click();
    console.log("Clicked Sync Member Count button");
  }

  /**
   * Creates a new team via the "Add Team" modal.
   * Clicks the "Add Team" button, fills the team name, submits the form,
   * and waits for the success toast to confirm creation.
   *
   * @param {string} teamName - The name for the new team.
   * @returns {Promise<void>}
   */
  async createTeam(teamName) {
    const addTeamBtn = this.page.getByTestId("add-team-button");
    await addTeamBtn.waitFor({ state: "visible" });
    await addTeamBtn.click();

    const nameInput = this.page.getByTestId("team-name-textbox");
    await nameInput.waitFor({ state: "visible" });
    await nameInput.fill(teamName);
    // Blazor's @bind-Value syncs model.TeamName on the change event (blur), not input.
    // Press Tab to trigger blur so the model is populated before clicking submit.
    await nameInput.press("Tab");

    const submitBtn = this.page.getByTestId("modal-submit-button");
    await submitBtn.waitFor({ state: "visible" });
    await submitBtn.click();

    await validateToastAlertMessage(this.page, `Team ${teamName} created.`);
    console.log(`Team "${teamName}" created successfully`);
  }

  /**
   * Deletes the currently selected (open) team by clicking "Delete Team" and confirming.
   * Must be called when the team member view is already open for the target team.
   * Waits for the deletion toast to confirm the operation completed.
   *
   * @returns {Promise<void>}
   */
  async deleteSelectedTeam() {
    const deleteBtn = this.page.getByTestId("delete-team-button");
    await deleteBtn.waitFor({ state: "visible", timeout: 10000 });
    await deleteBtn.click();

    // ModalConfirmation uses data-test-id (missing trailing 'd') — must use locator(), not getByTestId()
    const confirmBtn = this.page.locator('[data-test-id="modal-confirmation-confirm-button"]');
    await confirmBtn.waitFor({ state: "visible", timeout: 5000 });
    await confirmBtn.click();

    console.log("Team deletion confirmed");
  }

  // ========= Unassigned Users Filter Methods =========

  /**
   * Selects a filter operator on the Name or Email column of the Unassigned grid.
   * The Blazor-Bootstrap Grid uses Bootstrap's dropdown JS for the operator menu
   * and binds the operator click to a server-side handler, so the click must be
   * a trusted Playwright click (programmatic JS dispatch is ignored). Waits for
   * the dropdown to open, clicks the fixed-position `<li>`, then polls until the
   * button label reflects the new operator (or the input is empty, for "clear").
   * @param {"name"|"email"} column
   * @param {keyof typeof UNASSIGNED_FILTER_OPERATOR_INDEX} operator
   * @returns {Promise<void>}
   */
  async selectUnassignedFilterOperator(column, operator) {
    const index = UNASSIGNED_FILTER_OPERATOR_INDEX[operator];
    if (index === undefined) {
      throw new Error(`Unknown unassigned filter operator: "${operator}"`);
    }
    const columnIndex = column === "name" ? 0 : 1;
    // Open the dropdown with a real trusted click — Blazor ignores programmatic
    // (isTrusted=false) click events from page.evaluate().
    const triggerBtn = this.page.locator(".bb-grid-filter").nth(columnIndex);
    await triggerBtn.waitFor({ state: "visible" });
    await triggerBtn.click();
    // Wait for the dropdown to enter the `show` state before clicking an item —
    // clicking before Bootstrap has fully positioned the menu can race the
    // outside-click handler and close the menu silently.
    await this.page.waitForFunction(
      (columnIdx) => {
        const btn = document.querySelectorAll(".bb-grid-filter")[columnIdx];
        return btn?.parentElement.querySelector("ul.dropdown-menu")?.classList.contains("show");
      },
      columnIndex,
      { timeout: 5000 }
    );
    // Click the `<li>` wrapper — Blazor's delegated click listener handles the
    // bubbled event and updates the operator state. Force-click to skip the
    // actionability re-check that can miss the menu between open and close.
    const item = this.page
      .locator(".bb-grid-filter")
      .nth(columnIndex)
      .locator("xpath=following-sibling::ul[contains(@class,'dropdown-menu')]/li")
      .nth(index);
    await item.click({ force: true });
    // Wait for Blazor Server's round-trip re-render. For operator changes the
    // button label updates to the new symbol; for "clear" only the input is
    // emptied (operator is retained), so we wait on the input value instead.
    if (operator === "clear") {
      await this.page.waitForFunction(
        (columnIdx) => {
          const btn = document.querySelectorAll(".bb-grid-filter")[columnIdx];
          return btn?.parentElement.querySelector("input.form-control")?.value === "";
        },
        columnIndex,
        { timeout: 10000 }
      );
    } else {
      const expectedSymbol = UNASSIGNED_FILTER_OPERATOR_SYMBOL[operator];
      await this.page.waitForFunction(
        ({ columnIdx, expected }) => {
          const btn = document.querySelectorAll(".bb-grid-filter")[columnIdx];
          return btn?.textContent.trim() === expected;
        },
        { columnIdx: columnIndex, expected: expectedSymbol },
        { timeout: 10000 }
      );
    }
    console.log(`Selected "${operator}" filter on ${column} column`);
  }

  /**
   * Applies a filter to the Name or Email column: selects the operator (when not the
   * default "contains"), sets the text input, and dispatches both `input` and
   * `change` events so Blazor-Bootstrap's Grid picks up the value. Blocks until the
   * grid has re-rendered and the row count is stable, so the caller can immediately
   * query visible names/emails.
   * @param {"name"|"email"} column
   * @param {keyof typeof UNASSIGNED_FILTER_OPERATOR_INDEX} operator
   * @param {string} value
   * @returns {Promise<void>}
   */
  async applyUnassignedFilter(column, operator, value) {
    if (operator !== "contains") {
      await this.selectUnassignedFilterOperator(column, operator);
    }
    const columnIndex = column === "name" ? 0 : 1;
    await this.page.evaluate(
      ({ columnIdx, v }) => {
        const buttons = document.querySelectorAll(".bb-grid-filter");
        const input = buttons[columnIdx]?.parentElement.querySelector("input.form-control");
        if (!input) {
          throw new Error(`Filter input at column index ${columnIdx} not found`);
        }
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
        setter.call(input, v);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      },
      { columnIdx: columnIndex, v: value }
    );
    await this._waitForUnassignedFilterSettle();
    console.log(`Applied ${operator} filter "${value}" on ${column} column`);
  }

  /**
   * Waits for the Unassigned grid to settle after a filter change. Blazor Server
   * applies filters via a SignalR round-trip that typically takes 1-2s; without a
   * minimum wait the caller can race the re-render and read stale rows. The check
   * requires both a minimum 1.5s elapsed AND the row count to be unchanged for
   * 500ms, which covers both "filter reduced rows" and "filter had no effect" paths.
   * @returns {Promise<void>}
   * @private
   */
  async _waitForUnassignedFilterSettle() {
    await this.page.evaluate(() => {
      window.__bbGridSettleStart = Date.now();
      window.__bbGridSettleCount = undefined;
      window.__bbGridSettleSince = undefined;
    });
    await this.page.waitForFunction(
      () => {
        const now = Date.now();
        const count = document.querySelectorAll('[data-testid^="unassigned-username-link-"]').length;
        if (window.__bbGridSettleCount !== count) {
          window.__bbGridSettleCount = count;
          window.__bbGridSettleSince = now;
          return false;
        }
        const stableFor = now - window.__bbGridSettleSince;
        const elapsedTotal = now - window.__bbGridSettleStart;
        return stableFor > 500 && elapsedTotal > 1500;
      },
      null,
      { polling: 150, timeout: 10000 }
    );
  }

  /**
   * Clears the filter value on a column by selecting the "Clear" dropdown option.
   * Only the input text is emptied — Blazor-Bootstrap's Grid retains the selected
   * operator. With an empty input the filter has no effect, so the grid reverts
   * to showing all rows. Blocks until the grid has re-rendered.
   * @param {"name"|"email"} column
   * @returns {Promise<void>}
   */
  async clearUnassignedFilter(column) {
    await this.selectUnassignedFilterOperator(column, "clear");
    await this._waitForUnassignedFilterSettle();
  }

  /**
   * Returns the currently visible unassigned user names (post-filter).
   * @returns {Promise<string[]>}
   */
  async getVisibleUnassignedNames() {
    const links = this.page.locator('[data-testid^="unassigned-username-link-"]');
    return (await links.allTextContents()).map((t) => t.trim());
  }

  /**
   * Returns the currently visible unassigned user emails (post-filter).
   * @returns {Promise<string[]>}
   */
  async getVisibleUnassignedEmails() {
    const links = this.page.locator('[data-testid^="unassigned-email-link-"]');
    return (await links.allTextContents()).map((t) => t.trim());
  }

  /**
   * Navigates to the User Mapping tab on the Teams page.
   * This method is responsible only for tab navigation and state change.
   * Verification of User Mapping content is handled by the component.
   *
   * @author Sean McLemore
   */
  async openUserMappingTab() {
    try {
      console.log("Navigating to User Mapping tab");

      const userMappingTab = this.page.getByRole("tab", { name: "User Mapping" });
      await userMappingTab.waitFor({ state: "visible" });
      await userMappingTab.click();

      // Wait for a unique element inside the tab content to ensure it's active
      const firstColumnHeader = this.page.locator("span.me-2", { hasText: "User Name" });
      await firstColumnHeader.waitFor({ state: "visible" });

      console.log("User Mapping tab is active");
    } catch (error) {
      console.error("Failed to navigate to User Mapping tab:", error);
      throw error;
    }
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
