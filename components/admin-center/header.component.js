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
      await this.languageSelect.selectOption({ value: languageValue });
      console.log(`Language selected: ${languageValue}`);
    } catch (error) {
      console.error(`Error selecting language "${languageValue}":`, error);
      throw error;
    }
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
      await this.languageSelect.waitFor({ state: "attached" });
      const selectedValue = await this.languageSelect.inputValue();
      console.log(`Current selected language: ${selectedValue}`);
      return selectedValue;
    } catch (error) {
      console.error("Error getting selected language:", error);
      throw error;
    }
  }
}
