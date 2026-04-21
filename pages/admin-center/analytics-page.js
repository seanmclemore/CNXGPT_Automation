export class AnalyticsPage {
  constructor(page) {
    this.page = page;

    this.pageTitle = page.locator("div.pageTitle");
    this.teamSummaryExportBtn = page.getByTestId("analytics-users-section-team-summary-download");

    // Date-range filter — rendered as a <select> combobox
    this.dateFilterDropdown = page.getByTestId("date-range-selector");

    // Team summary table — second divTable on the page (first is Org Summary).
    // Uses the same selector pattern as the export-teams-summary test.
    this.teamSummaryTable = page.locator("div.divTable").nth(1);
    this.teamSummaryHeaders = this.teamSummaryTable.locator("div.divTableHead");
    this.teamSummaryRows = this.teamSummaryTable.locator("div.divTableBody > div.divTableRow");

    // Team data rows identified by data-testid (more resilient than nth(1) positional selector)
    this.teamRows = page.locator('[data-testid^="team-row-click-"]');

    // No-data banner — use a flexible regex to handle text variations across environments
    this.noDataMessage = page.getByText(/no\s+(teams?\s+)?data\s+available/i);

    // "Click here for more details" link next to Users in Org Summary.
    // Uses getByText (matches any element) as the broadest possible fallback — the element
    // type varies across environments and may not always be a standard <a> or <button>.
    // TODO: request data-testid="users-details-link" from FE for a more targeted selector
    this.usersDetailsLink = page.getByText(/more details/i).first();

    // User Summary sub-view elements.
    //
    // NOTE: The AdminCenter reuses a single data-testid
    // ("analytics-users-section-team-summary-download") across *every*
    // AnalyticsSectionTitleAndExportButton instance (Org Summary, User
    // Summary counts, User Team Metrics…). When we are on the User Summary
    // sub-view the Org Summary instance is unmounted, so `.first()` reliably
    // resolves to the User Summary Counts export button — the one referenced
    // by "Export Data to Excel" in IXHS-2702 / IXHS-2703.
    //
    // TODO: request a unique data-testid (e.g. "user-summary-counts-export-btn")
    // from FE so this doesn't rely on Blazor unmount ordering.
    this.userSummaryExportBtn = page.getByTestId("analytics-users-section-team-summary-download").first();
    this.userSummaryGoBackBtn = page.getByTestId("user-sub-section-go-back-section");
    this.userSummarySectionTitle = page.locator("span.sectionTitle", { hasText: "Users Summary" });
  }

  /**
   * Navigates to the User Metrics drill-down page by clicking the Users details link.
   * Returns false if the link is not present (e.g., no org-summary data in this environment).
   * @returns {Promise<boolean>} true if navigation succeeded, false if the link was not found.
   */
  async navigateToUserMetrics() {
    const isVisible = await this.usersDetailsLink.isVisible({ timeout: 15000 }).catch(() => false);
    if (!isVisible) {
      console.log("'More details' link not found — User Metrics may be unavailable in this environment");
      return false;
    }
    await this.usersDetailsLink.click();
    console.log("Navigated to User Metrics page");
    return true;
  }

  /**
   * Selects a date-range option from the dropdown by partial label match.
   * @param {string} label - Partial text to match, e.g. "LAST 7 DAYS", "LAST 30 DAYS", "LAST 3 MONTHS"
   */
  async selectDateFilter(label) {
    await this.dateFilterDropdown.waitFor({ state: "visible" });

    // Option labels contain dynamic dates (e.g. "LAST 7 DAYS (04/04/2026 - 04/10/2026)"),
    // so find the full label that starts with the provided partial text.
    const allOptions = await this.getDateFilterOptions();
    const match = allOptions.find((opt) => opt.toUpperCase().startsWith(label.toUpperCase()));
    if (!match) {
      throw new Error(`No date filter option matching "${label}". Available: ${allOptions.join(", ")}`);
    }

    await this.dateFilterDropdown.selectOption({ label: match });
    console.log(`Selected date filter: ${match}`);
    // Wait for either team rows (data-testid or table body) or the no-data banner.
    // 30 s budget: CI environments may be slow to re-render after a date filter change.
    await this.teamRows
      .first()
      .or(this.teamSummaryRows.first())
      .or(this.noDataMessage)
      .waitFor({ state: "visible", timeout: 30000 });
    // Let XHRs triggered by the filter change settle before the caller reads rows/headers.
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Returns the currently selected date filter text.
   * @returns {Promise<string>}
   */
  async getSelectedDateFilter() {
    await this.dateFilterDropdown.waitFor({ state: "visible" });
    const selected = await this.dateFilterDropdown.locator("option:checked").textContent();
    return selected.trim();
  }

  /**
   * Returns all available date filter option labels.
   * @returns {Promise<string[]>}
   */
  async getDateFilterOptions() {
    await this.dateFilterDropdown.waitFor({ state: "visible" });
    const options = this.dateFilterDropdown.locator("option");
    const texts = await options.allTextContents();
    return texts.map((t) => t.trim());
  }

  /**
   * Returns true if the analytics page has at least one team row in the summary table,
   * indicating that data is present for the selected date range.
   * @returns {Promise<boolean>}
   */
  async hasAnalyticsData() {
    try {
      await this.teamRows.first().waitFor({ state: "attached", timeout: 10000 });
    } catch (err) {
      // TimeoutError is expected when no data is present — fall through to count check (returns 0).
      // Re-throw anything else so real failures (navigation errors, closed page) surface.
      if (err.name !== "TimeoutError") {
        throw err;
      }
    }
    const count = await this.teamRows.count();
    return count > 0;
  }

  /**
   * Returns true when team data is present (rows exist), false when the no-data banner shows.
   * Checks multiple indicators: data-testid team rows, divTable body rows, and no-data message.
   * @returns {Promise<boolean>}
   */
  async hasTeamData() {
    const noData = await this.noDataMessage.isVisible().catch(() => false);
    if (noData) {
      return false;
    }
    // Primary check: data-testid team rows
    const rowCount = await this.teamRows.count();
    if (rowCount > 0) {
      return true;
    }
    // Fallback: check if the team summary table has any body rows
    const tableRowCount = await this.teamSummaryRows.count();
    return tableRowCount > 0;
  }

  /**
   * Returns the visible column header texts from the team summary table.
   * Uses multiple strategies to handle DOM structure variations.
   * Requires data to be present.
   * @returns {Promise<string[]>}
   */
  async getTeamSummaryColumnHeaders() {
    // Strategy 1: Walk up from data-testid team rows to find the enclosing divTable
    const count = await this.teamRows.count();
    if (count > 0) {
      const headers = await this.teamRows.first().evaluate((row) => {
        let el = row.parentElement;
        while (el && !el.classList.contains("divTable")) {
          el = el.parentElement;
        }
        if (!el) {
          return [];
        }
        // Collect text from all .divTableHead elements (one per column)
        const heads = el.querySelectorAll(".divTableHead");
        return Array.from(heads)
          .map((h) => h.textContent.trim())
          .filter((t) => t.length > 0);
      });
      if (headers.length > 0) {
        return headers;
      }
    }

    // Strategy 2: Use the positional team summary table selector
    const headerCount = await this.teamSummaryHeaders.count();
    if (headerCount > 0) {
      const texts = await this.teamSummaryHeaders.allTextContents();
      const filtered = texts.map((t) => t.trim()).filter((h) => h.length > 0);
      if (filtered.length > 0) {
        return filtered;
      }
    }

    // Strategy 3: Scan all divTable elements for one with team-related header text
    const allTables = this.page.locator("div.divTable");
    const tableCount = await allTables.count();
    for (let i = 0; i < tableCount; i++) {
      const headTexts = await allTables.nth(i).evaluate((table) => {
        const heads = table.querySelectorAll(".divTableHead");
        return Array.from(heads)
          .map((h) => h.textContent.trim())
          .filter((t) => t.length > 0);
      });
      if (headTexts.length >= 5 && headTexts.some((h) => /team/i.test(h)) && headTexts.some((h) => /users/i.test(h))) {
        console.log(`Found team summary headers in divTable[${i}]:`, headTexts);
        return headTexts;
      }
    }

    console.log("getTeamSummaryColumnHeaders: No headers found across all strategies");
    return [];
  }

  /**
   * Returns the number of data rows currently visible in the team summary table.
   * Checks data-testid team rows first, falls back to table body rows.
   * @returns {Promise<number>}
   */
  async getTeamSummaryRowCount() {
    const count = await this.teamRows.count();
    if (count > 0) {
      return count;
    }
    return await this.teamSummaryRows.count();
  }

  /**
   * Returns all team names listed in the team summary table.
   * Uses the data-testid team rows to avoid dependence on the fragile nth(1) table selector.
   * @returns {Promise<string[]>}
   */
  async getTeamNames() {
    const count = await this.teamRows.count();
    if (count === 0) {
      return [];
    }
    const names = [];
    for (let i = 0; i < count; i++) {
      const firstCell = this.teamRows.nth(i).locator(".divTableCell").first();
      const text = await firstCell.textContent();
      names.push(text?.trim() ?? "");
    }
    return names;
  }

  /**
   * Checks whether a specific team name appears in the team summary table.
   * @param {string} teamName
   * @returns {Promise<boolean>}
   */
  async isTeamNameVisible(teamName) {
    const names = await this.getTeamNames();
    return names.some((n) => n.includes(teamName));
  }

  /**
   * Returns true when the User Summary sub-view is loaded, i.e. the go-back
   * button is visible. Used to guard date-filter iteration so we fail fast
   * on envs where the view doesn't load for the authenticated user.
   *
   * @returns {Promise<boolean>}
   */
  async isUserSummaryLoaded() {
    return await this.userSummaryGoBackBtn
      .waitFor({ state: "visible", timeout: 15000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Returns true when the User Summary export-to-Excel button is visible.
   * The button can be visible-but-disabled when there is no user data to
   * export; callers needing to click it should additionally check
   * `isUserSummaryExportButtonEnabled()`.
   *
   * @returns {Promise<boolean>}
   */
  async isUserSummaryExportButtonVisible() {
    return await this.userSummaryExportBtn
      .waitFor({ state: "visible", timeout: 10000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Returns true when the User Summary export button is both visible and
   * enabled. Blazor sets the `disabled` attribute on the button via the
   * `IsExportButtonDisabled` parameter of AnalyticsSectionTitleAndExportButton
   * when the underlying grid has no rows (`!UserMetricsCounts.Any()`), so
   * this doubles as a proxy for "there is user data in the current date
   * range".
   *
   * @returns {Promise<boolean>}
   */
  async isUserSummaryExportButtonEnabled() {
    const visible = await this.isUserSummaryExportButtonVisible();
    if (!visible) {
      return false;
    }
    const disabled = await this.userSummaryExportBtn.isDisabled();
    return !disabled;
  }

  /**
   * Clicks the User Summary export button and returns the resulting Download
   * object. Caller is responsible for saving/inspecting it (see
   * DownloadUtils.ensureDir / saveAs for the project's usual dance).
   *
   * @returns {Promise<import('@playwright/test').Download>}
   */
  async exportUserSummaryToExcel() {
    await this.userSummaryExportBtn.waitFor({ state: "visible" });
    const [download] = await Promise.all([this.page.waitForEvent("download"), this.userSummaryExportBtn.click()]);
    return download;
  }

  /**
   * Selects a date-range option from the dropdown while on the User Summary
   * sub-view. Unlike `selectDateFilter()` which waits for Team-Summary
   * elements, this waits for the User Summary go-back button to remain
   * visible — the go-back is the stable landmark for the UserSubView.
   *
   * @param {string} label - Partial text to match, e.g. "LAST 7 DAYS".
   */
  async selectUserSummaryDateFilter(label) {
    await this.dateFilterDropdown.waitFor({ state: "visible" });
    const allOptions = await this.getDateFilterOptions();
    const match = allOptions.find((opt) => opt.toUpperCase().startsWith(label.toUpperCase()));
    if (!match) {
      throw new Error(`No date filter option matching "${label}". Available: ${allOptions.join(", ")}`);
    }
    await this.dateFilterDropdown.selectOption({ label: match });
    // Stay on UserSubView — the go-back button remains mounted; wait for it
    // to confirm the filter change didn't knock us out of the sub-view.
    await this.userSummaryGoBackBtn.waitFor({ state: "visible", timeout: 30000 });
  }
}
