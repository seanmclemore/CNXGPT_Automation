import config from "../../playwright.config.js";

const { voiceworxURL } = config.use;
export class VoiceworxNavigationBar {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.customAppspageTitle = page.locator("h3", { hasText: "Custom Apps List" });
    this.addNewAssistantBtn = page.getByRole("button", { name: "Add a New Assistant" });
  }

  /**
   * Navigates to the Voiceworx custom apps page and waits for the page title to be visible.
   *
   * @async
   *
   * @example
   * // Example usage:
   * await navigateToCustomAppsPageUrl();
   */
  async navigateToCustomAppsPageUrl() {
    console.log("navigate to voiceworx custom apps page...");
    await this.page.goto(`${voiceworxURL}/custombot`);
    await this.customAppspageTitle.waitFor({ state: "visible" });
    console.log("navigated to voiceworx custom apps page.");
  }
}
