const { Locator } = require('@playwright/test');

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

  async waitForResponseAndVerify(expectedText) {
    await this.page.waitForLoadState('networkidle');
    await this.responseLocator.waitFor({ state: 'visible', timeout: 30000 });
    await this.responseLocator.evaluate((el) => el.textContent.includes(expectedText));
  }
}