import { waitForLoader } from "../../utils/admin-center-helper";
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
    this.page = page;
    this.addteamBtn = page.getByText("Add Team");
    this.admincenterlink = page.getByText("Admin Center");
    this.enterteamname = page.locator('input[name="model.TeamName"]');
    this.updateBtn = page.getByText("Update");
    this.goBackBtn = page.getByText("Go Back");
    this.deleteBtn = page.getByText("Delete Team");
    this.confirmBtn = page.getByRole("button", { name: "Confirm" });
    this.renameBtn = page.getByText("Rename Team");
    this.addTeamMemberBtn = page.getByText("Add Team Member");
    this.memberSearch = page.locator(".form-control");
    this.addmemberSearch = page.getByRole("button", { name: "Add", exact: true });
    this.goToPage = page.getByRole("textbox").nth(1);
    this.itemsPerPage = page.getByRole("Textbox").nth(2);
    this.editIcon = page.locator(".fa-regular").first();
    this.roleComboBox = page.getByRole("combobox");
    this.roleUpdateBtn = page.getByRole("button", { name: "Update" });
    this.roleCellData = page.getByText("Admin", { exact: true });
    this.memberCheckBox1 = page.getByRole("checkbox").nth(1);
    this.memberCheckBox2 = page.getByRole("checkbox").nth(2);
    this.editSeletedBtn = page.getByRole("button", { name: "Edit Selected" });
    this.deleteIcon = page.locator("div.divTableRow i.fa-solid.icon-small").nth(1);
    this.deleteSeletedBtn = page.getByRole("button", { name: "Delete Selected" });
    this.okBtn = page.getByRole("button", { name: "Ok" });
    this.showOrHideBtn = page.locator('button:has-text("Show/Hide")');
    this.tokenRequestBtn = page.getByText("Request Tokens for Selected");
    this.tokenRequestIcon = page.locator(".fa-regular").first();
    this.requestBtn = page.getByRole("button", { name: "Request", exact: true });
    this.emailCheckboxLabel = page.getByRole("row", { name: "Email" }).locator("label");
    this.addCnxToAllBtn = page.locator('button:has-text("Add CNX to All")');
  }

  /*
   * This method is to add a new team passing teamname as a parameter
   * @author Lalitha
   */
  async addTeam(teamname) {
    console.log("entered add team method");
    await this.addteamBtn.waitFor({ state: "visible" });
    await this.addteamBtn.click();
    await this.enterteamname.waitFor({ state: "visible" });
    await this.enterteamname.click();
    await this.page.locator('input[name="model.TeamName"]').fill(teamname);
    await this.enterteamname.waitFor({ state: "visible" });
    await this.updateBtn.click();
  }

  /*
   * This method is to edit an existing team name
   * passing the existing "teamname" and "renameteam" to replace the existing teamname
   * @author Lalitha
   */
  async editTeam(teamName, renameTeam) {
    try {
      const isTeamPresent = await this.page.getByText(teamName, { exact: true }).isVisible();

      if (isTeamPresent) {
        console.log(`Team "${teamName}" found. Proceeding with rename.`);
        await this.page.getByText(teamName, { exact: true }).click();
        await this.renameBtn.waitFor({ state: "visible" });
        await this.renameBtn.click();
        await this.page.locator('input[name="model.TeamName"]').fill(renameTeam);
        await this.updateBtn.waitFor({ state: "visible" });
        await this.updateBtn.click();
        console.log(`Team renamed to "${renameTeam}" successfully.`);
      } else {
        console.log(`Team "${renameTeam}" not found. Cannot rename.`);
      }
    } catch (error) {
      console.error(`Error during team rename: ${error.message}`);
    }
    console.log("Rename team Test Completed");
  }

  /*
   * This method is to delete an existing team name
   * passing the existing "renameteam" as a parameter to check for existance and perform delete function
   * @author Lalitha
   */
  async deleteTeam(teamName) {
    try {
      const isTeamPresent = await this.page.getByText(teamName, { exact: true }).isVisible();

      if (isTeamPresent) {
        console.log(`"Team Name" element found. Proceeding with deletion.`);
        await this.page.getByText(teamName, { exact: true }).click();
        await this.deleteBtn.waitFor({ state: "visible" });
        await this.deleteBtn.click();
        await this.confirmBtn.waitFor({ state: "visible" });
        await this.confirmBtn.click();
        console.log(`Team "${teamName}" successfully deleted.`);
      } else {
        console.log(`Team "${teamName}" element not found. Cannot delete.`);
      }
    } catch (error) {
      console.error(`Error during team deletion: ${error.message}`);
    }
    console.log("Delete team Test Completed");
  }

  /*
   * This method clicks on goBack link to navigate to home screen    *
   * @author Lalitha
   */
  async goBack() {
    await this.goBackBtn.waitFor({ state: "visible" });
    await this.goBackBtn.click();
  }

  /*
   * This method is to add a team name
   * passing the existing "teamName" and "memberList" as a parameter and perform adding all team mebers to the team
   * @author Lalitha
   */
  async addTeamMember(teamName, memberList) {
    const actualMembers = [];
    const isTeamPresent = await this.page.getByText(teamName, { exact: true }).isVisible();
    console.log(memberList);
    if (isTeamPresent) {
      console.log(`Team "${teamName}" found.`);
      await this.page.getByText(teamName, { exact: true }).click();
      await this.addTeamMemberBtn.waitFor({ state: "visible" });
      await this.addTeamMemberBtn.click();
      await this.memberSearch.waitFor({ state: "visible" });
      await this.memberSearch.click();

      // for each loop to add more members to the team
      for (const member of memberList) {
        await this.memberSearch.fill(member);
        await this.page.getByRole("button", { name: member }).waitFor({ state: "visible" });
        const button = await this.page.getByRole("button", { name: member });
        await button.click();
      }
      await this.addmemberSearch.click();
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
      console.log(buttonToClick);
      await page.locator(".divTableBody").waitFor({ state: "visible" });
      const tableBody = await page.locator(".divTableBody");
      const rows = await tableBody.locator("div.divTableRow");
      const initialRowCount = await rows.count();
      console.log("Initial row count:", initialRowCount);

      // Pagination actions
      await this.itemsPerPage.waitFor({ state: "visible" });
      await this.itemsPerPage.click();
      await this.itemsPerPage.fill("2");
      await this.page.locator("i.fa-solid.fa-arrow-right").click();
      await this.paginationGoToPage();
      await buttonToClick.waitFor({ state: "visible" });
      await buttonToClick.click();
      const finalRowCount = await rows.count();
      console.log("Final row count:", finalRowCount);
      return { initialCount: initialRowCount, finalCount: finalRowCount };
    } catch (error) {
      console.error("Error occurred:", error);
      return { initialCount: -1, finalCount: -1 };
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

    this.goToPage.waitFor({ state: "visible" });
    this.goToPage.click;
    this.goToPage.fill("2");

    const page_2_Btn = await this.page.locator("#btnGoToPage_2");
    const isPage_2_BtnEnabled = await page_2_Btn.isEnabled();

    console.log(`Page_2_Button is ${isPage_2_BtnEnabled ? "enabled" : "disabled"}`); // Ternary for clarity
  }

  /*
   * This method is to edit an existing single team member
   * this covers changing the role from member to admin for a single team member
   * @author Lalitha
   */
  async editSingleTeamMember() {
    console.log("Entered editSingleTeamMember");
    this.editIcon.waitFor({ state: "visible" });
    this.editIcon.click();
    this.roleComboBox.waitFor({ state: "visible" });
    this.roleComboBox.click();
    const selectElement = this.page.locator("select.form-control");
    //Value 3 is "Admin"
    await selectElement.selectOption({ value: "3" });
    this.roleUpdateBtn.waitFor({ state: "visible" });
    await this.roleUpdateBtn.click();
  }

  /*
   * This method is to edit an existing multiple team member
   * covers changing the role from member to admin for multiple team member
   * @author Lalitha
   */
  async editMultipleTeamMember() {
    console.log("Entered editMultipleTeamMember");
    this.firstMemberChk = this.page.getByRole("checkbox").nth(1);
    this.secondMemberChk = this.page.getByRole("checkbox").nth(2);
    this.firstMemberChk.waitFor({ state: "visible" });
    await this.firstMemberChk.click();
    this.secondMemberChk.waitFor({ state: "visible" });
    await this.secondMemberChk.click();
    this.editSeletedBtn.waitFor({ state: "visible" });
    await this.editSeletedBtn.click();
    this.roleComboBox.waitFor({ state: "visible" });
    await this.roleComboBox.click();
    const selectElement = this.page.locator("select.form-control");
    await selectElement.selectOption({ value: "3" });
    this.roleUpdateBtn.waitFor({ state: "visible" });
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
    const memberStatusText = await memberStatusCell.textContent();
    return memberStatusText;
  }

  /*
   * This method is to delete an existing team member
   * delete first row team member
   * @author Lalitha
   */
  async deleteSingleTeamMember() {
    console.log("Entered editSingleTeamMember");
    const tableBody = this.page.locator(".divTableBody");
    //this.memberCheckBox = this.page.getByRole("checkbox").nth(1);
    await this.memberCheckBox1.waitFor({ state: "visible" });
    await this.memberCheckBox1.click();
    await tableBody.locator("div.divTableRow").first().waitFor({ state: "visible" });
    const firstRow = await tableBody.locator("div.divTableRow").first();
    const memberStatusCell = await firstRow.locator(".divTableCell").nth(1);
    const deletedMember = await memberStatusCell.textContent();
    console.log(deletedMember);
    await firstRow.locator(".fa-trash").click();
    await this.confirmBtn.waitFor({ state: "visible" });
    await this.confirmBtn.click();
  }

  /*
   * This method is to delete multiple team member
   * delete selected row team member
   * @author Lalitha
   */
  async deleteMultipleTeamMember() {
    console.log("Entered deleteMultipleTeamMember");
    this.firstMemberChk = this.page.getByRole("checkbox").nth(1);
    this.secondMemberChk = this.page.getByRole("checkbox").nth(2);
    this.firstMemberChk.waitFor({ state: "visible" });
    await this.firstMemberChk.click();
    this.secondMemberChk.waitFor({ state: "visible" });
    await this.secondMemberChk.click();

    this.deleteSeletedBtn.waitFor({ state: "visible" });
    await this.deleteSeletedBtn.click();
    this.confirmBtn.waitFor({ state: "visible" });
    await this.confirmBtn.click();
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
    await this.showOrHideBtn.waitFor({ state: "visible" });
    await this.showOrHideBtn.click();

    for (const columnName of columnNames) {
      this.columnCheckbox = this.page.locator(`input[type="checkbox"][id*="${columnName}"]`);
      await this.columnCheckbox.waitFor({ state: "visible" });
      await this.columnCheckbox.setChecked(checkStatus);
    }
    await this.okBtn.waitFor({ state: "visible" });
    await this.okBtn.click();
  }

  /*
   * This method is to return the column header locator to perform verification steps n the team member and team assistant table
   * @param {string} showStatus - checks for both "Hide" and "Show" locators in the same method
   * @param {string} columnNames - passing column names one by one and perform validation.
   * @author Lalitha
   */
  async getColumnHeaderLocator(showStatus, columnName) {
    if (showStatus === "Hide") {
      return this.page.getByRole("button", { name: columnName });
    } else if (showStatus === "Show") {
      return this.page.locator(`button.header-link:has-text("${columnName}")`);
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
    await this.memberCheckBox2.check();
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
}
