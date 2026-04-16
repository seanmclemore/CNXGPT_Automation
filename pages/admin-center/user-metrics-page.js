/**
 * Represents the User Metrics drill-down view within Admin Center Analytics.
 * Accessed by clicking "Click here for more details" next to "Users" on the Analytics page.
 */
export class UserMetricsPage {
  constructor(page) {
    this.page = page;

    // Header area
    this.usersSummaryHeader = page.getByText("Users Summary").first();

    // Go Back navigation button
    this.goBackLink = page.getByRole("button", { name: "Go Back" });

    // Search input — the textbox inside the article
    this.searchInput = page.getByRole("textbox").first();

    // Search and clear buttons next to the input
    this.searchButton = page.locator("button:has(i.fa-search), button:has(svg)").nth(1);

    // User list panel (left side).
    // Each user entry is a <tr role="button"> containing "Name (email@domain.com)".
    // Use role-based selector since the elements have role="button" but aren't <button> tags.
    this.userListRows = page.locator('article [role="button"]:has-text("@")');
  }

  /**
   * Waits for the User Metrics page to be fully loaded.
   */
  async waitForPageLoad() {
    await this.usersSummaryHeader.waitFor({ state: "visible", timeout: 15000 });
    console.log("User Metrics page loaded");
  }

  /**
   * Returns true if the Users Summary header is visible.
   * @returns {Promise<boolean>}
   */
  async isUsersSummaryVisible() {
    return await this.usersSummaryHeader.isVisible();
  }

  /**
   * Returns true if the Go Back link is visible.
   * @returns {Promise<boolean>}
   */
  async isGoBackLinkVisible() {
    return await this.goBackLink.isVisible();
  }

  /**
   * Clicks the Go Back link to return to the main Analytics page.
   */
  async clickGoBack() {
    await this.goBackLink.click();
    console.log("Clicked Go Back link");
  }

  /**
   * Searches for a user by typing into the search input and pressing Enter.
   * @param {string} searchText
   */
  async searchUser(searchText) {
    await this.searchInput.waitFor({ state: "visible" });
    await this.searchInput.fill(searchText);
    await this.searchInput.press("Enter");
    console.log(`Searched for user: ${searchText}`);
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Clears the user search input and resets the list.
   */
  async clearSearch() {
    await this.searchInput.fill("");
    await this.searchInput.press("Enter");
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Returns all visible user entries from the left panel.
   * Each entry text is like "First Last (email@domain.com)".
   * @returns {Promise<string[]>}
   */
  async getUserListTexts() {
    await this.userListRows.first().waitFor({ state: "visible", timeout: 15000 });
    const texts = await this.userListRows.allTextContents();
    return texts.map((t) => t.trim());
  }

  /**
   * Returns the number of visible user rows.
   * @returns {Promise<number>}
   */
  async getUserRowCount() {
    await this.userListRows.first().waitFor({ state: "visible", timeout: 15000 });
    return await this.userListRows.count();
  }

  /**
   * Checks if the first user row is selected (has active/highlighted styling).
   * @returns {Promise<boolean>}
   */
  async isFirstRowSelected() {
    const firstRow = this.userListRows.first();
    await firstRow.waitFor({ state: "visible" });
    return await this._isRowHighlighted(firstRow);
  }

  /**
   * Clicks a user row by index (0-based) and checks if it becomes highlighted.
   * @param {number} index
   * @returns {Promise<boolean>} true if the row has highlighted styling after click
   */
  async clickUserRowAndCheckHighlight(index) {
    const row = this.userListRows.nth(index);
    await row.waitFor({ state: "visible" });
    await row.click();
    console.log(`Clicked user row at index ${index}`);
    // Wait for highlight state to settle via DOM polling instead of a fixed sleep
    const handle = await row.elementHandle();
    await this.page
      .waitForFunction(
        (el) => {
          const targets = [el, ...el.querySelectorAll("*")];
          for (const t of targets) {
            if (/active|selected|highlight/i.test(t.className || "")) {
              return true;
            }
            const bg = getComputedStyle(t).backgroundColor;
            if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent" && bg !== "rgb(255, 255, 255)") {
              return true;
            }
          }
          return false;
        },
        handle,
        { timeout: 5000 }
      )
      .catch(() => {});
    return await this._isRowHighlighted(row);
  }

  /**
   * Checks whether a row element or any of its descendants has highlighted styling.
   * @param {import('@playwright/test').Locator} row
   * @returns {Promise<boolean>}
   * @private
   */
  async _isRowHighlighted(row) {
    const result = await row.evaluate((el) => {
      // Check the element itself and all descendants for highlight styling
      const targets = [el, ...el.querySelectorAll("*")];
      for (const target of targets) {
        const style = getComputedStyle(target);
        const bg = style.backgroundColor;
        const cls = target.className || "";
        if (/active|selected|highlight/i.test(cls)) {
          return { highlighted: true, reason: `class: ${cls}` };
        }
        if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent" && bg !== "rgb(255, 255, 255)") {
          return { highlighted: true, reason: `background: ${bg} on <${target.tagName}> class="${cls}"` };
        }
      }
      return { highlighted: false, reason: "no highlight found" };
    });
    console.log(`Row highlight check: ${result.reason}`);
    return result.highlighted;
  }
}
