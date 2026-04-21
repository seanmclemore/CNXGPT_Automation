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

    /* Duplicate validation */
    this.noUsersAvailableText = page.getByText("(No users available)");
    this.closeButton = page.getByTestId("modal-close-x-button");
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
   * Returns the email address of the first member in the search result list.
   * The AddTeamMember modal renders each member button as
   * "Display Name (email@example.com)", so we extract the substring between
   * the first "(" and the last ")".
   *
   * @returns {Promise<string>} Email of the first member, or "" if not parseable.
   */
  async _getFirstMemberEmail() {
    const firstButton = this.memberButtonByIndex(0);
    await firstButton.waitFor({ state: "visible" });
    const fullText = (await firstButton.textContent()) ?? "";
    const open = fullText.indexOf("(");
    const close = fullText.lastIndexOf(")");
    if (open < 0 || close <= open) {
      return "";
    }
    return fullText.slice(open + 1, close).trim();
  }

  /**
   * Returns the raw text of the first member button, useful when the caller
   * wants both name + email as rendered (e.g. to search by full-name-with-email
   * or to probe the display format).
   *
   * @returns {Promise<string>}
   */
  async _getFirstMemberRawText() {
    const firstButton = this.memberButtonByIndex(0);
    await firstButton.waitFor({ state: "visible" });
    return ((await firstButton.textContent()) ?? "").trim();
  }

  /**
   * Fast check for whether the currently-rendered role tab has at least one
   * member available to add. Use this to short-circuit tests (with test.skip)
   * on environments where every org user is already on the team — in that
   * case the member list is empty and _getFirstMemberName would otherwise
   * wait out the full test timeout before failing.
   *
   * Only a TimeoutError is treated as "no members" — any other error is
   * rethrown so genuine infrastructure failures (network, auth expiry,
   * selector regressions) surface instead of being silently skipped.
   *
   * @param {number} timeoutMs - Max wait for the first member button (default 5s)
   * @returns {Promise<boolean>}
   */
  async hasAvailableMembers(timeoutMs = 5000) {
    try {
      await this.memberButtonByIndex(0).waitFor({ state: "visible", timeout: timeoutMs });
      return true;
    } catch (err) {
      // Playwright's TimeoutError has .name === "TimeoutError" — treat as "no data".
      // Any other error (e.g. frame detached, network failure) is a real problem.
      if (err && err.name === "TimeoutError") {
        return false;
      }
      throw err;
    }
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
    const firstButton = this.memberButtonByIndex(0);
    await firstButton.waitFor({ state: "visible" });
    const fullText = await firstButton.textContent();
    const memberName = fullText.split("(")[0].trim();
    const memberEmail = fullText.match(/\(([^)]+)\)/)?.[1]?.trim() ?? memberName;
    console.log(`first member: ${memberName} (${memberEmail})`);

    await this._searchMember(memberName);

    console.log(`➡ Selecting member: ${memberName}`);
    await this._selectMemberByName(memberName);

    console.log(`➡ Clicking Add button for member: ${memberName}`);
    await this._clickAddButton();
    await waitForSuccessToastAndClose(this.page);
    console.log(`addNewMemberToTeam(): ✅ Added member to the team ${role} — email: ${memberEmail}`);
    return memberEmail;
  }
  /**
   * Waits for the "(No users available)" message to appear.
   * This message is shown when a searched email belongs to an existing team member
   * because the modal pre-filters available users to exclude current members.
   *
   * @returns {Promise<boolean>} True if message is visible, false on timeout
   */
  async isNoUsersAvailableVisible() {
    return this.noUsersAvailableText
      .waitFor({ state: "visible", timeout: 8000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Closes the Add Team Member modal if it is currently visible.
   * Call in finally blocks to prevent modal state from leaking between tests.
   */
  async closeModal() {
    if (await this.closeButton.isVisible()) {
      await this.closeButton.click();
      console.log("closeModal(): modal closed");
    }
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
