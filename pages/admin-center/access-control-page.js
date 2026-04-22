/**
 * @module AccessControl
 */

/**
 * Returns a safely-quoted XPath string literal for an arbitrary value.
 * Uses concat() when the value contains both ' and ", which XPath 1.0 cannot
 * otherwise express in a single string literal. Prevents selector-injection
 * when callers pass untrusted values (e.g. emails with embedded quotes).
 */
function xpathLiteral(value) {
  const s = String(value);
  if (!s.includes("'")) {
    return `'${s}'`;
  }
  if (!s.includes('"')) {
    return `"${s}"`;
  }
  const parts = s.split("'").map((p) => `'${p}'`);
  return `concat(${parts.join(`,"'",`)})`;
}

export class AccessControlPage {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.pageTitle = page.locator("div.pageTitle", { hasText: "Access Control" });
    this.addSuperAdminBtn = page.getByTestId("add-super-admin-button");
    this.addOrgAdminBtn = page.getByRole("button", { name: "Add Org Admin", exact: true });
    // Any per-row edit button. IXHS-3127 uses this to assert that the Support
    // Member view renders zero edit controls — independent of seed row indices.
    this.anyEditSuperAdminBtn = page.locator('[data-testid^="edit-super-admin-button-"]').first();
    // TODO (AdminCenter team): request data-testid="delete-super-admin-button"
    // on the Blazor trash icon, then replace this selector. The Bootstrap +
    // FontAwesome class chain is brittle to CSS/library upgrades — tracking
    // gap so the escalation path is visible.
    this.firstSuperAdminDeleteBtn = page
      .locator("button.btn.btn-link.text-danger")
      .filter({ has: page.locator("i.fa-solid.fa-trash.icon-small") })
      .first();
    this.emailInputField = page.locator('input[type="email"][placeholder="Enter email address"]');
    this.firstEmail = page.locator(".divTableBody .divTableRow .divTableCell").nth(1);
    this.orgAdminTab = page.locator('button[data-testid="org-admin-tab"]');
    this.superAdminExportBtn = page.getByTestId("access-control-super-admin-download").first();
    this.orgAdminExportBtn = page.getByTestId("access-control-org-admin-download");
    this.supportRoleCheckbox = page.getByTestId("is-support-checkbox");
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
    const visibleTableBody = this.page.locator('[role="tabpanel"]:visible .divTableBody').first();
    const emailCell = visibleTableBody.locator(`.divTableCell:has-text("${targetEmail}")`).first();
    await emailCell.waitFor({ state: "visible", timeout: 20000 });

    const isVisible = await emailCell.isVisible();
    if (!isVisible) {
      throw new Error(`Email ${targetEmail} not found in Access Control table`);
    }

    return isVisible;
  }

  /**
   * Adds a new Super Admin user by filling in the target email
   * and confirming the addition through the UI.
   *
   * @async
   * @function addNewAdmin
   * @param {string} targetEmail - The email address of the user to be added as Super Admin.
   * @param adminType
   * @throws {Error} Will throw an error if the interaction with UI elements fails (e.g., button/input not found).
   *
   */
  async addNewAdmin(targetEmail, adminType = "super", { supportRole = false } = {}) {
    const addButton = adminType === "super" ? this.addSuperAdminBtn : this.addOrgAdminBtn;
    const confirmLabel = adminType === "super" ? "Add Super Admin" : "Add Org Admin";

    await addButton.waitFor({ state: "visible", timeout: 15000 });
    await addButton.click();
    await this.emailInputField.fill(targetEmail);
    await this.emailInputField.press("Enter");
    if (supportRole && adminType === "super") {
      await this.supportRoleCheckbox.check();
    }
    const confirmBtn = this.page.locator(".modal.show").getByRole("button", { name: confirmLabel, exact: true });
    await confirmBtn.waitFor({ state: "visible", timeout: 10000 });
    await confirmBtn.click();
  }

  /**
   * Adds a new admin but cancels before confirmation.
   *
   * This method simulates adding a new admin by entering the provided email
   * and then clicking the cancel button in the confirmation modal. It ensures
   * that the admin row does not appear in the table afterward.
   *
   * @async
   * @param {string} targetEmail - The email address of the admin to add and cancel.
   * @param {"super"|"org"} [adminType="super"] - The type of admin being added.
   * @returns {Promise<boolean>} - Returns true if the email is not visible after cancel, false otherwise.
   */
  async addAndCancelNewAdmin(targetEmail, adminType = "super") {
    const addButton = adminType === "super" ? this.addSuperAdminBtn : this.addOrgAdminBtn;

    // Click add admin
    await addButton.click();

    // Fill in the email and simulate entry
    await this.emailInputField.fill(targetEmail);
    await this.emailInputField.press("Enter");

    // Click the cancel button using xpath
    const cancelBtn = this.page.locator('//button[contains(@data-testid, "modal-access-control-cancel-button")]');
    await cancelBtn.waitFor({ state: "visible", timeout: 10000 });
    await cancelBtn.click();

    // Check that the admin row is not visible
    const adminRow = this.page.locator(`text=${targetEmail}`);

    try {
      await adminRow.waitFor({ state: "hidden", timeout: 5000 });
      console.log(`Cancelled admin creation for: ${targetEmail}`);
      return true;
    } catch {
      console.warn(`Email "${targetEmail}" might still be visible after cancel.`);
      return false;
    }
  }

  /**
   * Checks if an error toast is visible for a given email.
   *
   * This method waits briefly for a toast message containing the provided
   * email to appear on the screen. Returns `true` if the toast is visible,
   * or `false` if no toast appears within the timeout.
   *
   * @async
   * @param {string} targetEmail - The email address to check in the error toast message.
   * @returns {Promise<boolean>} - Resolves to `true` if the toast is visible, otherwise `false`.
   */
  async isErrorToastVisible(targetEmail) {
    const errorLocator = this.page.locator("div.toast-body", { hasText: targetEmail });

    try {
      await errorLocator.waitFor({ state: "visible", timeout: 5000 });
      return await errorLocator.isVisible();
    } catch {
      return false;
    }
  }

  /**
   * Deletes an admin user by their email.
   *
   * This method finds the row in the Access Control table corresponding
   * to the given email, clicks the delete button, confirms the deletion
   * in the modal, and waits for the row to disappear from the table.
   * Logs success or a warning if the delete button was not found.
   *
   * @async
   * @param {string} email - The email address of the admin to delete.
   * @returns {Promise<void>} - Resolves once the admin is deleted or warns if not found.
   */
  async deleteAdminByEmail(email, adminType = "super") {
    if (adminType === "org") {
      await this.orgAdminTab.click();
    }

    const row = this.page.locator(
      `//div[contains(@class,"divTableRow")][.//div[normalize-space(.)=${xpathLiteral(email)}]]`
    );
    const deleteButtonSelector = `//div[contains(@class,"divTableRow")]//div[normalize-space(.)=${xpathLiteral(email)}]/following-sibling::div//i[@class="fa-solid fa-trash icon-small"]`;
    const deleteButton = this.page.locator(deleteButtonSelector);
    await deleteButton.waitFor({ state: "visible", timeout: 15000 });
    await deleteButton.click();

    const modal = this.page.locator(".modal.show").first();
    const confirmBtn = modal
      .locator('[data-testid="modal-confirmation-confirm-button"]')
      .or(modal.locator('[data-test-id="modal-confirmation-confirm-button"]'))
      .or(modal.getByRole("button", { name: /delete|confirm|continue/i }));
    await confirmBtn.waitFor({ state: "visible", timeout: 20000 });
    await confirmBtn.click();

    await row.waitFor({ state: "detached", timeout: 15000 });
    console.log("Admin deleted successfully");
  }

  /**
   * Clicks the edit (pencil) button for a given admin row.
   * @param {string} email
   */
  async clickEditByEmail(email) {
    const visibleRow = this.page
      .locator('[role="tabpanel"]:visible .divTableRow')
      .filter({
        has: this.page.locator(
          `xpath=.//div[contains(@class,"divTableCell") and normalize-space(.)=${xpathLiteral(email)}]`
        ),
      })
      .first();
    const editButton = visibleRow.locator('i[class*="fa-pen"]');
    await editButton.waitFor({ state: "visible", timeout: 15000 });
    await editButton.click();
    console.log(`Clicked edit for admin: ${email}`);
  }

  /**
   * Returns true if the edit modal's Update button is visible.
   * Edit modals (ModalEditSuperAdmin / ModalEditOrgAdmin) render a primary
   * button with data-testid="modal-update-button".
   */
  async isEditModalVisible() {
    const updateBtn = this.page.getByTestId("modal-update-button");
    try {
      await updateBtn.waitFor({ state: "visible", timeout: 5000 });
      return await updateBtn.isVisible();
    } catch {
      return false;
    }
  }

  /**
   * Clicks the Update button in the edit modal to save changes.
   */
  async confirmEditModal() {
    const updateBtn = this.page.getByTestId("modal-update-button");
    await updateBtn.waitFor({ state: "visible", timeout: 10000 });
    await updateBtn.click();
    console.log("Clicked Update in edit modal");
  }

  /**
   * Clicks the Cancel button in the edit modal to discard changes.
   * Edit modals use data-testid="modal-cancel-button" (distinct from the
   * Add-admin modal's data-testid="modal-access-control-cancel-button").
   */
  async cancelEditModal() {
    const cancelBtn = this.page.getByTestId("modal-cancel-button");
    await cancelBtn.waitFor({ state: "visible", timeout: 10000 });
    await cancelBtn.click();
    console.log("Clicked Cancel in edit modal");
  }

  /**
   * Selects the checkbox in the row for a given admin email.
   * @param {string} email
   */
  async selectRowCheckboxByEmail(email) {
    const visibleRow = this.page
      .locator('[role="tabpanel"]:visible .divTableRow')
      .filter({
        has: this.page.locator(
          `xpath=.//div[contains(@class,"divTableCell") and normalize-space(.)=${xpathLiteral(email)}]`
        ),
      })
      .first();
    const checkbox = visibleRow.locator('input[type="checkbox"]').first();
    await checkbox.waitFor({ state: "visible", timeout: 15000 });
    await checkbox.click();
    console.log(`Selected checkbox for admin: ${email}`);
  }

  /**
   * Locator for the "Delete Selected" bulk-remove button. The button has no
   * data-testid in the Blazor markup; until one is added (tracked as a
   * follow-up app change), we anchor on the row's structural classes:
   * `button.btn.btn-danger` containing a trash icon. This distinguishes it
   * from the per-row delete button (`btn.btn-link.text-danger`) and from any
   * other danger buttons on the page.
   */
  bulkRemoveBtnLocator() {
    return this.page.getByRole("button", { name: /delete selected/i });
  }

  /**
   * Clicks the "Delete Selected" button visible after row checkboxes are selected.
   */
  async clickBulkRemoveBtn() {
    const bulkRemoveBtn = this.bulkRemoveBtnLocator();
    await bulkRemoveBtn.waitFor({ state: "visible", timeout: 10000 });
    await bulkRemoveBtn.click();
    console.log("Clicked Delete Selected button");
  }

  /**
   * Returns a locator for the edit (pencil) icon in the row for a given admin email.
   * Useful for asserting presence/absence without failing the test when missing.
   * @param {string} email
   */
  editIconLocatorForEmail(email) {
    return this.page.locator(
      `//div[contains(@class,"divTableRow")]//div[normalize-space(.)=${xpathLiteral(email)}]/following-sibling::div//i[contains(@class,"fa-pen")]`
    );
  }

  /**
   * Returns a locator for the trash (remove) icon in the row for a given admin email.
   * @param {string} email
   */
  deleteIconLocatorForEmail(email) {
    return this.page.locator(
      `//div[contains(@class,"divTableRow")]//div[normalize-space(.)=${xpathLiteral(email)}]/following-sibling::div//i[contains(@class,"fa-trash")]`
    );
  }

  /**
   * Resolves to true when the "Delete Selected" bulk-remove button is visible.
   * Does not throw when the button is absent — callers assert on the returned value.
   * @param {number} [timeout=5000]
   */
  async isBulkRemoveBtnVisible(timeout = 5000) {
    const bulkRemoveBtn = this.bulkRemoveBtnLocator();
    try {
      await bulkRemoveBtn.waitFor({ state: "visible", timeout });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Clicks the Cancel button on the bulk-removal confirmation modal.
   * Mirrors confirmBulkRemoval for non-destructive verification of the dialog.
   */
  async cancelBulkRemoval() {
    const modal = this.page.locator(".modal.show").first();
    await modal.waitFor({ state: "visible", timeout: 10000 });

    const cancelBtn = modal
      .locator('[data-testid="modal-confirmation-cancel-button"]')
      .or(modal.locator('[data-test-id="modal-confirmation-cancel-button"]'));

    if (await cancelBtn.isVisible().catch(() => false)) {
      await cancelBtn.click();
    } else {
      const closeBtn = modal.locator('.btn-close, button[aria-label="Close"], button.close').first();
      await closeBtn.waitFor({ state: "visible", timeout: 5000 });
      await closeBtn.click();
    }
    console.log("Cancelled bulk removal");
  }

  /**
   * Returns the trimmed body text shown in the bulk-removal confirmation modal.
   * Reads from the modal that wraps the confirm button so we stay resilient to
   * markup changes elsewhere on the page.
   */
  async getBulkRemovalConfirmationMessage() {
    const modal = this.page.locator(".modal.show").first();
    const modalBody = modal.locator(".modal-body").first();
    await modalBody.waitFor({ state: "visible", timeout: 10000 });
    const text = (await modalBody.innerText()).trim();
    return text;
  }
}
