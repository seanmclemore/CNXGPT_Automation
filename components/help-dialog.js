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
}
