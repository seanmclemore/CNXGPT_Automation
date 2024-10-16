const { Locator } = require('@playwright/test');

/**
 * Represents the chat input section of the web application.
 * Provides methods to interact with elements within the input section.
 */
export class Prompt {
  constructor(page) {
    this.page = page;
    this.promptTextarea = page.locator('#prompt-textarea');
    this.responseLocator = page.locator('.mb-2.whitespace-pre-wrap');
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
    await this.promptTextarea.waitFor({ state: 'visible', timeout: 15000 });
    await this.promptTextarea.fill(text);
    await this.promptTextarea.press('Enter');
    await this.page.waitForLoadState('networkidle');
    console.log('Entered text into the textarea and pressed Enter.');
  }
}