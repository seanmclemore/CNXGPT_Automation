/**
 * @module RedisCache
 */

export class AccessControlPage {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.pageTitle = page.locator("div.pageTitle", { hasText: "Access Control" });
    this.addSuperAdminBtn = page.locator('button.btn.btn-primary:has-text("Add Super Admin")');
    this.emailInputFIeld = page.locator('input[type="email"][placeholder="Enter email address"]');
  }

  /**
   * Verifies that a given email exists in the Access Control table.
   *
   * This method locates a table cell containing the provided target email
   * and waits up to 10 seconds for it to become visible. If the email is
   * not found or does not appear within the timeout, an error is thrown.
   *
   * @async
   * @function verifyEmailExists
   * @param {string} targetEmail - The email address to verify in the Access Control table.
   * @throws {Error} Throws an error if the email is not found or not visible within the timeout.
   * @returns {Promise<void>} Resolves if the email is successfully found and visible.
   */
  async verifyEmailExists(targetEmail) {
    const emailCell = this.page.locator(`.divTableCell:has-text("${targetEmail}")`).first();

    await emailCell.waitFor({ state: "visible", timeout: 10000 });

    if (!(await emailCell.isVisible())) {
      throw new Error(`Email ${targetEmail} not found in Access Control table`);
    }
  }

  /**
   * Adds a new Super Admin user by filling in the target email
   * and confirming the addition through the UI.
   *
   * @async
   * @function addNewSuperAdmin
   * @param {string} targetEmail - The email address of the user to be added as Super Admin.
   * @throws {Error} Will throw an error if the interaction with UI elements fails (e.g., button/input not found).
   *
   */
  async addNewSuperAdmin(targetEmail) {
    await this.addSuperAdminBtn.click();
    await this.emailInputFIeld.fill(targetEmail);

    await this.emailInputFIeld.press("Enter");
    await this.addSuperAdminBtn.last().click();
  }
}
