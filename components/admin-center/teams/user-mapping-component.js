import { waitForLoader } from "../../../utils/admin-center-helper";

/**
 * Represents the User Mapping tab component inside the Teams page.
 * Handles searching users, expanding user rows, and retrieving mapped teams.
 */
export class UsersMappingComponent {
  constructor(page) {
    this.page = page;
    this.setPage(page);
  }

  /**
   * Binds Playwright locators for the User Mapping component.
   * This method allows rebinding when page context changes.
   *
   * @param {import('@playwright/test').Page} page
   */
  setPage(page) {
    this.page = page;

    /* Search */
    this.searchInput = page.getByTestId("search-input-user-teams-mappings");
    this.searchButton = page.getByTestId("search-button-user-teams-mappings");
    /* Main user table */
    this.userRows = page.locator("tbody > tr").filter({
      has: page.locator("td.text-start"),
    });

    /* Expand icon (first column) */
    this.expandIcons = page.locator("span.bb-detail-view-icon");
  }

  /**
   * Searches for a user by name or email in the User Mapping tab.
   *
   * @param {string} searchText - Name or email to search for
   */
  async searchUser(searchText) {
    try {
      await this.searchInput.waitFor({ state: "visible" });
      await this.searchInput.fill(searchText);
      await this.searchButton.click();
      await waitForLoader(this.page);
      console.log(`User Mapping search executed for: ${searchText}`);
    } catch (error) {
      console.error("Error performing user mapping search:", error);
      throw error;
    }
  }

  /**
   * Waits for the "No records to display" message to appear
   * @returns {Promise<boolean>} - True if message is visible, false if timeout
   */
  async isNoRecordsMessageVisible() {
    console.log("Searching for No records for display msg");
    const noRecordsMessage = this.page.locator("div", { hasText: "No records to display" });

    try {
      await noRecordsMessage.first().waitFor({ state: "visible" });
      console.log("found message: " + "No records to display");
      return true;
    } catch {
      return false;
    }
  }
  /**
   * Returns the number of users displayed in the table.
   *
   * Waits for results to settle after a search before counting — Blazor Server
   * renders results asynchronously via SignalR, so calling count() immediately
   * after clicking Search returns 0 even when rows are incoming.
   * Resolves as soon as either a row or "No records to display" is visible.
   *
   * @returns {Promise<number>}
   */
  async getUserRowCount() {
    await Promise.any([
      this.expandIcons.first().waitFor({ state: "visible", timeout: 10000 }),
      this.page
        .locator("div", { hasText: "No records to display" })
        .first()
        .waitFor({ state: "visible", timeout: 10000 }),
    ]).catch(() => {});
    return await this.expandIcons.count();
  }

  /**
   * Retrieves the username and email from a given row.
   *
   * @param {number} rowIndex - Zero-based row index
   * @returns {Promise<{ name: string, email: string }>}
   */
  async getUserDetailsByRow(rowIndex) {
    try {
      const row = this.userRows.nth(rowIndex);
      const cells = row.locator("td.text-start");

      return {
        name: (await cells.nth(0).textContent())?.trim(),
        email: (await cells.nth(1).textContent())?.trim(),
      };
    } catch (error) {
      console.error(`Error getting user details for row ${rowIndex}:`, error);
      throw error;
    }
  }

  /**
   * Expands a user row to reveal mapped teams.
   *
   * @param {number} rowIndex - Zero-based row index
   */
  async expandUserRow(rowIndex) {
    try {
      const icon = this.expandIcons.nth(rowIndex);
      await icon.waitFor({ state: "visible" });
      await icon.click();
      // Wait for the expanded team section to appear for this user
      const expandedTeamSection = this.page.getByTestId(`user-team-mapping-team-selection-${rowIndex}`).first();
      await expandedTeamSection.waitFor({ state: "visible", timeout: 10000 });
      console.log(`Expanded user mapping row ${rowIndex}`);
    } catch (error) {
      console.error(`Error expanding user row ${rowIndex}:`, error);
      throw error;
    }
  }

  /**
   * Expands the first user row by directly clicking the expand icon,
   * without waiting for team-selection elements to appear.
   * Use this for users with no team memberships (expandUserRow() would time out
   * waiting for user-team-mapping-team-selection-* elements that never render).
   */
  async expandFirstUserRowDirect() {
    const expandIcon = this.expandIcons.first();
    await expandIcon.waitFor({ state: "visible" });
    await expandIcon.click();
    console.log("Expanded first user row (direct click — no team wait)");
  }

  /**
   * Returns the locator for the "No records to display" message rendered by the
   * inner detail Grid when an expanded user has no team memberships.
   *
   * @returns {import('@playwright/test').Locator}
   */
  getInnerNoTeamsMessage() {
    return this.page.getByText("No records to display").first();
  }

  /**
   * Returns all team names mapped to the expanded user row.
   * Assumes the row is already expanded.
   *
   * @returns {Promise<string[]>}
   */
  async getMappedTeamsForUser() {
    try {
      // Get all elements matching the test ID pattern
      const teamElements = this.page.locator('[data-testid^="user-team-mapping-team-selection"]');

      // Wait until at least one team element is visible
      await teamElements.first().waitFor({ state: "visible", timeout: 15000 });

      // Capture all team names
      const teams = await teamElements.allTextContents();

      return teams.map((t) => t.trim());
    } catch (error) {
      console.error("Error retrieving mapped teams:", error);
      throw error;
    }
  }
}
