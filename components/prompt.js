/**
 * Represents the chat input section of the web application.
 * Provides methods to interact with elements within the input section.
 */
import { verifyElementPresence } from "../utils/actions";

export class Prompt {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.promptTextarea = page.locator("#prompt-textarea");
    this.responseLocator = page.locator(".mb-2.whitespace-pre-wrap");
  }

  /**
   * Enters text into a visible textarea and submits it by pressing "Enter".
   *
   * This method waits for the textarea to become visible within a 15-second timeout,
   * fills it with the provided text, and then simulates pressing the "Enter" key to submit.
   *
   * A log message confirms the action upon completion.
   *
   * @async
   * @param {string} text - The text to be entered into the textarea.
   */
  async enterTextInTextarea(text) {
    await this.promptTextarea.waitFor({ state: "visible", timeout: 15000 });
    await this.promptTextarea.fill(text);
    await this.promptTextarea.press("Enter");
    await this.page.waitForLoadState("networkidle");
    console.log("Entered text into the textarea and pressed Enter.");
  }

  /**
   * Searches for an element containing the specified text within a specific class and waits for it to be visible.
   * If the element is found and visible within the given timeout, returns `true`; otherwise, logs an error and returns `false`.
   *
   * @param {string} searchText - The text to search for within the element's content.
   * @returns {Promise<boolean>} - A Promise that resolves to `true` if the element with the specified text is found and visible, otherwise `false`.
   *
   * @throws {Error} - If an error occurs while waiting for the element to be visible, an error message is logged.
   *
   * @author Sean McLemore
   */
  async findAssistantNameWithText(searchText) {
    const locator = this.page
      .locator("div.text-center.text-2xl.font-medium.dark\\:text-white")
      .filter({ hasText: searchText });
    return await verifyElementPresence(locator, 5000);
  }
}
