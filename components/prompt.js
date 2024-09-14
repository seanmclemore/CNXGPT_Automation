import { expect } from '@playwright/test';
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

  async enterTextInTextarea(text) {
    await this.promptTextarea.waitFor({ state: 'visible', timeout: 15000 });
    await this.promptTextarea.fill(text);
    await this.promptTextarea.press('Enter');
  }

  async waitForResponseAndVerify(text) {
    await this.page.waitForLoadState('networkidle');
    await expect(this.responseLocator).toHaveText('Hello! How can I assist you today?', { timeout: 30000 });
  }
}