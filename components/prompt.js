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
    this.sendBtn = page.getByTestId("send-button");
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
    console.log("Entered text into the textarea and pressed Enter.");
  }

  /**
   * Fills the textarea and clicks the send button (more reliable than Enter for long/multi-round messages).
   * Waits for the send button to become enabled after filling before clicking.
   * @param {string} text - The text to send.
   */
  async fillAndClickSend(text) {
    await this.promptTextarea.waitFor({ state: "visible", timeout: 30000 });
    await this.promptTextarea.fill(text);

    // Poll until send button is enabled (text filled + not submitting)
    for (let attempt = 0; attempt < 60; attempt++) {
      const isDisabled = await this.sendBtn.isDisabled().catch(() => true);
      if (!isDisabled) {
        break;
      }
      await this.page.waitForTimeout(500);
    }
    await this.sendBtn.click();
    console.log("Filled textarea and clicked send button.");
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
  /**
   * Sends a message and intercepts the outgoing /chat API request.
   * Returns the parsed JSON body of the intercepted POST request.
   * @param {string} text - The message to send.
   * @param {string} [endpoint="/api/assistants/v2/chat"] - The API endpoint to intercept.
   * @returns {Promise<Object>} The parsed request body JSON.
   */
  async sendAndInterceptChatRequest(text, endpoint = "/api/assistants/v2/chat") {
    const requestPromise = this.page.waitForRequest((req) => req.url().includes(endpoint) && req.method() === "POST");
    await this.enterTextInTextarea(text);
    const request = await requestPromise;
    console.log(`Intercepted POST to ${endpoint}`);
    return request.postDataJSON();
  }

  async findAssistantNameWithText(searchText) {
    const locator = this.page
      .locator("div.text-center.text-2xl.font-medium.dark\\:text-white")
      .filter({ hasText: searchText });
    return await verifyElementPresence(locator, 5000);
  }
}
