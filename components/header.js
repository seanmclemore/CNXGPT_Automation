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

  async savePreset(presetName) {
    await this.presetBtn.waitFor({ state: "visible" });
    await this.presetBtn.click();
    await this.savePresetBtn.waitFor({ state: "visible" });
    await this.savePresetBtn.click();
    await this.presetName.clear();
    await this.presetName.type(presetName);
    await this.saveBtn.click();
    const span = this.page.locator(`text="\`${presetName}\` Saved!"`);
    await span.waitFor({ state: "visible" });
    return await span.isVisible({ timeout: 5000 });
  }

  async deletePreset() {
    await this.presetListBtn.waitFor({ state: "visible" });
    await this.presetListBtn.click();
    await this.presetClearBtn.waitFor({ state: "visible" });
    await this.presetClearBtn.click();
    await this.presetClearConfirmBtn.waitFor({ state: "visible" });
    await this.presetClearConfirmBtn.click();
    await this.presetDeleteMsg.waitFor({ state: "visible" });
  }

  async editPreset(presetName, editName) {
    const locator = this.page.locator(`text="\`${presetName}\` Saved!"`);
    await locator.waitFor({ state: "hidden" });

    const textToFind = new RegExp(`"${editName}" Saved!|Saved!`, "i");
    await this.presetListBtn.click();
    await this.presetFirstOption.hover();

    await this.editBtn.click();
    await this.page.getByPlaceholder("Set a custom name, in case").clear();
    await this.page.getByPlaceholder("Set a custom name, in case").type(editName);
    await this.page.waitForTimeout(1000); // None of the wait states worked, if this is removed after clicking on save it will show the wrong message.
    await this.page.getByRole("button", { name: "Save" }).click();
    const div = this.page.locator("div.whitespace-pre-wrap.text-left", {
      hasText: textToFind,
    });
    await div.waitFor({ state: "visible" });
  }

  async selectDefaultPreset(presetName) {
    const locator = this.page.locator(`text="\`${presetName}\` Saved!"`);
    await locator.waitFor({ state: "hidden" });

    await this.presetListBtn.click();
    await this.presetFirstOption.hover();

    await this.defaultPresetBtn.click();
    const div = this.page.locator("div.whitespace-pre-wrap.text-left", {
      hasText: "default",
    });
    await div.waitFor({ state: "visible" });
  }
}
