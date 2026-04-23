//@ts-check

/**
 * Represents the Help/Support dialog in the application.
 * Provides locators for help dialog elements and methods to interact with them.
 */
export class HelpDialog {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.helpLinkIcon = page.getByTestId("help-link-icon");
    this.helpLinkTitle = page.getByTestId("help-link-title");
    this.dialogContent = page.getByTestId("help-dialog-content");
    this.userGuideInfo = page.getByTestId("user-guide-info");
    this.concentrixInfo = page.getByTestId("support-info-concnetrix");
    this.concentrixLink = page.getByTestId("support-link-concnetrix");
    this.nonConcentrixInfo = page.getByTestId("support-info-non-concnetrix");
    this.nonConcentrixLink = page.getByTestId("support-link-non-concnetrix");
    this.closeBtn = page.locator("[role='dialog'] button:has(.sr-only)");
    this.versionText = page.locator('[data-testid="help-dialog-content"]').getByText(/Version\s+\S+/);
    this.buildMetadata = page.getByTestId("help-dialog-build-metadata");
    this.buildDateRow = page.getByTestId("help-dialog-build-date");
    this.commitRow = page.getByTestId("help-dialog-commit");
  }

  /**
   * Opens the help dialog by clicking the help icon in the header.
   */
  async open() {
    await this.helpLinkIcon.waitFor({ state: "visible", timeout: 10000 });
    await this.helpLinkIcon.click();
    await this.dialogContent.waitFor({ state: "visible", timeout: 10000 });
    console.log("Help dialog opened");
  }

  /**
   * Closes the help dialog by clicking the X button.
   */
  async close() {
    await this.closeBtn.click();
    await this.dialogContent.waitFor({ state: "hidden", timeout: 5000 });
    console.log("Help dialog closed");
  }

  /**
   * Returns the full text content of the help dialog.
   * @returns {Promise<string>} The dialog's inner text.
   */
  async getDialogText() {
    await this.dialogContent.waitFor({ state: "visible", timeout: 5000 });
    return await this.dialogContent.innerText();
  }

  /**
   * Returns the text of the Build date row (e.g. "Build: 2026-04-22 20:05 UTC").
   * @returns {Promise<string>}
   */
  async getBuildDateText() {
    await this.buildDateRow.waitFor({ state: "visible", timeout: 5000 });
    return (await this.buildDateRow.innerText()).trim();
  }

  /**
   * Returns the text of the Commit row (e.g. "Commit: b72e182").
   * @returns {Promise<string>}
   */
  async getCommitText() {
    await this.commitRow.waitFor({ state: "visible", timeout: 5000 });
    return (await this.commitRow.innerText()).trim();
  }

  /**
   * Returns true if the Commit row contains an anchor element (hyperlink).
   * The commit SHA is rendered as plain text — this should always be false.
   * @returns {Promise<boolean>}
   */
  async commitRowHasAnchor() {
    await this.commitRow.waitFor({ state: "visible", timeout: 5000 });
    return (await this.commitRow.locator("a").count()) > 0;
  }
}
