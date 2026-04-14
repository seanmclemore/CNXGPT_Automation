export class AnalyticsPage {
  constructor(page) {
    this.page = page;

    this.pageTitle = page.locator("div.pageTitle");
    this.teamSummaryExportBtn = page.getByTestId("analytics-users-section-team-summary-download");

    // Date range filter — options: 0=Week, 1=CurrentMonth, 2=Last30Days, 3=LastMonth, 4=Last3Months
    this.dateRangeSelector = page.getByTestId("date-range-selector");

    // Team summary rows
    this.teamRows = page.locator('[data-testid^="team-row-click-"]');
  }

  /**
   * Selects a date range by zero-based option index.
   * Index mapping: 0=Week, 1=CurrentMonth, 2=Last30Days, 3=LastMonth, 4=Last3Months
   * @param {number} optionIndex
   * @returns {Promise<void>}
   */
  async selectDateRangeByIndex(optionIndex) {
    await this.dateRangeSelector.waitFor({ state: "visible" });
    const option = this.page.getByTestId(`date-range-selector-option-${optionIndex}`);
    await option.waitFor({ state: "attached" });
    const value = await option.getAttribute("value");
    await this.dateRangeSelector.selectOption({ value });
    console.log(`Selected date range at index ${optionIndex} (value: ${value})`);
  }

  /**
   * Returns the currently selected date range option value.
   * @returns {Promise<string>}
   */
  async getSelectedDateRange() {
    await this.dateRangeSelector.waitFor({ state: "visible" });
    return await this.dateRangeSelector.inputValue();
  }

  /**
   * Returns the count of team rows in the analytics summary table.
   * @returns {Promise<number>}
   */
  async getTeamRowCount() {
    return await this.teamRows.count();
  }

  /**
   * Checks whether a team with the given name appears in the analytics team summary table.
   * Scans all visible team rows and matches the team name in the first cell.
   *
   * @param {string} teamName - Exact team name to look for.
   * @returns {Promise<boolean>}
   */
  async isTeamInSummary(teamName) {
    const count = await this.teamRows.count();
    for (let i = 0; i < count; i++) {
      const firstCell = this.teamRows.nth(i).locator(".divTableCell").first();
      const text = await firstCell.textContent();
      if (text?.trim() === teamName) {
        return true;
      }
    }
    return false;
  }
}
