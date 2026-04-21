import { waitForSuccessToastAndClose } from "../../utils/e-alerts-helper";

export class TeamMembersPage {
  constructor(page) {
    this.page = page;
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;

    /* Search inputbox in the members page*/
    this.searchInput = page.getByTestId("search-input-team-member-search");
    this.searchBtn = page.getByTestId("search-button-team-member-search");

    /* Members table */
    this.memberRows = page.locator(".divTableBody > .divTableRow");

    this.memberRowByName = (name) =>
      this.page
        .locator(".divTableRow", {
          has: this.page.locator(".divTableCell", { hasText: name }),
        })
        .first();

    // Bulk Upload Members button — visible on the Teams page after a team is
    // selected (IXHS-2367). Rendered from Index.razor at line 290 with
    // data-testid="bulk-upload-members-button".
    this.bulkUploadMembersBtn = page.getByTestId("bulk-upload-members-button");
  }

  /**
   * Searches for a team member
   * @param {string} searchText
   */
  /**
   * Searches for a team member and verifies if it exists in results
   *
   * @param {string} searchText
   * @returns {Promise<boolean>} true if member found, false otherwise
   */
  /**
   * Searches for a team member and verifies if it exists
   * @returns {Promise<boolean>}
   */
  async searchTeamMember(searchText) {
    console.log("searchTeamMember(): Searching for member:", searchText);

    //const searchBtn = this.page.getByTestId("search-button-team-member-search");
    const rows = this.page.locator(".divTableRow");

    // Capture current state
    const initialRowCount = await rows.count();

    // Fill input
    await this.searchInput.waitFor({ state: "visible" });
    await this.searchInput.fill(searchText);

    // Trigger search
    await this.searchBtn.waitFor({ state: "visible" });
    await this.searchBtn.click();

    // Wait for table to refresh (count OR text change)
    await this.page
      .waitForFunction(
        ({ selector, count }) => {
          const rows = document.querySelectorAll(selector);
          return rows.length !== count;
        },
        { selector: ".divTableRow", count: initialRowCount },
        { timeout: 8000 }
      )
      .catch(() => {});
    const firstRow = this.memberRowByName(searchText);

    console.log("found the first row");
    const text = await firstRow.textContent();
    console.log("text context:", text);
    if (text && text.includes(searchText)) {
      console.log(`✅ Member "${searchText}" found`);
      return true;
    }

    console.log(`❌ Member "${searchText}" not found`);
    return false;
  }

  /**
   * Searches for a team member and clicks Delete
   * @param {string} memberName
   */
  async deleteMember(memberName) {
    console.log(`🧹 Cleanup: attempting to delete member "${memberName}"`);

    const exists = await this.searchTeamMember(memberName);
    if (!exists) {
      console.log(`deleteMember(): Cleanup skipped: member "${memberName}" does not exist`);
      return;
    }
    // Locate the row that contains the member name
    const firstRow = this.memberRowByName(memberName);
    await firstRow.waitFor({ state: "visible", timeout: 5000 });
    await firstRow.hover();
    const deleteButton = firstRow.locator('[data-testid^="delete-team-member-button"]');
    const deleteButtonCount = await deleteButton.count();
    console.log(`deleteMember(): delete button count in row: ${deleteButtonCount}`);
    await deleteButton.waitFor({ state: "visible", timeout: 5000 });
    console.log("deleteMember(): clicking delete button...");
    await deleteButton.click({ force: true });
    console.log("deleteMember(): delete button clicked, waiting for confirmation modal...");
    const deleteConfirmBtn = this.page.locator('[data-test-id="modal-confirmation-confirm-button"]');
    await deleteConfirmBtn.waitFor({ state: "visible", timeout: 10000 });
    await deleteConfirmBtn.click();
    await waitForSuccessToastAndClose(this.page, "deleted.");
    console.log(`✅ Cleanup complete: member "${memberName}" deleted`);
  }

  async openAddTeamMember() {
    console.log("Opening Add Team Member popup...");
    const addButton = this.page.getByTestId("add-team-member-button");
    await addButton.waitFor({ state: "visible" });
    await addButton.click();
    console.log("✅ Clicked on add team member btn");
  }

  /**
   * Gets the first member's name and role from the table
   */
  async getFirstMemberNameAndRole() {
    console.log("getFirstMemberNameAndRole(): getting information from the first row..");
    const firstRow = this.memberRows.first();
    await firstRow.waitFor({ state: "visible" });

    const cells = firstRow.locator(".divTableCell");
    // const name = (await cells.nth(1).textContent()).trim();
    // console.log("name:", name);
    const email = (await cells.nth(2).textContent()).trim();
    console.log("email", email);
    const role = (await cells.nth(3).textContent()).trim();
    console.log("role", role);

    return { email, role, row: firstRow };
  }

  /**
   * Edits a member by name and changes their role
   */
  async editMemberRoleByEmail(memberEmail, newRole) {
    console.log("editMemberRoleByName(): editing member:", memberEmail);
    const row = this.memberRowByName(memberEmail);
    await row.waitFor({ state: "visible", timeout: 5000 });

    const editButton = row.locator('[data-testid^="edit-team-member-button"]');
    await editButton.click();

    const roleDropdown = this.page.getByTestId("role-selection-dropdown");
    await roleDropdown.waitFor({ state: "visible", timeout: 5000 });

    const roleValueMap = {
      Member: "4",
      Admin: "3",
      Owner: "2",
    };
    await roleDropdown.selectOption(roleValueMap[newRole]);

    const updateBtn = this.page.getByTestId("modal-update-button");
    await updateBtn.click();

    // Wait until role is updated in the row
    const roleCell = row.locator(".divTableCell").nth(3);
    await roleCell.waitFor({ state: "visible", timeout: 5000 });
    const updatedRoleText = (await roleCell.textContent()).trim();

    console.log(`✅ Member "${memberEmail}" role updated from "${updatedRoleText}"to "${newRole}"`);
    await waitForSuccessToastAndClose(this.page, "Updated");
  }

  async openChatReviewByEmail(memberEmail) {
    console.log("openChatReviewByEmail(): opening chat review for:", memberEmail);

    const row = this.memberRowByName(memberEmail);
    await row.waitFor({ state: "visible" });

    const chatReviewButton = row.locator('[data-testid^="team-member-chat-review-button"]');

    await chatReviewButton.waitFor({ state: "visible" });
    await chatReviewButton.click();
    await this.page.waitForFunction(
      ({ selector, email }) => {
        const el = document.querySelector(selector);
        return el && el.textContent.includes(email);
      },
      { selector: ".pageTitle", email: memberEmail },
      { timeout: 10000 }
    );
    console.log("Navigated to chat review page");

    const pageTitle = this.page.locator(".pageTitle");
    await pageTitle.waitFor({ state: "visible" });
    return pageTitle;
  }
}
