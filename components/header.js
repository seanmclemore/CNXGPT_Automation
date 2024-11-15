/**
 * Represents the header section of the web application.
 * Provides methods to interact with elements within the header.
 */
export class Header {
  constructor(page) {
    this.page = page;
    this.comboboxButton = page.getByRole("combobox", { name: "assistant" });
    this.presetBtn = page.locator("#shadcn-button");
    this.savePresetBtn = page.locator("button", { hasText: "Save As Preset" });
    this.presetName = page.locator("#chatGpt");
    this.saveBtn = page.getByRole("button", { name: "Save", exact: true });
    this.presetClearBtn = page.locator("label", { hasText: "Clear" });
    this.presetListBtn = page.locator("button#presets-button");
    this.presetClearConfirmBtn = page.locator("button", { hasText: "Clear" });
    this.presetDeleteMsg = page
      .locator(".flex.h-full.grow.items-center.justify-end.gap-2.text-gray-600.dark\\:text-gray-300")
      .filter({
        hasText: "No presets yet, use the settings button to create one",
      });
    this.editPresetBtn = page
      .locator(
        "button.m-0.h-full.rounded-md.p-2.text-gray-400.hover\\:text-gray-700.dark\\:bg-gray-600.dark\\:text-gray-400.dark\\:hover\\:text-gray-200.sm\\:invisible.sm\\:group-hover\\:visible"
      )
      .first();
    this.assistantsDialog = page.getByRole("dialog", { name: "assistants" });
    this.editBtn = page.getByRole("dialog").getByRole("button").nth(1);
    this.defaultPresetBtn = page.getByRole("dialog").getByRole("button").nth(0);
    this.presetFirstOption = page.locator("div.flex.grow.items-center.justify-between.gap-2").first();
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
   * @param {string} assistantName - The name of the assistant to be selected.
   */
  async selectAssistant(assistantName) {
    await this.page.waitForLoadState("domcontentloaded");
    await this.comboboxButton.waitFor({ state: "visible" });
    await this.page.waitForLoadState("networkidle");
    await this.comboboxButton.click();
    console.log("Clicked the assistant combobox button.");

    // Wait for the input field to become visible after clicking
    await this.assistantsDialog.waitFor({ state: "visible" });
    const inputLocator = this.assistantsDialog.locator('input[role="combobox"]');
    await inputLocator.waitFor({ state: "visible" });

    // Clear any previous input if necessary
    await inputLocator.fill(""); // Optional
    await inputLocator.fill(assistantName);
    console.log("Entered text into the assistant input.");

    const assistantLocator = this.page.getByLabel(assistantName).getByText(assistantName);
    await assistantLocator.waitFor({ state: "visible" });
    await assistantLocator.click();
    console.log("Selected assistant: " + assistantName);
  }

  /**
   * Saves a preset with a specified name and waits for the success message to appear.
   * @param presetName - The name of the preset to save.
   * @author Sean McLemore
   */
  async savePreset(presetName) {
    await this.waitAndClick(this.presetBtn);
    await this.waitAndClick(this.savePresetBtn);
    await this.typeInField(this.presetName, presetName);
    await this.saveBtn.click();
    return this.waitForText(this.page, presetName);
  }

  /**
   * Deletes the preset after confirming the action.
   * @author Sean McLemore
   */
  async deletePreset() {
    await this.waitAndClick(this.presetListBtn);
    await this.waitAndClick(this.presetClearBtn);
    await this.waitAndClick(this.presetClearConfirmBtn);
    await this.presetDeleteMsg.waitFor({ state: "visible" });
  }

  /**
   * Edits the name of an existing preset and waits for the success message to appear.
   * @param presetName - The current name of the preset to edit.
   * @param editName - The new name to set for the preset.
   * @author Sean McLemore
   */
  async editPreset(presetName, editName) {
    const locator = this.page.locator(`text="\`${presetName}\` Saved!"`);
    await locator.waitFor({ state: "hidden" });

    const textToFind = new RegExp(`"${editName}" Saved!|Saved!`, "i");
    await this.presetListBtn.click();
    await this.presetFirstOption.hover();
    await this.waitAndClick(this.editBtn);

    const inputField = await this.page.getByPlaceholder("Set a custom name, in case");
    await this.typeInField(inputField, editName);
    await this.page.waitForTimeout(1000); // This is still a workaround, None of the waits worked.
    await this.page.getByRole("button", { name: "Save" }).click();

    const div = this.page.locator("div.whitespace-pre-wrap.text-left", { hasText: textToFind });
    await div.waitFor({ state: "visible" });
  }

  /**
   * Selects a preset as the default by clicking the appropriate button.
   * @param presetName - The name of the preset to set as default.
   * @author Sean McLemore
   */
  async selectDefaultPreset(presetName) {
    const locator = this.page.locator(`text="\`${presetName}\` Saved!"`);
    await locator.waitFor({ state: "hidden" });

    await this.waitAndClick(this.presetListBtn);
    await this.presetFirstOption.hover();
    await this.waitAndClick(this.defaultPresetBtn);

    const div = this.page.locator("div.whitespace-pre-wrap.text-left", { hasText: "default" });
    await div.waitFor({ state: "visible" });
  }

  /**
   * Helper function to wait for an element to be visible and then click it.
   * @param locator - The locator of the element to wait for and click.
   * @author Sean McLemore
   */
  async waitAndClick(locator) {
    await locator.waitFor({ state: "visible" });
    await locator.click();
  }

  /**
   * Helper function to clear an input field and type a new text value.
   * @param locator - The locator of the input field.
   * @param text - The text to type into the input field.
   * @author Sean McLemore
   */
  async typeInField(locator, text) {
    await locator.clear();
    await locator.type(text);
  }

  /**
   * Helper function to wait for a specific text to appear in an element.
   * @param locator - The locator of the element to check for the text.
   * @param text - The text to wait for.
   * @returns {boolean} - Returns true if the element with the given text is visible, otherwise false.
   * @author Sean McLemore
   */
  async waitForText(locator, text) {
    const span = locator.locator(`text="\`${text}\` Saved!"`);
    await span.waitFor({ state: "visible" });
    return await span.isVisible({ timeout: 5000 });
  }
}
