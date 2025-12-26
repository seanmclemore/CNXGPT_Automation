/**
 * Represents the Team Selection tab component inside the Teams page.
 * Handles searching teams and selecting a team from the results table.
 */
export class TeamSelectionComponent {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.setPage(page);
  }

  /**
   * Binds Playwright locators for the Team Selection component.
   * Allows rebinding when page context changes.
   *
   * @param {import('@playwright/test').Page} page
   */
  setPage(page) {
    this.page = page;

    /* Search */
    this.searchInput = page.getByTestId("search-input-team-search");
    this.searchButton = page.getByTestId("search-button-team-search");

    /* Teams table */
    this.teamRows = page.locator(".divTableRow.team-row");
    this.teamNameCells = this.teamRows.locator(".divTableCell").first();
  }

  /**
   * Searches for a team by name in the Team Selection tab.
   *
   * @param {string} teamName
   */
  async searchTeam(teamName) {
    try {
      await this.searchInput.waitFor({ state: "visible" });
      await this.searchInput.fill(teamName);

      await this.searchButton.waitFor({ state: "visible" });
      await this.searchButton.click();

      console.log(`Team search executed for: ${teamName}`);
    } catch (error) {
      console.error("Error performing team search:", error);
      throw error;
    }
  }

  /**
   * Clicks a team row by visible team name.
   *
   * @param {string} teamName
   */
  async clickTeamByName(teamName) {
    try {
      const teamRow = this.page
        .locator(".divTableRow.team-row")
        .filter({
          hasText: teamName,
        })
        .first();

      await teamRow.waitFor({ state: "visible" });
      await teamRow.click();

      console.log(`Selected team: ${teamName}`);
    } catch (error) {
      console.error(`Error selecting team "${teamName}":`, error);
      throw error;
    }
  }

  /**
   * Searches for a team and selects it from the results.
   *
   * @param {string} teamName
   */
  async searchAndSelectTeam(teamName) {
    await this.searchTeam(teamName);
    // Wait until there's exactly 1 team row
    await this.page.waitForFunction(
      (selector) => document.querySelectorAll(selector).length === 1,
      ".divTableRow.team-row"
    );
    await this.clickTeamByName(teamName);
  }
}
