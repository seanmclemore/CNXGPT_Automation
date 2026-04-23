/**
 * Represents the header section of the web application.
 * Provides methods to interact with elements within the header.
 */
import { validateAlertMessage } from "../utils/e-alerts-helper";
import { verifyElementPresence } from "../utils/actions";
export class Header {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.comboboxButton = page.getByRole("combobox", { name: "assistant" });
    this.presetBtn = page.getByTestId("options-button");
    this.preseClearAlltBtn = page.getByTestId("presets-clear-all");
    this.savePresetBtn = page.locator("button", { hasText: "Save As Preset" });
    this.presetName = page.locator("#chatGpt");
    this.saveBtn = page.getByRole("button", { name: "Save", exact: true });
    this.presetClearBtn = page.locator("label", { hasText: "Clear" });
    this.presetListBtn = page.locator("button#presets-button");
    this.presetClearConfirmBtn = page.locator("button", { hasText: "Clear" });
    this.presetDeleteMsg = page.getByRole("menuitem").last();
    this.assistantsDialog = page.getByRole("dialog", { name: "assistants" });
    this.editBtn = page.getByRole("dialog").getByRole("button").nth(1);
    this.defaultPresetBtn = page.getByRole("dialog").getByRole("button").nth(0);
    this.presetFirstOption = page.locator("div[type=button] div[role=menuitem]").first();
    this.exportShareBtn = page.locator("#export-share");
    this.exportBtn = page.getByRole("button", { name: "Export" });
    this.createAssistantBtn = page.getByRole("button", { name: "Create Assistant", exact: true });
    this.tokenIndicator = page.getByTestId("token-indicator");
    // Buttons that move into the header when the left nav is minimized (navVisible=false)
    this.homeButton = page.getByTestId("header").getByTestId("home-button");
    this.newConversationButton = page.getByTestId("header").getByTestId("new-conversation-button");
    // Chat model dropdown (IXHS-7637 — runtime model switching)
    this.chatModelDropdown = page.getByTestId("chat-model-dropdown");
    this.chatModelDropdownButton = page.getByTestId("chat-model-dropdown").getByTestId("select-dropdown-button");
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

    const assistantLocator = this.page.getByLabel(assistantName).getByText(assistantName).first();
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
    return await validateAlertMessage(this.page, "Saved!");
  }

  /**
   * Deletes the preset after confirming the action.
   * @author Sean McLemore
   */
  async deletePreset() {
    const locator = this.page.getByTestId("new-conversation-button");
    await this.waitAndClick(locator);
    await this.waitAndClick(this.presetListBtn);
    await this.waitAndClick(this.presetClearBtn);
    await this.waitAndClick(this.presetClearConfirmBtn);
    await this.presetDeleteMsg.waitFor({ state: "visible" });
  }

  async clearAllPreset() {
    console.log("Opening preset menu...");
    const newChatBtn = this.page.getByTestId("new-conversation-button");
    await newChatBtn.waitFor({ state: "visible" });
    await newChatBtn.click();

    console.log("Opening preset list...");
    await this.presetListBtn.waitFor({ state: "visible" });
    await this.presetListBtn.click();

    console.log("Clicking Clear All...");
    await this.preseClearAlltBtn.waitFor({ state: "visible" });
    await this.preseClearAlltBtn.click();

    console.log("Confirming deletion...");
    await this.presetClearConfirmBtn.waitFor({ state: "visible" });
    await this.presetClearConfirmBtn.click();

    console.log("Preset confirmation successful, closing modal...");
    await this.page.keyboard.press("Escape");
    await this.page.waitForTimeout(500);
    console.log("All presets cleared");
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

    await validateAlertMessage(this.page, textToFind);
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

    await validateAlertMessage(this.page, "default");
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
   * Verifies if the star icon (new chat button) is visible on the page.
   * This method locates the element by its test ID and checks its presence.
   *
   * @async
   * @function verifyStarIconIsVisible
   * @returns {Promise<boolean>} Resolves to `true` if the element is present, `false` otherwise.
   * @throws {Error} If an error occurs while trying to verify the element's presence.
   *
   * @author Sean McLemore
   */
  async verifyStarIconIsVisible() {
    const locator = this.page.getByTestId("new-conversation-button");
    return await verifyElementPresence(locator);
  }

  async setTonePreset(presetName, assistantName, instructions) {
    // Delete existing preset if any
    try {
      await this.clearAllPreset();
      console.log("Existing preset cleared.");
    } catch {
      console.log("No existing preset to delete.");
    }

    // Open the Save Preset modal
    await this.presetBtn.waitFor({ state: "visible" });
    await this.presetBtn.waitFor({ state: "attached" });
    await this.presetBtn.click();

    // Select assistant
    await this.selectAssistantInPreset(assistantName);

    // Set instructions if provided
    if (instructions) {
      await this.setPresetInstructions(instructions);
    }

    // Save preset
    await this.waitAndClick(this.savePresetBtn);
    await this.typeInField(this.presetName, presetName);
    await this.waitAndClick(this.saveBtn);

    await validateAlertMessage(this.page, "Saved!");
    console.log(`Preset '${presetName}' saved with assistant '${assistantName}', instructions: '${instructions}'`);
  }

  /** Helper method to select assistant in preset modal */
  async selectAssistantInPreset(assistantName) {
    const dropdown = this.page.locator('[data-testid="select-dropdown-button"]');
    await dropdown.waitFor({ state: "visible" });
    await dropdown.click();

    const input = this.page.locator('input[placeholder="Search model by name"]');
    await input.waitFor({ state: "visible" });
    await input.fill(assistantName);

    const result = this.page.locator(`li:has-text("${assistantName}")`).first();
    await result.waitFor({ state: "visible" });
    await result.click();

    console.log(`Selected assistant: ${assistantName}`);
    // Press Escape to close dropdown and focus on instructions
    await this.page.keyboard.press("Escape");
  }

  /** Helper method to set instructions */
  async setPresetInstructions(instructions) {
    const field = this.page.locator("#promptPrefix");
    await field.waitFor({ state: "visible" });
    await field.fill(instructions);
    console.log(`Instructions set: ${instructions}`);
  }

  async getTokenValue() {
    const valueText = await this.tokenIndicator.innerText();
    return parseInt(valueText.replace("%", "").trim(), 10);
  }

  /**
   * Checks whether the chat model dropdown is visible.
   * @param {number} [timeout=5000] - Timeout in milliseconds
   * @returns {Promise<boolean>} True if visible
   */
  async isChatModelDropdownVisible(timeout = 5000) {
    return await this.chatModelDropdown
      .waitFor({ state: "visible", timeout })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Gets the currently selected model label from the chat model dropdown.
   * @returns {Promise<string>} The selected model label
   */
  async getSelectedModelInChat() {
    await this.chatModelDropdownButton.waitFor({ state: "visible" });
    return (await this.chatModelDropdownButton.locator("span.text-xs").innerText()).trim();
  }

  /**
   * Opens the chat model dropdown and selects a model by its value/id.
   * @param {string} modelValue - The value/id of the model (e.g., "gpt-4o")
   */
  async switchModelInChat(modelValue) {
    await this.chatModelDropdownButton.waitFor({ state: "visible" });
    await this.chatModelDropdownButton.click();
    const option = this.page.getByTestId(`model-option-${modelValue}`);
    await option.waitFor({ state: "visible" });
    await option.click();
    console.log(`Switched chat model to: ${modelValue}`);
  }

  /**
   * Opens the chat model dropdown and selects a model by its display label.
   * Uses force-click to handle dropdown animation/re-render instability.
   * @param {string} label - The visible label of the model (e.g., "Claude Haiku 4.5")
   */
  async switchModelInChatByLabel(label) {
    await this.chatModelDropdownButton.waitFor({ state: "visible" });
    await this.chatModelDropdownButton.click();

    const option = this.page.locator('[data-testid^="model-option-"]').filter({ hasText: label }).first();
    await option.waitFor({ state: "visible", timeout: 5000 });
    await option.click({ force: true });
    console.log(`Switched chat model to: ${label}`);
  }

  /**
   * Opens the chat model dropdown and returns all available model option labels.
   * @returns {Promise<string[]>} Sorted list of available model labels
   */
  async getAvailableModelsInChat() {
    await this.chatModelDropdownButton.waitFor({ state: "visible" });
    await this.chatModelDropdownButton.click();

    const options = this.page.locator('[data-testid^="model-option-"]');
    await options.first().waitFor({ state: "visible", timeout: 5000 });

    const count = await options.count();
    const models = [];
    for (let i = 0; i < count; i++) {
      const label = (await options.nth(i).innerText()).split("\n")[0].trim();
      models.push(label);
    }

    // Close dropdown by clicking the trigger again
    await this.chatModelDropdownButton.click();
    return models.sort();
  }

  /**
   * Opens the chat model dropdown and returns model option labels in their display order.
   * Unlike getAvailableModelsInChat(), this preserves the original render order.
   * @returns {Promise<string[]>} Ordered list of available model labels
   */
  async getAvailableModelsInChatOrdered() {
    await this.chatModelDropdownButton.waitFor({ state: "visible" });
    await this.chatModelDropdownButton.click();

    const options = this.page.locator('[data-testid^="model-option-"]');
    await options.first().waitFor({ state: "visible", timeout: 5000 });

    const count = await options.count();
    const models = [];
    for (let i = 0; i < count; i++) {
      const option = options.nth(i);
      const isDisabled = await option.isDisabled();
      if (isDisabled) {
        continue;
      }
      const label = (await option.innerText()).split("\n")[0].trim();
      models.push(label);
    }

    await this.chatModelDropdownButton.click();
    return models;
  }

  /**
   * Opens the chat model dropdown and returns labels of model options that carry
   * a "Recommended" annotation badge.
   * @returns {Promise<string[]>} Labels of recommended models in display order
   */
  async getRecommendedModelsInChat() {
    await this.chatModelDropdownButton.waitFor({ state: "visible" });
    await this.chatModelDropdownButton.click();

    const options = this.page.locator('[data-testid^="model-option-"]');
    await options.first().waitFor({ state: "visible", timeout: 5000 });

    const count = await options.count();
    const recommended = [];
    for (let i = 0; i < count; i++) {
      const badge = options.nth(i).locator('[data-testid^="recommended-badge-"]');
      const hasRecommended = await badge.isVisible().catch(() => false);
      if (hasRecommended) {
        const label = (await options.nth(i).innerText()).split("\n")[0].trim();
        recommended.push(label);
      }
    }

    await this.chatModelDropdownButton.click();
    return recommended;
  }

  /**
   * Opens the chat model dropdown and returns the visible text of the "Recommended"
   * badge on the given model option. Returns null if the badge is not present.
   * @param {string} modelLabel - The display name of the model to inspect
   * @returns {Promise<string|null>} Badge text, or null
   */
  async getRecommendedBadgeTextForModel(modelLabel) {
    await this.chatModelDropdownButton.waitFor({ state: "visible" });
    await this.chatModelDropdownButton.click();

    try {
      const option = this.page.locator('[data-testid^="model-option-"]').filter({ hasText: modelLabel }).first();
      await option.waitFor({ state: "visible", timeout: 5000 });

      const badge = option.locator('[data-testid^="recommended-badge-"]');
      const text = await badge.innerText().catch(() => null);
      return text ? text.trim() : null;
    } finally {
      await this.chatModelDropdownButton.click();
    }
  }
}
