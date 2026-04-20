/**
 * @module AccessControl
 */

export class AccessControlPage {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.pageTitle = page.locator("div.pageTitle", { hasText: "Access Control" });
    this.addSuperAdminBtn = page.locator('button.btn.btn-primary:has-text("Add Super Admin")');
    this.addOrgAdminBtn = page.locator('button:has-text("Add Org Admin")');
    this.emailInputField = page.locator('input[type="email"][placeholder="Enter email address"]');
    this.firstEmail = page.locator(".divTableBody .divTableRow .divTableCell").nth(1);
    this.orgAdminTab = page.locator('button[data-testid="org-admin-tab"]');
    this.superAdminExportBtn = page.getByTestId("access-control-super-admin-download").first();
    this.orgAdminExportBtn = page.getByTestId("access-control-org-admin-download");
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
    const tableBody = this.page.locator(".divTableBody");
    const emailCell = tableBody.locator(`.divTableCell:has-text("${targetEmail}")`).first();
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
  async addNewAdmin(targetEmail, adminType = "super") {
    const addButton = adminType === "super" ? this.addSuperAdminBtn : this.addOrgAdminBtn;

    await addButton.waitFor({ state: "visible", timeout: 15000 });
    await addButton.click();
    await this.emailInputField.fill(targetEmail);
    await this.emailInputField.press("Enter");
    await addButton.last().click();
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

    const deleteButtonSelector = `//div[contains(@class,"divTableRow")]//div[text()="${email}"]/following-sibling::div//i[@class="fa-solid fa-trash icon-small"]`;
    const deleteButton = this.page.locator(deleteButtonSelector);
    await deleteButton.waitFor({ state: "visible", timeout: 15000 });
    await deleteButton.click();

    const confirmBtn = this.page.locator('[data-test-id="modal-confirmation-confirm-button"]');
    await confirmBtn.waitFor({ state: "visible", timeout: 20000 });
    await confirmBtn.click();

    await this.page.locator(`text=${email}`).waitFor({ state: "detached", timeout: 15000 });
    console.log(`Deleted admin: ${email}`);
  }

  /**
   * Clicks the edit (pencil) button for a given admin row.
   * @param {string} email
   */
  async clickEditByEmail(email) {
    const editButtonSelector = `//div[contains(@class,"divTableRow")]//div[text()="${email}"]/following-sibling::div//i[contains(@class,"fa-pen")]`;
    const editButton = this.page.locator(editButtonSelector);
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
    const checkboxSelector = `//div[contains(@class,"divTableRow")]//div[text()="${email}"]/preceding-sibling::div//input[@type="checkbox"]`;
    const checkbox = this.page.locator(checkboxSelector);
    await checkbox.waitFor({ state: "visible", timeout: 15000 });
    await checkbox.click();
    console.log(`Selected checkbox for admin: ${email}`);
  }

  /**
   * Clicks the "Delete Selected" button visible after row checkboxes are selected.
   */
  async clickBulkRemoveBtn() {
    const bulkRemoveBtn = this.page.locator('button[title="Delete selected records"]');
    await bulkRemoveBtn.waitFor({ state: "visible", timeout: 10000 });
    await bulkRemoveBtn.click();
    console.log("Clicked Delete Selected button");
  }

  /**
   * Confirms the bulk-removal confirmation modal.
   * ModalConfirmation.razor renders the destructive primary button with
   * data-test-id="modal-confirmation-confirm-button" (note: the razor uses the
   * `data-test-id` spelling for this button, unlike its sibling Continue/Cancel
   * buttons which use `data-testid`).
   */
  async confirmBulkRemoval() {
    const confirmBtn = this.page.locator('[data-test-id="modal-confirmation-confirm-button"]');
    await confirmBtn.waitFor({ state: "visible", timeout: 10000 });
    await confirmBtn.click();
    console.log("Confirmed bulk removal");
  }

  /**
   * Selects multiple admin rows by email and bulk-removes them.
   * @param {string[]} emails
   */
  async bulkRemoveAdminsByEmail(emails) {
    for (const email of emails) {
      await this.selectRowCheckboxByEmail(email);
    }
    await this.clickBulkRemoveBtn();
    await this.confirmBulkRemoval();
    for (const email of emails) {
      await this.page.locator(`text=${email}`).waitFor({ state: "detached", timeout: 15000 });
      console.log(`Bulk removed admin: ${email}`);
    }
  }
}
