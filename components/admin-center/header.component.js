import { expect } from "@playwright/test";

/**
 * Represents the Header component in Admin Center.
 * Includes language selection dropdown and related helpers.
 */
export class HeaderComponent {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.setPage(page);
  }

  /**
   * Binds Playwright locators for the Header component.
   *
   * @param {import('@playwright/test').Page} page
   */
  setPage(page) {
    this.page = page;

    // Language dropdown in header
    this.languageSelect = page.locator("select.form-select.form-select-sm");
  }

  /**
   * Selects a language in the header language dropdown.
   *
   * @param {string} languageValue Option value, e.g. "en-us", "es-es", "fr-fr", "de-de"
   */
  async selectLanguage(languageValue) {
    try {
      await this.languageSelect.waitFor({ state: "visible" });
      // Skip if already the target language — Blazor won't reload, nothing to wait for.
      const currentValue = await this.languageSelect.inputValue();
      if (currentValue === languageValue) {
        console.log(`Language already set to: ${languageValue}`);
        return;
      }

      await this.languageSelect.selectOption({ value: languageValue });

      // Blazor persists non-default languages by writing a cookie then calling
      // NavigationManager.NavigateTo(url, forceLoad:true), which fully unloads
      // the DOM — the select becomes detached. Reverting to English (the default)
      // likely just clears the cookie without a force-reload (soft change path).
      // Try detach first; if the element stays visible, fall back to polling the value.
      const detached = await this.languageSelect
        .waitFor({ state: "detached", timeout: 8000 })
        .then(() => true)
        .catch(() => false);

      if (detached) {
        await this.languageSelect.waitFor({ state: "visible", timeout: 20000 });
      } else {
        await expect.poll(async () => this.languageSelect.inputValue(), { timeout: 15000 }).toBe(languageValue);
      }
      console.log(`Language selected: ${languageValue}`);
    } catch (error) {
      console.error(`Error selecting language "${languageValue}":`, error);
      throw error;
    }
  }

  /**
   * Returns all option values available in the language dropdown.
   * @returns {Promise<string[]>} e.g. ["en-us", "es-es", "pt-br", ...]
   */
  async getAllLanguageOptions() {
    await this.languageSelect.waitFor({ state: "visible" });
    return await this.languageSelect.locator("option").evaluateAll((options) => options.map((o) => o.value));
  }

  /**
   * Returns the total number of language options in the dropdown.
   * @returns {Promise<number>}
   */
  async getLanguageOptionCount() {
    await this.languageSelect.waitFor({ state: "visible" });
    return await this.languageSelect.locator("option").count();
  }

  /**
   * Polls the language dropdown until it shows the expected value.
   * Useful after page reload when Blazor may take a moment to re-apply a persisted language cookie.
   *
   * @param {string} expectedValue - The language value to wait for, e.g. "pt-br"
   * @param {number} timeout - Maximum wait time in ms (default 15000)
   * @returns {Promise<string>} The resolved language value
   */
  async waitForSelectedLanguage(expectedValue, timeout = 30000) {
    await this.languageSelect.waitFor({ state: "visible" });
    await expect(this.languageSelect).toHaveValue(expectedValue, { timeout });
    const value = await this.languageSelect.inputValue();
    console.log(`Language settled to: ${value}`);
    return value;
  }

  /**
   * Returns the currently selected language value from the dropdown.
   *
   * @returns {Promise<string>} Option value, e.g. "en-us"
   */
  async getSelectedLanguage() {
    console.log("getSelectedLanguage:");
    try {
      await this.languageSelect.waitFor({ state: "visible" });
      const selectedValue = await this.languageSelect.inputValue();
      console.log(`Current selected language: ${selectedValue}`);
      return selectedValue;
    } catch (error) {
      console.error("Error getting selected language:", error);
      throw error;
    }
  }
}
