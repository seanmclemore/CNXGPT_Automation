import { waitForLoader } from "../../utils/admin-center-helper";
import { AdminCenterValidateToastAlertMessage, validateToastAlertMessage } from "../../utils/e-alerts-helper";
/**
 * This component contains all elements of add, rename and delete Teams under Teams menu
 * Provides methods to interact with elements within the teams page.
 * Validate add, rename and delete Teams
 * In this class there is a constructor for the TeamAssistant class
 * Takes a Playwright page object as input
 * Define element locators for various UI elements in the TeamAssistants left menu in the admin center UI
 * @author Lalitha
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
    this.goToPage = page.getByRole("textbox").nth(1);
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
    this.tokenRequestBtn = page.getByText("Request Tokens for Selected");
    this.tokenRequestIcon = page.locator(".fa-regular").first();
    this.requestBtn = page.getByRole("button", { name: "Request", exact: true });
    this.updateBtn = page.getByText("Update");
    this.searchIcon = page.locator(".fa-solid.fa-magnifying-glass");
    this.cancelBtn = page.getByRole("button", { name: "Cancel" });
    this.selectBtn = page.getByText("Select All", { exact: true });
    this.clearAllBtn = page.getByText("Clear All", { exact: true });
  }

  // In your Page Object
  async isRequestMoreTokensAvailable() {
    try {
      await this.page.locator('span[aria-label="Request more tokens"]').first().waitFor({
        state: "visible",
        timeout: 10000,
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Requests more tokens for the first user found in the table
   * who has the "Request more tokens" icon visible.
   *
   * This method:
   *  - Waits for the token request table and icon to become visible
   *  - Locates the first user row with the "Request more tokens" icon
   *  - Extracts the user's name from the second table cell
   *  - Clicks the token request icon and confirms the request
   *  - Waits for the success toast to validate the action
   *
   * @async
   * @function
   * @returns {Promise<string>} The name of the user for whom the token request was made.
   * @throws {Error} If no user with the "Request more tokens" icon is found or the request process fails.
   * @author Sean McLemore
   */
  async requestMoreTokens() {
    try {
      await this.page.locator("div.divTableBody").waitFor({ state: "visible" });
      await this.page.locator('span[aria-label="Request more tokens"]').first().waitFor({ state: "visible" });
      // Find all rows that have the 'Request more tokens' icon
      const rows = this.page.locator('div.divTableRow:has(span[aria-label="Request more tokens"])');
      const rowCount = await rows.count();

      console.log("Found rows with request icon:", rowCount);

      if (rowCount === 0) {
        throw new Error("No user with 'Request more tokens' icon found.");
      }

      // Get the first row with the icon
      const firstRow = rows.first();

      // Get the user name from the second cell in that row
      const userName = await firstRow.locator("div.divTableCell").nth(1).innerText();
      console.log("Requesting token for user:", userName);

      // Click the request icon in the same row
      const requestIcon = firstRow.locator('span[aria-label="Request more tokens"]');
      await requestIcon.waitFor({ state: "visible" });
      await requestIcon.click();

      // Click the 'Request' button in the dialog
      const requestButton = this.page.locator("button.btn.btn-danger", { hasText: "Request" });
      await requestButton.waitFor({ state: "visible" });
      await requestButton.click();

      // Wait for the confirmation toast
      await validateToastAlertMessage(this.page, `Token Requested for ${userName}`);
      console.log("Token request confirmed for:", userName);

      return userName;
    } catch (error) {
      console.error("Failed to request more tokens:", error);
      throw error;
    }
  }

  /*
   * This method is to add a new team
   * @param {String} teamName - passing teamname as a parameter
   * @author Lalitha
   */
  async addTeam(teamName) {
    console.log("entered add team method");
    await this.addteamBtn.click();
    await this.enterteamname.click();
    await this.page.locator('input[name="model.TeamName"]').fill(teamName);
    await this.createTeamBtn.click();
  }

  /*
   * This method is to select a new team added
   * @param {String} teamName - passing teamname as a parameter
   * @author Lalitha
   */
  async selectNewTeamName(teamName) {
    try {
      const isTeamPresent = await this.page.getByText(teamName, { exact: true }).isVisible();

      if (isTeamPresent) {
        console.log(`Team "${teamName}" found. Proceeding with selecting team.`);
        await this.page.getByText(teamName, { exact: true }).click();
      } else {
        console.log(`Team "${teamName}" not found. Cannot select.`);
      }
    } catch (error) {
      console.error("Error finding or clicking team name:", error);
    }
  }

  /*
   * This method is to edit an existing team name
   * @param {String} renameTeam - passing teamname as a parameter
   * @author Lalitha
   */
  async editTeam(renameTeam) {
    try {
      await this.renameBtn.click();
      await this.page.locator('input[name="model.TeamName"]').fill(renameTeam);
      await this.updateBtn.click();
    } catch (error) {
      console.error(`Error during team rename: ${error.message}`);
    }
    console.log(`Team renamed to "${renameTeam}" successfully.`);
  }

  /*
   * This method is to delete an existing team name
   * @param {String} renameTeam - passing teamname as a parameter
   * @author Lalitha
   */
  async deleteTeam(teamName) {
    try {
      await this.deleteBtn.click();
      await this.confirmBtn.click();
    } catch (error) {
      console.error(`Error during team deletion: ${error.message}`);
    }
    console.log(`Team "${teamName}" successfully deleted.`);
  }

  /*
   * This method clicks on goBack link to navigate to home screen    *
   * @author Lalitha
   */
  async goBack() {
    await this.goBackBtn.click();
  }

  /*
   * This method clicks on add team member button to open add team member window
   * @author Lalitha
   */
  async addTeamMemberButton() {
    await this.addTeamMemberBtn.click();
    console.log("Clicked on add team member button");
  }

  /*
   * This method to search and add new team members
   * @param {List} memberList - passing list of team members string as a parameter
   * @author Lalitha
   */
  async addTeamMember(memberList) {
    console.log("Adding team members:", memberList);
    await this.memberSearch.click();
    console.log("test1 --", memberList);
    // for each loop to add more members to the team
    for (const member of memberList) {
      console.log("test2 --", member);
      await this.memberSearch.fill(member);
      await this.searchIcon.click();
      await this.page.waitForTimeout(2000);
      await this.page.getByRole("button", { name: member }).waitFor({ state: "visible" });
      const button = await this.page.getByRole("button", { name: member });
      await button.click();
    }
    await this.addmemberSearch.click();
    await AdminCenterValidateToastAlertMessage(this.page, +"Members");
    console.log("Added all members", memberList);
  }

  /*
   * This method clicks on cancel button in the add team member window
   * @author Lalitha
   */
  async cancelButton() {
    await this.cancelBtn.click();
  }

  /*
   * This method is to capture the team name from the table and
   * return {list} - return the list of team names for validation
   * @author Lalitha
   */
  async captureTeamNameFromTable() {
    const actualMembers = [];
    await this.page.locator("div.divTableBody").waitFor({ state: "visible" });
    const tableBody = await this.page.locator("div.divTableBody");
    const tableRows = await tableBody.locator("div.divTableRow").elementHandles();

    // Validate each row against expected members
    for (const row of tableRows) {
      const cells = await row.$$("div.divTableCell");
      const firstCellValue = await cells[1].textContent();
      console.log(firstCellValue);
      const actualMember = firstCellValue.trim();
      actualMembers.push(actualMember);
    }
    console.log("Extracted members:", actualMembers);
    return actualMembers;
  }

  /*
   * This method is to capture team member count from the add team member window
   * @author Lalitha
   */
  async captureTeamMemberCount() {
    await this.page.getByText("users available").waitFor({ state: "visible" });
    const memberCountItem = await this.page.getByText("users available");
    const countText = await memberCountItem.textContent();
    const count = countText.match(/\d+/)[0];
    console.log("Total members Count :" + count);
    return count;
  }

  /*
   * This method is to check the pagination functionality
   * covered next button, previous button,go to text field , items per page text field and capturing the total items in the table
   * passing the "page" and (next and previous xpath's) "buttonSelector" as a parameter
   * @author Lalitha
   */
  async checkPaginationAndGetRowCount(page, buttonSelector) {
    console.log("pagination method");
    try {
      const buttonToClick = page.locator(buttonSelector);
      console.log("Select Button :", buttonToClick);
      await page.locator(".divTableBody").waitFor({ state: "visible" });
      const tableBody = await page.locator(".divTableBody");
      const rows = await tableBody.locator("div.divTableRow");

      // Pagination actions
      await this.itemsPerPage.click();
      await this.itemsPerPage.fill("2");
      await this.page.locator("i.fa-solid.fa-arrow-right").click();
      await buttonToClick.click();
      const finalRowCount = await rows.count();
      console.log("Final row count:", finalRowCount);
      return { finalCount: finalRowCount };
    } catch (error) {
      console.error("Error occurred:", error);
      return { finalCount: 0 }; // Default return to prevent undefined
    }
  }

  /*
   * This method is to check the gotopage functionality
   * To verify the specified page is enabled by providing inputs in gotopage text field
   * @author Lalitha
   */
  async paginationGoToPage() {
    console.log("Starting goToPage");

    try {
      await this.goToPage.waitFor({ state: "visible" });
    } catch (error) {
      console.error("Failed to wait for locator visibility:", error);
      return;
    }

    const page_1_Btn = await this.page.locator("#btnGoToPage_1");
    const isPage_1_BtnEnabled = await page_1_Btn.isEnabled();

    console.log(`Page_1_Button is ${isPage_1_BtnEnabled ? "enabled" : "disabled"}`); // Ternary for clarity
  }

  /*
   * This method is to edit an existing single team member
   * this covers changing the role from member to admin for a single team member
   * @author Lalitha
   */
  async editSingleTeamMember() {
    console.log("Entered editSingleTeamMember");

    // Click on the edit icon, assuming it's properly defined
    await this.editIcon.click();

    // Wait for the role combo box to be visible and clickable
    await this.roleComboBox.waitFor({ state: "visible" });
    await this.roleComboBox.click();

    const selectElement = this.page.locator("select.form-control");

    // Wait for the select element to be ready for interaction
    await selectElement.waitFor({ state: "attached" });
    // Select the option with value "3" (Admin)
    await selectElement.selectOption({ value: "3" });
    await this.roleUpdateBtn.waitFor({ state: "visible" });
    await this.roleUpdateBtn.click();
    console.log("updated member");
  }

  /*
   * This method is to edit an existing multiple team member
   * covers changing the role from member to admin for multiple team member
   * @author Lalitha
   */
  async editMultipleTeamMember() {
    console.log("Entered editMultipleTeamMember");
    await this.selectBtn.waitFor({ state: "visible" });
    await this.selectBtn.click();
    await this.page.waitForTimeout(2000);
    await this.editSeletedBtn.click();
    await this.roleComboBox.click();
    const selectElement = this.page.locator("select.form-control");
    await selectElement.selectOption({ value: "3" });
    await this.roleUpdateBtn.click();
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

  async searchSingleTeamMember(memberName) {
    const searchBox = this.page
      .getByRole("article")
      .locator("div", { hasText: "Select All | Clear All (Current page) Show/Hide" })
      .getByRole("textbox");
    await searchBox.fill(memberName);
    const buttonLocator = this.page.getByRole("button", { name: "" });
    await buttonLocator.click();
    await this.page.waitForTimeout(3000);
    const cell = this.page.getByText(memberName, { exact: true }).first();
    await cell.waitFor({ state: "visible", timeout: 3000 });
  }

  async searchAndDeleteSingleTeamMember(memberName) {
    const searchBox = this.page
      .getByRole("article")
      .locator("div", { hasText: "Select All | Clear All (Current page) Show/Hide" })
      .getByRole("textbox");
    console.log("Show member :", memberName);
    await searchBox.fill(memberName);
    const buttonLocator = this.page.getByRole("button", { name: "" });
    await buttonLocator.click();
    const cell = this.page.getByText(memberName, { exact: true });
    try {
      await cell.waitFor({ state: "visible", timeout: 5000 });
      const row = cell.locator("..");
      const trashIcon = row.locator("i.fa-solid.fa-trash");
      await trashIcon.click();
      await this.confirmBtn.click();
      console.log(`Deleted: ${memberName}`);
    } catch {
      console.log(`Not found or not visible: ${memberName}`);
    }
  }

  /*
   * This method is to delete an existing team member
   * delete first row team member
   * @author Lalitha
   */

  async deleteSingleTeamMember() {
    console.log("Entered deletedSingleTeamMember");
    const tableBody = this.page.locator(".divTableBody");
    await this.firstMemberChk.check();
    await tableBody.locator("div.divTableRow").first().waitFor({ state: "visible" });
    const firstRow = await tableBody.locator("div.divTableRow").first();
    const memberStatusCell = await firstRow.locator(".divTableCell").nth(1);
    const deletedMember = await memberStatusCell.textContent();
    console.log(deletedMember);
    await firstRow.locator(".fa-trash").click();
    await this.confirmBtn.click();
    return deletedMember;
  }

  /*
   * This method is to delete multiple team member
   * delete selected row team member
   * @author Lalitha
   */
  async deleteMultipleTeamMember() {
    console.log("Entered deleteMultipleTeamMember");
    await this.firstMemberChk.check();
    await this.secondMemberChk.check();
    await this.deleteSeletedBtn.click();
    await this.confirmBtn.click();
  }

  /*
   * This method is to select and clear checkbox for the elements in table to appear
   * @author Lalitha
   */
  async selectClearCheck() {
    await this.selectBtn.waitFor({ state: "visible" });
    await this.selectBtn.click();
    await this.page.waitForTimeout(2000);
    await this.clearAllBtn.waitFor({ state: "visible" });
    await this.clearAllBtn.click();
    await this.page.waitForTimeout(2000);
    console.log("selected clear check");
  }

  /*
   * This method is to validate check boxes in show/hide
   * @author Lalitha
   */
  async validateCheckboxes(columnName) {
    await this.showOrHideBtn.click();
    // Locate checkboxes using the provided locator
    const checkboxes = this.page.locator(`input[type="checkbox"][id*="${columnName}"]`);

    // Get the count of checkboxes
    const count = await checkboxes.count();

    // Loop through each checkbox
    for (let i = 0; i < count; i++) {
      const checkbox = checkboxes.nth(i);

      // Check if the checkbox is checked
      const isChecked = await checkbox.isChecked();

      if (!isChecked) {
        // If unchecked, check it
        await checkbox.check();
        console.log(`Checkbox ${i + 1} (columnName: ${columnName}) was unchecked and is now checked.`);
      } else {
        // Skip if already checked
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
    await this.showOrHideBtn.click();
    await this.page.locator("button.btn-link >> i.fa-circle-xmark").waitFor({ state: "visible" });
    for (const columnName of columnNames) {
      // Wait for the checkbox to become visible
      await this.page.waitForSelector(`input[type="checkbox"][id*="${columnName}"]`, { state: "visible" });

      // Locate and set the checkbox state
      this.columnCheckbox = this.page.locator(`input[type="checkbox"][id*="${columnName}"]`);
      await this.columnCheckbox.setChecked(checkStatus);

      // Verify if the checkbox is in the expected state
      const isChecked = await this.columnCheckbox.isChecked();
      if (isChecked !== checkStatus) {
        throw new Error(`Checkbox for ${columnName} was not set to the expected state.`);
      }
    }
    await this.okBtn.click();
  }

  /*
   * This method is to return the column header locator to perform verification steps n the team member and team assistant table
   * @param {string} showStatus - checks for both "Hide" and "Show" locators in the same method
   * @param {string} columnNames - passing column names one by one and perform validation.
   * @author Lalitha
   */
  async getColumnHeaderLocator(showStatus, columnName) {
    const columnLocator = this.page.locator(`.divTableHead`, {
      hasText: columnName,
    });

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

  /*
   * This method is to return the validation message after selecting the row to raise token request using "Requested Tokens for selected"
   * Handles any number of rows for token request
   * @param {string} numRows - passing integer as a parameter
   * @author Lalitha
   */
  async tokenRequestBtnMember(numRows) {
    await waitForLoader(this.page);
    for (let i = 1; i <= numRows; i++) {
      await this.page.getByRole("checkbox").nth(i).check();
    }
    await this.tokenRequestBtn.click();
    await this.confirmBtn.click();
    await this.page.waitForSelector(".toast-body");
    const toastBodyText = await this.page.locator(".toast-body").textContent();
    console.log("Request Message..." + toastBodyText);
    return toastBodyText;
  }

  /*
   * This method is to return the validation message after selecting a row to
   * raise token request using "Request Token Icon"
   * @author Lalitha
   */
  async tokenRequestIconSingleMember() {
    await waitForLoader(this.page);
    await this.tokenRequestIcon.click();
    await this.page.waitForSelector('button:has-text("Request")');
    await this.requestBtn.click();
    await this.page.waitForSelector(".toast-body");
    const toastBodyText = await this.page.locator(".toast-body").textContent();
    console.log("Request Message..." + toastBodyText);
    return toastBodyText;
  }

  /*
   * This method is to called in tokenRequestBtnMember(numRows) to add
   * more rows to raise token request using "Requested Tokens for selected"
   * @author Lalitha
   */
  async tokenRequestBtnMultipleMember() {
    await waitForLoader(this.page);
    await this.secondMemberChk.check();
    await this.tokenRequestBtnSingleMember();
  }

  /*
   * This method is to return the token pending status either "True" or "False"
   * Captures any number of rows for token pending status
   * @param {string} numRows - passing integer as a parameter
   * @author Lalitha
   */
  async tokenPendingStatus(numRows) {
    await waitForLoader(this.page);
    const cellStatuses = [];
    for (let i = 1; i <= numRows; i++) {
      await this.page.waitForSelector(`div.divTableRow:nth-child(${i}) div.divTableCell:nth-child(6)`);
      const rowSelector = `div.divTableRow:nth-child(${i}) div.divTableCell:nth-child(6)`;
      const fetchCellData = await this.page.locator(rowSelector);
      const cellText = await fetchCellData.textContent();
      cellStatuses.push(cellText);
      console.log(`TokenPendingStatus for row ${i}: ${cellText}`);
    }
    return cellStatuses;
  }

  /*
   * Precondition Steps - This method is to return the token pending status either "True" or "False"
   * Captures any number of rows for token pending status
   * @param {string} numRow - passing integer as a parameter
   * @author Lalitha
   */
  async setUserTokenPendingStatus(numRow) {
    let cellStatuses = await this.tokenPendingStatus(numRow);
    console.log(cellStatuses);
    const cellStatus = [];
    const status = "True";
    // const userName = 'QAtestuser_TokenRequest';

    // Check if the user name is present and the status is true
    //const isUserPresent = await this.page.getByText(userName, { exact: true });
    const isStatusTrue = cellStatuses.includes(status);

    if (isStatusTrue) {
      cellStatus.push(cellStatuses);
      console.log("TokenPendingStatus for single row is True");
    } else {
      // Change the status if the initial conditions aren't met
      await this.tokenRequestIconSingleMember();
      cellStatuses = await this.tokenPendingStatus(numRow); // Re-fetch the updated status
      cellStatus.push(cellStatuses);
      console.log("TokenPendingStatus for single row is changed to True");
    }
    return cellStatus;
  }

  /**
   * Finds a button containing the specified user's name and an email address,
   * and checks if it is visible on the page.
   *
   * @async
   * @param {string} userName - The name of the user to search for.
   * @returns {Promise<boolean>} - A promise that resolves to `true` if the button is visible, otherwise `false`.
   * @author Sean Mclemore
   */
  async findUserEmail(userName) {
    //const button = this.page.locator("button:has(span)", {
    //  hasText: new RegExp(`${userName}.*@`),
    // });
    const button = this.page.locator("button.btn.user-select:has(span)").filter({
      hasText: new RegExp(`${userName}.*@`),
    });
    return await button.isVisible();
  }
}
