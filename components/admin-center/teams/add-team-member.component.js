import { expect } from "@playwright/test";
import { waitForSuccessToastAndClose } from "../../../utils/e-alerts-helper";

/**
 * Represents the Add Team Member popup component.
 * Handles role selection, member search, and member selection.
 */
export class AddTeamMemberComponent {
  constructor(page) {
    this.page = page;
    this.setPage(page);
  }

  /**
   * Bind locators for the Add Team Member popup
   * @param {import('@playwright/test').Page} page
   */
  setPage(page) {
    this.page = page;

    /* Modal container */
    this.modal = page.locator('[role="dialog"]');

    /* Role radio buttons */
    this.ownerRoleRadio = page.getByTestId("owner-role-radio-button");
    this.adminRoleRadio = page.getByTestId("admin-role-radio-button");
    this.memberRoleRadio = page.getByTestId("member-role-radio-button");

    // Add button
    this.addButton = page.getByTestId("modal-add-button");

    /* Member search */
    this.searchInput = page.getByTestId("member-search-textbox");
    this.searchButton = page.getByTestId("member-search-button");

    /* Member list buttons (dynamic by index) */
    this.memberButtonByIndex = (index) => page.getByTestId(`assign-user-${index}-selector-button`);
  }

  /**
   * Selects a role for the new team member
   *
   * @param {"Owner" | "Admin" | "Member"} role
   */
  async _selectRole(role) {
    console.log(`_selectRole(): Selecting role: ${role}`);
    let roleRadio;

    switch (role) {
      case "Owner":
        roleRadio = this.ownerRoleRadio;
        break;
      case "Admin":
        roleRadio = this.adminRoleRadio;
        break;
      case "Member":
        roleRadio = this.memberRoleRadio;
        break;
      default:
        throw new Error(`Invalid role provided: ${role}`);
    }

    await roleRadio.waitFor({ state: "visible" });
    await roleRadio.check();
    await roleRadio.waitFor({ state: "attached" });
    console.log("_selectRole(): ✅ selected role: " + role);
  }

  /**
   * Searches for a member by name or email
   * @param {string} searchText
   */
  async _searchMember(searchText) {
    console.log("_searchMember(): Search member to be added to the team", searchText);
    await this.searchInput.waitFor({ state: "visible" });
    await this.searchInput.fill(searchText);
    await this.searchButton.click();
    const memberButton = this.page.getByTestId("assign-user-0-selector-button").filter({ hasText: searchText });
    await memberButton.waitFor({ state: "visible", timeout: 8000 });
    await expect(memberButton).toContainText(searchText, { timeout: 8000 });
    console.log(`_searchMember(): ✅ Search result rendered for "${searchText}"`);
  }

  /**
   * Returns the name of the first member in the search result list
   * @returns {Promise<string>} Name of the first member
   */
  async _getFirstMemberName() {
    console.log("Getting the first member name");
    const firstButton = this.memberButtonByIndex(0);
    await firstButton.waitFor({ state: "visible" });
    const fullText = await firstButton.textContent();
    const firstName = fullText.split("(")[0].trim();
    console.log("_getFirstMemberName(): ✅ firstName", firstName);
    return firstName;
  }

  /**
   * Clicks the Add button in the modal
   */
  async _clickAddButton() {
    console.log("clickAddButton(): clicking on Add member button");
    await this.addButton.waitFor({ state: "visible" });
    await this.addButton.waitFor({ state: "attached" });
    await this.addButton.click();
    await this.addButton.waitFor({ state: "hidden" });
    console.log("clickAddButton(): ✅ clicked on Add member button");
  }

  /**
   * Adds a new member to the team:
   * - Selects role
   * - Gets first member from list
   * - Clicks Add button
   * Returns the name of the added member
   */
  async addNewMemberToTeam(role) {
    console.log("addNewMemberToTeam(): Adding member to the team", role);
    await this._selectRole(role);

    console.log("➡ Getting first member from list...");
    const firstMember = await this._getFirstMemberName();
    console.log("first member:", firstMember);

    await this._searchMember(firstMember);

    console.log(`➡ Selecting member: ${firstMember}`);
    await this._selectMemberByName(firstMember);

    console.log(`➡ Clicking Add button for member: ${firstMember}`);
    await this._clickAddButton();
    await waitForSuccessToastAndClose(this.page);
    console.log("addNewMemberToTeam(): ✅ Added member to the team", role);
    return firstMember;
  }
  async _selectMemberByName(memberName, maxRetries = 5) {
    console.log("_selectMemberByName(): Selecting members from the list", memberName);
    const expectedBgColor = "rgb(48, 98, 185)";
    const expectedTextColor = "rgb(255, 255, 255)";

    const memberButton = this.page.getByTestId("assign-user-0-selector-button").filter({ hasText: memberName });
    await memberButton.waitFor({ state: "visible", timeout: 5000 });

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      console.log(`➡ Selecting "${memberName}" (attempt ${attempt})`);
      await this.page.waitForTimeout(1000);
      await memberButton.click();

      try {
        await expect(memberButton).toHaveCSS("background-color", expectedBgColor, {
          timeout: 1500,
        });
        await expect(memberButton).toHaveCSS("color", expectedTextColor, {
          timeout: 1500,
        });

        console.log("✅ Member selection confirmed");
        return;
      } catch {
        console.log("⚠ Selection not stable yet, retrying...");
      }
    }

    throw new Error(`❌ Failed to select member "${memberName}" after ${maxRetries} attempts`);
  }
}
