/**
 * Represents the Bulk Upload Members modal in the Admin Center Teams page.
 * Handles the 3-step CSV upload flow:
 *   Step 1 — open modal and upload CSV
 *   Step 2 — CSV analysis (valid-users-button appears)
 *   Step 3 — Add Team Members button appears when eligible users are found
 */
export class BulkUploadComponent {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.setPage(page);
  }

  /**
   * Binds locators for the Bulk Upload modal.
   * @param {import('@playwright/test').Page} page
   */
  setPage(page) {
    this.page = page;
    this.bulkUploadButton = page.getByTestId("bulk-upload-members-button");
    this.browseButton = page.getByTestId("browse-csv-file-button");
    this.validUsersButton = page.getByTestId("valid-users-button");
    this.addTeamMembersButton = page.getByTestId("add-team-members-button");
    this.closeButton = page.getByTestId("modal-close-x-button");
  }

  /**
   * Opens the Bulk Upload Members modal.
   */
  async openModal() {
    await this.bulkUploadButton.waitFor({ state: "visible" });
    await this.bulkUploadButton.click();
    console.log("Opened Bulk Upload Members modal");
  }

  /**
   * Uploads a CSV file using the Browse button + Playwright file chooser intercept.
   *
   * Blazor Server's InputFile component uses JS interop to stream file data from
   * the browser to the server. Directly calling setInputFiles() on the hidden input
   * may not trigger Blazor's OnChange handler. Instead, we click the Browse button
   * (which calls triggerInputFileClick → element.click() in JS) and intercept the
   * resulting native file dialog via Playwright's filechooser event.
   *
   * @param {string} csvPath - Absolute path to the CSV file to upload
   */
  async uploadCSVFile(csvPath) {
    await this.browseButton.waitFor({ state: "visible" });
    const [fileChooser] = await Promise.all([this.page.waitForEvent("filechooser"), this.browseButton.click()]);
    await fileChooser.setFiles(csvPath);
    console.log(`Uploaded CSV file: ${csvPath}`);
  }

  /**
   * Waits for the CSV analysis to complete (Step 2 + DB lookups).
   *
   * valid-users-button only renders when StatButtonsActive = true, which is set
   * server-side after reading the CSV, querying all org users from MongoDB, and
   * comparing records. Budget 30s to cover slow DB responses on QA.
   */
  async waitForAnalysisStep() {
    await this.validUsersButton.waitFor({ state: "visible", timeout: 30000 });
    console.log("CSV analysis step is visible");
  }

  /**
   * Checks whether an "already a member" or duplicate indicator is visible.
   * This appears when the uploaded email belongs to an existing team member
   * (ValidUserEmailEligibleForTeam = 0 because the user is already on the team).
   *
   * @returns {Promise<boolean>}
   */
  async isAlreadyMemberErrorVisible() {
    return this.page
      .getByText(/already.*member|duplicate/i)
      .isVisible()
      .catch(() => false);
  }

  /**
   * Waits for the "Add Team Members" button (Step 3) to appear.
   * The button is shown only when ValidUserEmailFoundInDbUsers > 0,
   * ValidUserEmailEligibleForTeam > 0, and no duplicate emails are found.
   *
   * @returns {import('@playwright/test').Locator}
   */
  async waitForAddTeamMembersButton() {
    await this.addTeamMembersButton.waitFor({ state: "visible", timeout: 10000 });
    return this.addTeamMembersButton;
  }

  /**
   * Clicks the "Add Team Members" button to confirm the bulk upload.
   * The button carries Bootstrap's `data-bs-dismiss="modal"`, so the modal
   * closes client-side immediately on click while Blazor's AddTeamMembers()
   * handler runs asynchronously on the server.
   *
   * After clicking, callers should wait for a server-side completion signal
   * (e.g. a member row appearing in the team detail table) before navigating away.
   */
  async clickAddTeamMembers() {
    await this.waitForAddTeamMembersButton();
    await this.addTeamMembersButton.click();
    console.log("Clicked Add Team Members button — modal auto-closes");
  }

  /**
   * Closes the Bulk Upload modal if it is currently visible.
   */
  async closeModal() {
    if (await this.closeButton.isVisible()) {
      await this.closeButton.click();
      console.log("Closed Bulk Upload modal");
    }
  }
}
