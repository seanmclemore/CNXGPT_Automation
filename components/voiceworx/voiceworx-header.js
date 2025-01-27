/**
 * Represents the header section of the voiceworx web application.
 * Provides methods to interact with elements within the header.
 * @author Sean Mclemore
 */
export class VoiceworxHeader {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.assistantsTitle = page.locator("h2", { hasText: "My Assistants" });
    this.addNewAssistantBtn = page.getByRole("button", { name: "Add a New Assistant" });
  }

  /**
   * Selects an assistant by its name from a combobox.
   *
   * This method performs the following actions:
   * 1. Clicks the combobox button to open the assistant selection dropdown.
   * 2. Fills the assistant's name into the input field.
   * 3. Selects the assistant by finding and clicking the corresponding label and text.
   *
   * Log messages are provided at each step for tracking actions.
   *
   * @async
   */
  async verifyHeader() {
    return await this.assistantsTitle.isVisible();
  }
}
