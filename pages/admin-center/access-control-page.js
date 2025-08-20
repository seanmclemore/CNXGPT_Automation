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
    this.addSuperAdminBtn = page.locator("button.btn.btn-primary", { hasText: "Add Super Admin" });
  }

  async verifyEmailExists(page, targetEmail) {
    const emailCell = page.locator(`.divTableCell:has-text("${targetEmail}")`).first();

    await emailCell.waitFor({ state: "visible", timeout: 10000 });

    if (!(await emailCell.isVisible())) {
      throw new Error(`Email ${targetEmail} not found in Access Control table`);
    }
  }
}
