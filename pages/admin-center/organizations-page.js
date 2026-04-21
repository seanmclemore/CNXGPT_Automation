/**
 * Admin Center — Organizations page.
 *
 * Exposes locators and helpers for the tab that lists the organizations the
 * logged-in user is authorised to administer and lets a super-admin switch
 * between them.
 */
export class OrganizationsPage {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.pageTitle = page.locator("div.pageTitle", { hasText: "Organizations" });
    this.organizationIdHeader = page.getByTestId("organization-sort-id");
    this.accessDeniedMessage = page.locator("div", { hasText: "Access denied" }).first();
    // All org rows (selected + unselected). The currently-active org's row drops
    // its data-testid and renders with a green-check indicator, so a pure
    // testid-based all-rows count would undercount by 1.
    this.orgRows = page.locator(".divTableBody .divTableRow");
    // Only unselected rows expose data-testid="organization-row-click-{i}".
    this.switchableOrgRows = page.locator('[data-testid^="organization-row-click-"]');
    // The currently-active org row contains the green-check indicator.
    this.currentlySelectedOrgRow = page
      .locator(".divTableBody .divTableRow")
      .filter({ has: page.locator(".bi-check-circle-fill") });
  }

  /**
   * Returns the number of organization rows currently rendered in the table.
   * @returns {Promise<number>}
   */
  async getOrgRowCount() {
    await this.organizationIdHeader.waitFor({ state: "visible" });
    return await this.orgRows.count();
  }

  /**
   * Returns the Organization Id text of the row at the given index (0-based).
   * @param {number} [index=0]
   * @returns {Promise<string>}
   */
  async getOrgIdAt(index = 0) {
    await this.orgRows.nth(index).waitFor({ state: "visible" });
    return (await this.orgRows.nth(index).locator(".divTableCell").first().textContent())?.trim() ?? "";
  }

  /**
   * Clicks the first row that is NOT the currently-active org, triggering an
   * org switch from the Organizations tab. The active row has no testid, so
   * `switchableOrgRows` is guaranteed to exclude it. Returns the Organization
   * Id that was clicked.
   * @returns {Promise<string>}
   */
  async selectFirstSwitchableOrg() {
    const target = this.switchableOrgRows.first();
    await target.waitFor({ state: "visible" });
    const orgId = (await target.locator(".divTableCell").first().textContent())?.trim() ?? "";
    await target.click();
    return orgId;
  }

  /**
   * Returns the Organization Id text from the currently-active row (the row
   * rendered with the green-check indicator).
   * @returns {Promise<string>}
   */
  async getCurrentlySelectedOrgId() {
    await this.currentlySelectedOrgRow.waitFor({ state: "visible" });
    return (await this.currentlySelectedOrgRow.locator(".divTableCell").first().textContent())?.trim() ?? "";
  }
}
