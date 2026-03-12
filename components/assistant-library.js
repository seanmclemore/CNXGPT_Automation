/**
 * Represents the Assistant library section of the web application.
 * Provides methods to interact with elements within the library.
 */

export class AssistantLibrary {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
  }

  /**
   * This method would select provided assistant from the assistant library.
   * @param assistantName - assistantName
   */
  async selectAssistantFromLibrary(assistantName) {
    await this.page.waitForLoadState("domcontentloaded");
    const assistantLibraryBtn = this.page.getByTestId("home-button").first();
    await assistantLibraryBtn.waitFor({ state: "visible" });
    await assistantLibraryBtn.click();
    await this.page
      .locator("div.flex.w-full.justify-between.self-start section h3", {
        hasText: assistantName,
      })
      .nth(0)
      .click();
  }

  async editAssistant(assistantName) {
    console.log("Edit the assistant");
    await this.page.getByTestId("search-bar-input").waitFor();
    await this.page.getByTestId("search-bar-input").fill(assistantName);
    await this.page.waitForTimeout(2000);
    await this.page.locator('button[id*="headlessui-menu-button-"]').nth(1).waitFor({ state: "visible" });
    await this.page.locator('button[id*="headlessui-menu-button-"]').nth(1).click();
    await this.page.waitForTimeout(1000);
    await this.page.getByRole("menuitem", { name: "Edit" }).waitFor({ state: "visible" });
    await this.page.getByRole("menuitem", { name: "Edit" }).click();
    console.log("Edit assistant form is opened");
  }

  async searchAssistant(assistantName) {
    console.log("Searching assistant");

    const searchInput = this.page.getByTestId("search-bar-input");
    await searchInput.waitFor({ state: "visible" });
    await searchInput.fill(assistantName);

    console.log("Found assistant");
  }
  /**
   * This method will delete the private assistant
   * @param {string} assistantName - assistant name
   */
  async deleteAssistant(assistantName) {
    this.page.reload();
    await this.page.waitForLoadState("domcontentloaded");
    const homeBtn = this.page.getByTestId("home-button");
    await homeBtn.click();

    await this.searchAssistant(assistantName);
    await this.page.waitForTimeout(2000);
    console.log("clicking on the 3 dots card");
    await this.page.getByTestId("assistant-card-menu-button").click();
    console.log("clicked on the 3 dots card");
    await this.page.getByTestId("delete-assistant-button").click();
    await this.page.getByTestId("selection-dialog-close").click();
    console.log("deleted assistant: " + assistantName);
  }

  /**
   * Navigates to the assistant library by clicking the home button.
   */
  async navigateToLibrary() {
    const homeBtn = this.page.getByTestId("home-button").first();
    await homeBtn.click();
    await this.page.getByTestId("search-bar-input").waitFor({ state: "visible", timeout: 10000 });
  }

  async expandAssistantBuilderIfCollapsed() {
    const builderToggle = this.page.locator('div[data-state="closed"] button[data-testid="assistant-builder-button"]');
    const isCollapsed = await builderToggle.isVisible();

    if (isCollapsed) {
      console.log("Assistant builder section is closed, opening it now...");
      await builderToggle.click();
      console.log("Assistant builder section is now open.");
    } else {
      console.log("Assistant builder section is already open.");
    }
  }
}
