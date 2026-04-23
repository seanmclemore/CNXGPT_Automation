/**
 * Represents the right sidebar section of the web application.
 * Provides methods to interact with elements within the sidebar.
 */
import { validateAlertMessage } from "../utils/e-alerts-helper";
import { AssistantLibrary } from "./assistant-library";
const { Header } = require("../components/header");

export class RightSideMenu {
  constructor(page) {
    this.page = page;
    this.header = new Header(this.page);
    this.assistantLibrary = new AssistantLibrary(this.page);
    this.setPage(this.page);
  }

  setPage(page) {
    this.page = page;
    this.header.setPage(this.page);
    this.assistantBuilderBtn = page.locator("#assistant-builder-button");
    this.assistantListBtn = page.locator('[data-testid="select-dropdown-button"]').first();
    this.assistantName = page.locator("#name");
    this.assistantDescription = page.locator("#description");
    this.assistantInstructions = page.locator("#instructions");
    this.listbox = page.locator('ul[role="listbox"]');
    this.categoryListBtn = page.getByTestId("assistant-category-select").getByTestId("select-dropdown-button");
    this.sharedWithListBtn = page.getByTestId("assistant-shared-with-select").getByTestId("select-dropdown-button");
    this.createBtn = page.getByRole("button", { name: "Create", exact: true });
    this.deleteButton = page.getByRole("menuitem", {
      name: "Delete Assistant",
    });
    this.createAssistantBtn = page
      .locator(".ml-4.flex.h-6.items-center.gap-1.text-lg.text-gray-800.dark\\:text-gray-100")
      .filter({ hasText: "Create Assistant" });
    this.fileUploadCodeInterpreterBtn = page.locator('button#code-interpreter-upload-button input[type="file"]');
    this.fileSearchuploadBtn = page.locator('button#vector-stores-upload-button input[type="file"]');
    this.saveBtn = page.locator("#create-save-button");
    this.openSidebarBtn = page.locator('div.transition-transform button[data-state="closed"]').nth(1);
    this.sideNavState = page.locator('div.sidenav [data-collapsed="true"]');
    this.alertMsg = page.getByRole("alert");
    this.uploadToastMsg = page.locator("div.whitespace-pre-wrap.text-left");
    this.fileManagerBtn = page.locator("#files-manager-button");
    // File manager panel content area — scopes lookups to avoid matching elsewhere on page
    this.fileManagerPanel = page.locator("#files-manager-button ~ div, [data-testid='files-manager-content']");
    this.searchAssistantInput = page.getByTestId("search-bar-input");
    this.threeDotMenuBtn = page.locator(
      "//div[@class='flex items-center justify-end gap-2']//button[@aria-haspopup='dialog']"
    );
    this.assistantConfirmationAcceptBtn = page.getByTestId("shared-with-modal-accept-button");
    // Avatar upload elements
    this.avatarBtn = page.getByTestId("assistant-avatar-button");
    this.avatarMenuItem = page.getByTestId("avatar-menuitem");
    this.avatarFileInput = page.getByTestId("avatar-menu-input");
    this.avatarImage = page.getByTestId("assistant-avatar-image");
    // Tool / capabilities elements
    this.capabilitiesForm = page.getByTestId("capabilities-form");
    this.codeInterpreterLabel = page.getByTestId("code-interpreter-label");
    this.fileSearchLabel = page.getByTestId("file-search-label");
    // Create form field locators (testid-based)
    this.nameInput = page.getByTestId("assistant-name-input");
    this.descriptionInput = page.getByTestId("assistant-description-input");
    this.instructionsTextarea = page.getByTestId("assistant-instructions-textarea");
    this.categorySelect = page.getByTestId("assistant-category-select");
    this.sharedWithSelect = page.getByTestId("assistant-shared-with-select");
    this.teamsSelect = page.getByTestId("assistant-shared-with-team-select");
    // Label locators (for tooltip verification)
    this.categoryLabel = page.getByTestId("assistant-category-label");
    this.sharedWithLabel = page.getByTestId("assistant-shared-with-label");
    this.teamsLabel = page.getByTestId("assistant-shared-with-team-label");
    // Assistant panel form and accordion
    this.assistantPanelForm = page.getByTestId("assistant-panel-form");
    this.accordionTrigger = page.locator('[data-testid="assistant-panel-form"] button[data-state]');
    // Settings & Privacy / PII Redaction form elements
    this.settingsAndPrivacyLabel = page.getByTestId("settings_and_privacy-label");
    this.piiRedactionTitle = page.locator("span.font-bold", { hasText: "PII Redaction" });
    this.piiRedactionToggle = page.getByTestId("pii-redaction-toggle");
    this.piiRedactionReasonInput = page.locator("#piiRedactionOffReason");
    this.piiRedactionReasonError = page.locator("#textarea-error-message");
    // Guardrail Moderation form elements
    this.guardrailModerationTitle = page.locator("span.font-bold", { hasText: "Guardrail Moderation" });
    this.guardrailModerationToggle = page.getByTestId("guardrail-moderation-toggle");
    this.guardrailModerationEnabledInfo = page.getByTestId("assistant-guardrail_moderation_enabled_info");
    this.guardrailModerationDisabledInfo = page.getByTestId("assistant-guardrail_moderation_disabled_info");
    this.guardrailModerationReasonInput = page.getByTestId("assistant-guardrail_moderation_off_reason-textarea");
    this.guardrailModerationReasonError = page.locator("#textarea-error-message");
    // Allow Model Switching (IXHS-7637)
    this.allowModelSwitchingLabel = page.getByTestId("allowModelSwitching-label");
    this.allowModelSwitchingToggle = page.getByTestId("allow-model-switching-toggle");
    this.modelSelectDropdown = page.getByTestId("model-select-dropdown");
    // Side panel close (X) button
    this.sidePanelCloseBtn = page.getByTestId("side-panel-x-button");
    return this;
  }

  /**
   * Opens the right side navigation if it is not already open.
   * If the side navigation is closed, clicks the button to open it and waits for visibility.
   * If it's already open, logs a message indicating it's open.
   *
   * @async
   * @function openRightSideNav
   * @throws {Error} If there is an issue while interacting with the elements.
   *
   * @example
   * await openRightSideNav();
   *
   * @author Sean McLemore
   */
  async openRightSideNav() {
    await this.page.waitForLoadState("networkidle");
    try {
      const sideNavOpen = await this.sideNavState.isVisible();
      if (sideNavOpen) {
        console.log("Side navigation is closed, opening it now...");
        await this.openSidebarBtn.click();
        await this.assistantBuilderBtn.waitFor({ state: "visible" });
        console.log("Side navigation is now open.");
      } else {
        console.log("Side navigation is already open.");
      }
    } catch (error) {
      console.error("Error while opening side navigation:", error.message);
    }
  }
  async goToCreateNewAssistantForm() {
    await this.openRightSideNav();
    await this.assistantBuilderBtn.waitFor({ state: "visible" });
    await this.assistantBuilderBtn.click();
    console.log("Clicked the assistantBuilderBtn button.");

    await this.assistantListBtn.waitFor({ state: "visible" });
    await this.assistantListBtn.click();
    console.log("Clicked the assistantListBtn button.");

    await this.createAssistantBtn.waitFor({ state: "visible", timeout: 5000 });
    await this.createAssistantBtn.click();
    console.log("Clicked the createAssistantBtn button.");
  }

  /**
   * Fills out the form to create a new assistant with the provided details.
   *
   * This method performs the following actions:
   * 1. Fills in the assistant's name.
   * 2. Fills in the assistant's description.
   * 3. Fills in the assistant's instructions.
   *
   * Log messages are provided for each step to track progress.
   *
   * @async
   * @param {string} name - The name of the new assistant.
   * @param {string} description - A brief description of the assistant.
   * @param {string} instructions - Instructions for the assistant.
   * @author {Sean Mclemore}
   */
  async fillNewAssistantForm(name, description, instructions) {
    await this.assistantName.waitFor({ state: "visible" });
    await this.assistantName.click();
    await this.assistantName.fill(name);
    await this.page.waitForFunction(
      (expected) => {
        const input = document.querySelector("#name");
        return input && input.value.includes(expected);
      },
      name,
      { timeout: 10000 }
    );
    console.log("Entered name");

    await this.assistantDescription.fill(description);
    console.log("Entered description");

    await this.assistantInstructions.fill(instructions);
    console.log("Entered instructions");
  }

  /**
   * Selects a category from a dropdown list.
   *
   * This method performs the following actions:
   * 1. Clicks the category list button to open the dropdown.
   * 2. Selects the specified category by its name.
   * 3. Presses the "Tab" key to move focus away from the dropdown.
   *
   * A log message confirms the selected category.
   *
   * @async
   * @param {string} category - The name of the category to be selected.
   * @author Sean Mclemore
   */
  async selectCategory(category) {
    await this.categoryListBtn.click();
    await this.page.getByRole("option", { name: category }).click();
    console.log("Selected category: " + category);
    await this.page.getByTestId("select-dropdown-button").nth(1).press("Tab");
  }

  async selectSharedWith(team) {
    await this.sharedWithListBtn.click();
    await this.page.getByRole("option", { name: team }).click();
    console.log("selected shared with: " + team);
    await this.page.getByTestId("select-dropdown-button").nth(2).press("Tab");
  }

  /**
   * This method selects a team from the teams dropdown by interacting with the page's UI elements.
   * It clicks the dropdown to open it and selects the team option that matches the provided team name.
   *
   * It performs the following actions:
   * 1. Clicks the teams dropdown to open it.
   * 2. Waits for the option matching the provided team name.
   * 3. Clicks the matching team option.
   * 4. Logs the selected team name.
   *
   * @param {string or array} teamName - The name(s) of the team to select from the dropdown.
   * @returns {Promise<void>} A promise that resolves once the team is selected.
   *
   * @author Sean McLemore
   */
  async selectTeam(teamName) {
    console.log("Try to select team: " + teamName);
    await this.page.locator("#teams").click();
    if (typeof teamName === "string") {
      await this.page.getByRole("option", { name: teamName }).click();
      console.log("selected team: " + teamName);
    } else if (Array.isArray(teamName)) {
      for (const team of teamName) {
        await this.page.getByRole("option", { name: team }).click();
        console.log("selected team: " + team);
      }
    }
  }

  /**
   * Checks if the teams section is visible in the assistant form.
   * @param {number} [timeout=5000] - Timeout in milliseconds
   * @returns {Promise<boolean>} True if teams section is visible
   */
  async isTeamsSectionVisible(timeout = 5000) {
    return await this.teamsLabel
      .waitFor({ state: "visible", timeout })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * This method validates the selected team from the teams dropdown by interacting with the
   * page's UI elements. It waits for the dropdown items to be loaded and then returns the
   * selected team's name.
   *
   * It performs the following actions:
   * 1. Waits for the selected team span element to be visible.
   * 2. Clicks the dropdown to open it.
   * 3. Waits for the first item in the dropdown to become visible.
   * 4. Logs and returns the selected team's name.
   *
   * @returns {Promise<string>} The name of the selected team.
   * @throws {Error} If elements are not found or visible within the expected timeout.
   *
   * @author Sean McLemore
   */
  async getSelectedTextTeam() {
    console.log("Validating selected team...");
    const selectedTeam = this.page.locator("#teams span").nth(1);
    await selectedTeam.waitFor({ state: "visible" });
    await this.page.waitForTimeout(2000); // teams combobox needs some time to load, none of the waits worked
    console.log("Found selected team: " + (await selectedTeam.textContent()));
    return await selectedTeam.textContent();
  }

  /**
   *@deprecated This method is outdated and will be removed.
   * Please use 'createNewPrivateAssistant()' instead.
   * @see createNewPrivateAssistant()
   *
   * Creates a new private assistant by filling out the form and submitting it.
   *
   * This method performs the following actions:
   * 1. Navigates to the form to create a new assistant.
   * 2. Fills in the assistant's name, description, and instructions.
   * 3. Selects a category for the assistant.
   * 4. Selects the team or group to share the assistant with.
   * 5. Clicks the "Create" button to submit the form and create the assistant.
   *
   * @async
   * @param {string} name - The name of the new assistant.
   * @param {string} description - A brief description of the assistant.
   * @param {string} instructions - Instructions for the assistant.
   * @param {string} category - The category to assign to the assistant.
   * @param {string} sharedWith - The team or group to share the assistant with.
   * @returns {Promise<void>} - Resolves when the assistant has been created.
   * @author Sean Mclemore
   */
  async createNewPrivateAssistant(name, description, instructions, category, sharedWith) {
    await this.page.waitForLoadState("domcontentloaded");
    await this.goToCreateNewAssistantForm();
    await this.fillNewAssistantForm(name, description, instructions);
    await this.selectCategory(category);
    await this.selectSharedWith(sharedWith);
    await this.createBtn.click();
    await this.alertMsg.waitFor({ state: "visible" });
    const isDisplayed = await this.isConfirmationBannerDisplayed(name, 5000);
    if (!isDisplayed) {
      throw new Error("Confirmation message was not displayed after creating the assistant");
    }
    await this.page.waitForLoadState("domcontentloaded");
  }

  /**
   * Creates a new assistant with the specified details.
   * This method handles the process of creating a new assistant by filling out the required form fields
   * and optionally associating the assistant with a specified team. If no team name is provided, the assistant
   * will be created without a team association.
   *
   * @param name The name of the assistant to create.
   * @param description A brief description of the assistant.
   * @param instructions Instructions for the assistant.
   * @param category The category to which the assistant belongs.
   * @param sharedWith The user(s) or group(s) with whom the assistant is shared.
   * @param teamName (Optional) The name of the team to associate the assistant with. Defaults to an empty string
   * if not provided.
   * @return {@code true} if the assistant is successfully created and a confirmation message is displayed;
   *         {@code false} otherwise.
   *
   * @throws InterruptedException If the operation is interrupted while waiting for elements.
   *
   * @author Sean McLemore
   */
  async createNewAssistant(name, description, instructions, category, sharedWith, teamName = "", options = {}) {
    await this.page.waitForLoadState("domcontentloaded");

    const {
      piiRedactionEnabled = true,
      piiRedactionOffReason = "Automation test - PII redaction disabled for validation",
      allowModelSwitching = false,
      model = null,
    } = options;

    await this.fillNewAssistantForm(name, description, instructions);
    await this.selectCategory(category);
    await this.selectSharedWith(sharedWith);

    if (teamName) {
      await this.selectTeam(teamName);
    }

    if (model) {
      await this.selectModelInEditor(model);
    }

    // Must happen before clicking Create
    await this._configurePiiRedaction(piiRedactionEnabled, piiRedactionOffReason);

    if (allowModelSwitching) {
      await this._configureAllowModelSwitching(true);
    }

    await this.createBtn.click();

    if (teamName) {
      await this.assistantConfirmationAcceptBtn.click();
    }

    return await validateAlertMessage(this.page, "Successfully created");
  }

  async _configurePiiRedaction(enabled, offReason) {
    const toggle = this.page.getByTestId("pii-redaction-toggle");
    await toggle.waitFor({ state: "visible" });

    const ariaChecked = await toggle.getAttribute("aria-checked");
    const isOn = ariaChecked === "true";

    // Switch to desired state
    if (isOn !== enabled) {
      await toggle.click();
    }

    // If disabled, the reason textbox appears and must be filled
    if (!enabled) {
      if (!offReason || !offReason.trim()) {
        throw new Error("piiRedactionOffReason is required when piiRedactionEnabled is false");
      }

      const reasonInput = this.page.locator("#piiRedactionOffReason");
      await reasonInput.waitFor({ state: "visible" });
      await reasonInput.fill(offReason);
    }
  }

  /**
   * Configures the guardrail moderation toggle to the desired state.
   * @param {boolean} enabled - Whether guardrail moderation should be enabled
   * @param {string} offReason - Justification text required when disabling guardrail moderation
   */
  async _configureGuardrailModeration(enabled, offReason) {
    const toggle = this.page.getByTestId("guardrail-moderation-toggle");
    await toggle.scrollIntoViewIfNeeded();
    await toggle.waitFor({ state: "visible" });

    const ariaChecked = await toggle.getAttribute("aria-checked");
    const isOn = ariaChecked === "true";

    if (isOn !== enabled) {
      await toggle.click();
    }

    if (!enabled) {
      if (!offReason || !offReason.trim()) {
        throw new Error("guardrailModerationOffReason is required when guardrailModeration is false");
      }

      const reasonInput = this.page.getByTestId("assistant-guardrail_moderation_off_reason-textarea");
      await reasonInput.waitFor({ state: "visible" });
      await reasonInput.fill(offReason);
    }
  }

  /**
   * Verifies that the guardrail moderation toggle is OFF and the justification reason is present.
   * @param {string} [expectedReason=""] - The expected justification text; if provided, must match exactly
   * @returns {Promise<boolean>} True if verification passes
   */
  async verifyGuardrailModerationIsOffAndReasonIsPresent(expectedReason = "") {
    const toggle = this.page.getByTestId("guardrail-moderation-toggle");
    await toggle.scrollIntoViewIfNeeded();
    await toggle.waitFor({ state: "visible" });

    const ariaChecked = await toggle.getAttribute("aria-checked");
    if (ariaChecked !== "false") {
      throw new Error(`Expected guardrail moderation toggle OFF (aria-checked="false"), but got "${ariaChecked}"`);
    }

    const reasonInput = this.page.getByTestId("assistant-guardrail_moderation_off_reason-textarea");
    await reasonInput.waitFor({ state: "visible" });

    const reasonVal = (await reasonInput.inputValue()).trim();
    if (!reasonVal) {
      throw new Error("Expected guardrail moderation OFF reason to be filled, but it was empty");
    }

    if (expectedReason && reasonVal !== expectedReason) {
      throw new Error(`Expected guardrail moderation OFF reason "${expectedReason}", but got "${reasonVal}"`);
    }

    return true;
  }

  async verifyPiiRedactionIsOffAndReasonIsPresent(expectedReason = "") {
    const toggle = this.page.getByTestId("pii-redaction-toggle");
    await toggle.waitFor({ state: "visible" });

    const ariaChecked = await toggle.getAttribute("aria-checked");
    if (ariaChecked !== "false") {
      throw new Error(`Expected PII redaction toggle OFF (aria-checked="false"), but got "${ariaChecked}"`);
    }

    const reasonInput = this.page.locator("#piiRedactionOffReason");
    await reasonInput.waitFor({ state: "visible" });

    const reasonVal = (await reasonInput.inputValue()).trim();
    if (!reasonVal) {
      throw new Error("Expected PII redaction OFF reason to be filled, but it was empty");
    }

    if (expectedReason && reasonVal !== expectedReason) {
      throw new Error(`Expected PII redaction OFF reason "${expectedReason}", but got "${reasonVal}"`);
    }

    return true;
  }

  /**
   * Checks whether the PII redaction reason input is visible.
   * @param {number} timeout - Max time to wait for visibility (ms)
   * @returns {Promise<boolean>} True if the reason input is visible
   */
  async isPiiReasonInputVisible(timeout = 2000) {
    return await this.piiRedactionReasonInput
      .waitFor({ state: "visible", timeout })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Checks if the confirmation banner is displayed for the creation of a new assistant.
   *
   * This method searches for a confirmation message indicating that the assistant
   * has been successfully created. It waits for the message to become visible
   * within the specified timeout.
   *
   * If the message is found, it logs the confirmation and returns `true`.
   * Otherwise, it returns `false`.
   *
   * @async
   * @param {string} assistantName - The name of the assistant to look for in the confirmation message.
   * @param {number} [timeout=10000] - The maximum time to wait for the confirmation banner to appear (default is 10 seconds).
   * @returns {Promise<boolean>} - Resolves to `true` if the confirmation message is displayed, otherwise `false`.
   * @author Sean Mclemore
   */
  async isConfirmationBannerDisplayed(assistantName, timeout = 10000) {
    const confirmationText = "Successfully created " + assistantName;

    console.log("searching message: " + confirmationText);
    const parentDivLocator = this.page.locator('div[role="alert"]');

    try {
      const nestedDivLocator = parentDivLocator.locator(
        `div.whitespace-pre-wrap.text-left:has-text("${confirmationText}")`
      );
      await nestedDivLocator.waitFor({ state: "visible", timeout });
      console.log("Found confirmation message:" + confirmationText);
      return true;
    } catch (error) {
      console.error("Error: " + error);
      return false;
    }
  }

  /**
   * Checks if the "Successfully updated" confirmation banner is displayed for the given assistant.
   *
   * This method searches for a confirmation message that includes the assistant's name within an alert banner.
   * It waits for the message to become visible within the specified timeout.
   *
   * If the message is found, it logs the confirmation and returns `true`. Otherwise, it returns `false`.
   *
   * @async
   * @param {string} assistantName - The name of the assistant in the confirmation message.
   * @param {number} [timeout=10000] - The maximum time to wait for the confirmation banner to appear (default is 10 seconds).
   * @returns {Promise<boolean>} - Resolves to `true` if the confirmation message is displayed, otherwise `false`.
   * @author Sean Mclemore
   * @deprecated this method is not being used anymore
   */

  async isupdatedConfirmationBannerDisplayed(assistantName, timeout = 10000) {
    const confirmationText = "Successfully updated " + assistantName;

    console.log("searching message: " + confirmationText);
    const parentDivLocator = this.page.locator('div[role="alert"]');

    try {
      const nestedDivLocator = parentDivLocator.locator(
        `div.whitespace-pre-wrap.text-left:has-text("${confirmationText}")`
      );
      await nestedDivLocator.waitFor({ state: "visible", timeout });
      console.log("Found confirmation message:" + confirmationText);
      return true;
    } catch (error) {
      console.error("Error :", error);
      return false;
    }
  }

  /**
   * Deletes an assistant by selecting it from the header and confirming the deletion.
   *
   * This method performs the following actions:
   * 1. Selects the assistant by its name from the header.
   * 2. Clicks the "Save" button associated with the assistant.
   * 3. Waits for the delete button to become visible and clicks it.
   * 4. Confirms the deletion by clicking the "Delete" button in the confirmation dialog.
   *
   * @async
   * @param {string} assistantName - The name of the assistant to be deleted.
   * @returns {Promise<void>} - Resolves when the assistant has been deleted.
   * @author Sean Mclemore
   */
  async deleteAssistant(assistantName) {
    await this.page.getByTestId("home-button").first().click();
    await this.searchAssistantInput.waitFor({ state: "visible" });
    await this.searchAssistantInput.fill(assistantName);

    const cardMenuBtn = this.page.getByTestId("assistant-card-menu-button").first();
    await cardMenuBtn.waitFor({ state: "visible" });
    await cardMenuBtn.click();

    const deleteBtn = this.page.getByTestId("delete-assistant-button").first();
    await deleteBtn.waitFor({ state: "visible" });
    await deleteBtn.click();

    // Dismiss the confirmation dialog that appears after clicking delete
    const dialogClose = this.page.getByTestId("selection-dialog-close");
    await dialogClose.waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
    if (await dialogClose.isVisible().catch(() => false)) {
      await dialogClose.click();
    }

    await this.page.getByTestId("home-button").first().click();

    console.log("Deleted assistant:" + assistantName);
  }

  /**
   * Uploads an avatar image via the avatar button menu.
   * @param {string} filePath - Absolute path to the image file.
   */
  async uploadAvatarImage(filePath) {
    await this.avatarBtn.waitFor({ state: "visible" });
    await this.avatarBtn.click();
    await this.avatarMenuItem.first().waitFor({ state: "visible" });
    await this.avatarMenuItem.first().click();
    await this.avatarFileInput.setInputFiles(filePath);
    console.log(`Uploaded avatar image: ${filePath}`);
  }

  /**
   * Returns the accordion trigger state ("open" or "closed").
   * @returns {Promise<string>}
   */
  async getAccordionState() {
    const trigger = this.accordionTrigger.first();
    await trigger.waitFor({ state: "visible" });
    return await trigger.getAttribute("data-state");
  }

  /**
   * Clicks the accordion trigger to toggle its open/closed state.
   */
  async toggleAccordion() {
    const trigger = this.accordionTrigger.first();
    await trigger.waitFor({ state: "visible" });
    await trigger.click();
  }

  /**
   * Opens the file manager panel by expanding the right sidebar and clicking the file manager button.
   */
  async openFileManagerPanel() {
    const sideNavCollapsed = await this.sideNavState.isVisible({ timeout: 5000 }).catch(() => false);
    if (!sideNavCollapsed) {
      await this.openSidebarBtn.click();
      console.log("Opened right sidebar");
    }
    await this.fileManagerBtn.click({ force: true, timeout: 10000 });
    await this.fileManagerBtn.waitFor({ state: "attached", timeout: 5000 });
    await this.page.waitForFunction(
      (btn) => btn?.getAttribute("data-state") === "open",
      await this.fileManagerBtn.elementHandle(),
      { timeout: 5000 }
    );
    console.log("File manager panel opened");
  }

  /**
   * Returns the data-state of the file manager button (accordion trigger).
   * @returns {Promise<string>} "open" or "closed"
   */
  async getFileManagerAccordionState() {
    return await this.fileManagerBtn.getAttribute("data-state");
  }

  /**
   * Searches for a file by name in the file manager panel.
   * @param {string} fileName - The file name to search for
   */
  async searchFileInFileManager(fileName) {
    const searchInput = this.fileManagerPanel.getByPlaceholder(/search/i);
    await searchInput.waitFor({ state: "visible", timeout: 5000 });
    await searchInput.fill(fileName);
    console.log(`Searched for file: ${fileName}`);
  }

  /**
   * Checks if a file with the given name is visible in the file manager panel.
   * Scoped to the file manager panel content to avoid false matches elsewhere on the page.
   * @param {string} fileName - The file name to search for
   * @returns {Promise<boolean>} True if the file is visible
   */
  async isFileVisibleInFileManager(fileName) {
    const fileEntry = this.fileManagerPanel.locator(`text=${fileName}`).first();
    return await fileEntry
      .waitFor({ state: "visible", timeout: 10000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Counts the number of rows in the File Manager panel matching the given file name.
   * Used for de-duplication assertions where a regenerated / re-uploaded file
   * should coalesce into a single row rather than create additional rows.
   * @param {string} fileName - The file name to count
   * @returns {Promise<number>} Number of matching rows in the panel
   */
  async countFilesByNameInFileManager(fileName) {
    // Uses the same structural class pattern as checkFileCount(), scoped to the
    // panel and filtered by filename — avoids a standalone text= selector.
    return await this.fileManagerPanel
      .locator(
        "xpath=.//div[contains(@class,'group') and contains(@class,'relative') and contains(@class,'inline-block')]"
      )
      .filter({ hasText: fileName })
      .count();
  }

  /**
   * Checks if a specific file is visible in the File Search (vector stores) section
   * of the assistant builder panel. Use this after reopening an assistant to verify
   * that previously uploaded files persist.
   * @param {string} fileName - The file name to check (e.g., "world.cpp")
   * @returns {Promise<boolean>} True if the file name is visible in the assistant panel form
   */
  async isFileVisibleInFileSearch(fileName) {
    const fileElement = this.assistantPanelForm.locator(`text=${fileName.trim()}`).first();
    await fileElement.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
    return await fileElement
      .waitFor({ state: "visible", timeout: 10000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Checks if a date string is visible in the file manager panel.
   * Scoped to the file manager panel content to avoid false matches elsewhere on the page.
   * @param {string} datePattern - Date text to search for (e.g., "18 Mar 2026")
   * @returns {Promise<boolean>}
   */
  async isDateVisibleInFileManager(datePattern) {
    const dateEntry = this.fileManagerPanel.locator(`text=${datePattern}`).first();
    return await dateEntry
      .waitFor({ state: "visible", timeout: 10000 })
      .then(() => true)
      .catch(() => false);
  }

  async uploadFileUnderCodeInterpreter(filePath) {
    await this.fileUploadCodeInterpreterBtn.setInputFiles(filePath);
  }

  async searchAndSelectAssistant(assistantName) {
    await this.assistantListBtn.waitFor({ state: "visible" });
    await this.assistantListBtn.click();
    await this.page.getByRole("button", { name: "Create Assistant" }).click();
    await this.page.getByPlaceholder("Search assistants by name").fill(assistantName);
    await this.page.locator("span", { hasText: assistantName }).nth(1).click();
  }

  /**
   * This method will delete the private assistant
   * @param {string} assistantName - assistant name
   */
  async clickDeleteButton(assistantName) {
    await this.page.waitForLoadState("networkidle");
    await this.page.waitForLoadState("domcontentloaded");
    await this.page
      .locator("//div[@class='flex items-center justify-end gap-2']//button[@aria-haspopup='dialog']")
      .click();
    await this.deleteButton.waitFor({ state: "visible" });
    await this.deleteButton.click();
    await this.page.getByRole("button", { name: "Delete" }).click();
    console.log("deleted assistant: " + assistantName);
  }

  async deleteUploadedFile() {
    await this.page
      .locator('//div[@class="group relative inline-block text-sm text-black/70 dark:text-white/90"][1]/button[1]')
      .click();
  }

  /**
   * Checks if the Teams label and tooltip info icon are visible in the assistant builder.
   * The teams section is only visible when a team-based sharing option is selected
   * and the user belongs to at least one team.
   * @returns {Promise<boolean>} True if the teams label is visible within 5 seconds
   */
  async isTeamsLabelVisible() {
    return await this.teamsLabel
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
  }

  async checkFileCount() {
    const fileCount = await this.page
      .locator('//div[@class = "group relative inline-block text-sm text-black/70 dark:text-white/90"]')
      .count();
    return fileCount;
  }

  /**
   * Uploads multiple files via File Search one at a time, waiting for each file's
   * toast cycle (visible → hidden) to complete before uploading the next. This ensures
   * every file is fully indexed before the caller proceeds (e.g., saving or navigating away).
   * @param {string[]} filePaths - Array of absolute file paths to upload.
   * @param {number} [timeout=120000] - Max time to wait per file for the toast to disappear.
   */
  async uploadFilesViaFileSearch(filePaths, timeout = 120000) {
    const vectorStores = this.page.getByTestId("vector-stores");
    for (const filePath of filePaths) {
      const fileName = filePath.split(/[/\\]/).pop();
      await this.fileSearchuploadBtn.setInputFiles(filePath);

      console.log(`File Search: uploading "${fileName}"`);
      // Step 1: wait for progress-circle to appear, confirming React has registered
      // the upload and rendered the file entry. Without this, the subsequent "hidden"
      // check returns immediately (element not yet in DOM), causing the function to
      // return before the upload has even started.
      await vectorStores
        .getByTestId("progress-circle")
        .waitFor({ state: "visible", timeout: 10000 })
        .catch(() => {});
      // Step 2: wait for progress-circle to disappear — upload is fully done (success
      // or error). More reliable than toast detection: an informational "taking longer"
      // warning toast can appear and disappear while upload is still in progress.
      await vectorStores.getByTestId("progress-circle").waitFor({ state: "hidden", timeout });
      // Step 3: verify file is in the panel. Present = success. Absent = error (file
      // removed from DOM on failure) — test fails with a clear timeout message.
      const fileEntry = vectorStores.locator(`text=${fileName.trim()}`).first();
      await fileEntry.waitFor({ state: "visible", timeout: 15000 });
      console.log(`File Search: "${fileName}" upload confirmed in panel`);
    }
    await this.page.waitForLoadState("domcontentloaded");
    console.log(`File Search: ${filePaths.length} file(s) processed`);
  }

  /**
   * Uploads multiple files one at a time via Code Interpreter, waiting for each to process.
   * @param {string[]} filePaths - Array of absolute file paths to upload.
   * @param {number} [timeout=60000] - Max time per file to wait for processing.
   */
  async uploadFilesViaCodeInterpreter(filePaths, timeout = 60000) {
    for (const filePath of filePaths) {
      const fileName = filePath.split(/[/\\]/).pop();
      await this.fileUploadCodeInterpreterBtn.setInputFiles(filePath);
      await this.uploadToastMsg.waitFor({ state: "visible", timeout: 15000 });
      console.log(`Code Interpreter uploaded: ${fileName}`);
      await this.uploadToastMsg.waitFor({ state: "hidden", timeout });
    }
    await this.page.waitForLoadState("domcontentloaded");
    console.log(`Code Interpreter: ${filePaths.length} file(s) processed`);
  }

  /**
   * Waits for an alert message to appear and checks if its text contains any of the given keywords.
   * @param {string[]} keywords - Array of lowercase keywords to match against the alert text
   * @param {number} [timeout=15000] - Timeout for the alert to appear
   * @returns {Promise<{text: string, matched: boolean}>} The alert text and whether any keyword matched
   */
  async checkAlertForKeywords(keywords, timeout = 15000) {
    await this.alertMsg.waitFor({ state: "visible", timeout });
    const text = await this.alertMsg.innerText();
    const lowerText = text.toLowerCase();
    const matched = keywords.some((kw) => lowerText.includes(kw));
    return { text, matched };
  }

  /**
   * Waits for an alert or upload toast to appear and returns its text content.
   * Checks the toast first, then falls back to the alert locator.
   * @param {number} [toastTimeout=30000] - Timeout for toast visibility
   * @param {number} [alertTimeout=5000] - Timeout for alert visibility
   * @returns {Promise<{source: string, text: string} | null>} The source ("toast" or "alert") and text, or null if neither appeared
   */
  async waitForUploadFeedback(toastTimeout = 30000, alertTimeout = 5000) {
    const toastVisible = await this.uploadToastMsg
      .waitFor({ state: "visible", timeout: toastTimeout })
      .then(() => true)
      .catch(() => false);

    if (toastVisible) {
      return { source: "toast", text: await this.uploadToastMsg.innerText() };
    }

    const alertVisible = await this.alertMsg
      .waitFor({ state: "visible", timeout: alertTimeout })
      .then(() => true)
      .catch(() => false);

    if (alertVisible) {
      return { source: "alert", text: await this.alertMsg.innerText() };
    }

    return null;
  }

  /**
   * Uploads a list of files for a specified assistant and verifies each upload.
   *
   * This method iterates through a list of file paths, uploads each file using
   * the provided upload button, and confirms successful uploads by checking
   * for a visible alert message. It logs the progress of each upload and
   * handles any errors that may occur during the process.
   *
   * @param {string} assistantName - The name of the assistant for which the files are being uploaded.
   * @param {string[]} listofFiles - An array of file names corresponding to the files being uploaded.
   * @param {string[]} listoffilespath - An array of file paths for the files to be uploaded.
   * @returns {Promise<void>} A promise that resolves when all files have been processed, or rejects if an error occurs.
   *
   * @throws {Error} Throws an error if any file upload fails or if the upload alert is not visible.
   */
  async fileUpload(assistantName, listofFiles, listoffilespath, uploadBtnLocator) {
    console.log("Started uploading files for assistant:", assistantName);

    try {
      for (const [index, filePath] of listoffilespath.entries()) {
        const fileName = listofFiles[index];
        console.log(`Uploading file: ${filePath}`);
        try {
          await uploadBtnLocator.setInputFiles([filePath]);

          //Added static wait since Save button is not disabled while file is being uploaded and upload process is quite slow
          await this.page.waitForTimeout(6000);

          //file upload message is not showing while uploading file under file search bug raised IXHS-1887.
          //await this.page.locator("role=alert", { hasText: "File uploaded and processed successfully" }).waitFor({state:"visible",timeout:20000});
          console.log(`File ${fileName} uploaded.`);
        } catch (uploadError) {
          console.error(`Error uploading file ${fileName}: ${uploadError.message}. Skipping to next file.`);
        }
      }
      console.log("File upload process completed.");
    } catch (overallError) {
      console.error("Unexpected error during file upload process:", overallError);
    }
  }

  /**
   * @deprecated This method will be removed in future versions. Use `verifyUploadedFiles` instead.
   *
   */
  async verifyFilenameInApplication(listofFiles, assistantName) {
    try {
      // Assuming header.selectAssistant is an asynchronous operation
      await this.header.selectAssistant(assistantName);

      for (const uploadedFileName of listofFiles) {
        const filenameElement = await this.page.getByText(uploadedFileName);
        console.log(filenameElement);

        if (filenameElement) {
          console.log(`Verification successful: ${uploadedFileName} found in the application`);
        } else {
          console.error(`Verification failed: ${uploadedFileName} not found in the application`);
        }
      }
    } catch (error) {
      console.error("Error during verification:", error);
    }
  }

  /**
   * Verifies if the specified files were successfully uploaded.
   *
   * This method checks for alert messages confirming the successful upload
   * of each file. If an expected alert message is not found, it logs an error
   * and returns a failure message for that file.
   *
   * @param {string[]} fileNames - An array of file names to verify.
   * @param assistantName
   * @returns {Promise<string[]>} A promise that resolves to an array of successfully verified file names.
   * @author Sean Mclemore
   */
  async verifyUploadedFiles(fileNames, assistantName) {
    console.error("Verifying all files were uploaded:::");
    const errorMessages = [];
    let initialFIleName;
    try {
      await this.assistantLibrary.editAssistant(assistantName);

      // Expand the code interpreter file section if collapsed
      const codeInterpreterSection = this.page
        .locator('[data-testid="code-interpreter-files"], [data-testid="assistant-panel-form"]')
        .first();
      await codeInterpreterSection.waitFor({ state: "visible", timeout: 10000 });
      await this.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));

      for (const fileName of fileNames) {
        const fileElement = this.assistantPanelForm.locator(`text=${fileName.trim()}`).first();
        await fileElement.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
        await fileElement.waitFor({ state: "visible", timeout: 20000 });
        const isVisible = await fileElement.isVisible();

        if (isVisible) {
          console.log(`File ${fileName} verified as uploaded.`);
        } else {
          console.warn(`File ${fileName} did not appear after upload (possibly invalid or failed upload).`);
          errorMessages.push(`Upload failed for ${fileName}`);
          initialFIleName = fileName;
        }
      }
    } catch (error) {
      console.error("Error while verifying upload for", error);
      errorMessages.push("Upload failed for file:" + initialFIleName);
    }
    //await this.page.locator("div[title='Cancel']").click();
    console.error("Finished Verifying all files were uploaded:::");
    return errorMessages;
  }

  /**
   * Verifies the visibility of the "Create Assistant" option in the assistant builder dropdown.
   *
   * This function ensures that the sidebar is open (clicking the open sidebar button if it's not),
   * navigates to the Assistant Builder page, and then verifies that the "Create Assistant" option
   * in the dropdown is visible.
   *
   * @async
   *
   * @example
   * // Example usage:
   * const isVisible = await verifyCreateAssistantDefaultOption();
   * console.log(isVisible); // Logs `true` if the option is visible, `false` otherwise.
   */
  /**
   * Opens the Create Assistant builder form from the assistant library.
   */
  /**
   * Fills the create assistant form fields (name, description, instructions) using data-testid locators.
   */
  async fillCreateFormFields(name, description, instructions) {
    const nameInput = this.page.getByTestId("assistant-name-input");
    await nameInput.scrollIntoViewIfNeeded();
    await nameInput.fill(name);

    const descInput = this.page.getByTestId("assistant-description-input");
    await descInput.scrollIntoViewIfNeeded();
    await descInput.fill(description);

    const instructionsInput = this.page.getByTestId("assistant-instructions-textarea");
    await instructionsInput.scrollIntoViewIfNeeded();
    await instructionsInput.fill(instructions);
    console.log(`Filled create form fields: name="${name}"`);
  }

  /**
   * Selects the first available option from the category dropdown on the create form.
   */
  async selectFirstCategory() {
    const categoryDropdown = this.page.getByTestId("assistant-category-select");
    await categoryDropdown.scrollIntoViewIfNeeded();
    await categoryDropdown.click();
    const categoryOption = this.page.locator("li[role='option']").first();
    await categoryOption.waitFor({ state: "visible", timeout: 3000 });
    await categoryOption.click();
    console.log("Selected first available category");
  }

  /**
   * Selects a shared-with option by text from the create form dropdown.
   * @param {string|RegExp} text - The option text to match (e.g., /team/i)
   */
  async selectSharedWithByText(text) {
    const sharedWithDropdown = this.page.getByTestId("assistant-shared-with-select");
    await sharedWithDropdown.scrollIntoViewIfNeeded();
    await sharedWithDropdown.click();
    const option = this.page.locator("li[role='option']").filter({ hasText: text });
    await option.first().waitFor({ state: "visible", timeout: 3000 });
    await option.first().click();
    console.log(`Selected shared-with option: ${text}`);
  }

  async openCreateAssistantForm() {
    const createBtn = this.page.getByTestId("create-assistant-button");
    await createBtn.waitFor({ state: "visible", timeout: 5000 });
    await createBtn.click();
    await this.page.getByTestId("assistant-panel-form").waitFor({ state: "visible", timeout: 5000 });
  }

  /**
   * Closes the assistant builder form by clicking the cancel button.
   */
  async closeCreateAssistantForm() {
    await this.page.getByTestId("create-cancel-button").click();
  }

  /**
   * Fills and submits the Create Assistant form with the given details.
   * @param {object} params
   * @param {string} params.name - Assistant name
   * @param {string} params.description - Assistant description
   * @param {string} params.instructions - Assistant instructions
   */
  async fillAndSubmitAssistantForm({ name, description, instructions }) {
    const nameInput = this.page.getByTestId("assistant-name-input");
    await nameInput.scrollIntoViewIfNeeded();
    await nameInput.click();
    await nameInput.fill(name);

    const descInput = this.page.getByTestId("assistant-description-input");
    await descInput.scrollIntoViewIfNeeded();
    await descInput.click();
    await descInput.fill(description);

    const instructionsInput = this.page.getByTestId("assistant-instructions-textarea");
    await instructionsInput.scrollIntoViewIfNeeded();
    await instructionsInput.click();
    await instructionsInput.fill(instructions);

    // Select first available category
    const categoryDropdown = this.page.getByTestId("assistant-category-select");
    await categoryDropdown.scrollIntoViewIfNeeded();
    await categoryDropdown.click();
    const anyOption = this.page.locator("li[role='option']").first();
    await anyOption.waitFor({ state: "visible", timeout: 3000 });
    await anyOption.click();

    // Select "Private" from the Shared With dropdown
    const sharedWithDropdown = this.page.getByTestId("assistant-shared-with-select");
    await sharedWithDropdown.scrollIntoViewIfNeeded();
    await sharedWithDropdown.click();
    const privateOption = this.page.locator("li[role='option']").filter({ hasText: "Private" });
    await privateOption.waitFor({ state: "visible", timeout: 3000 });
    await privateOption.click();

    const saveBtn = this.page.getByTestId("create-save-button");
    await saveBtn.scrollIntoViewIfNeeded();
    await saveBtn.click();

    // Wait for success toast
    const toast = this.page.locator("[role='alert']");
    await toast.waitFor({ state: "visible", timeout: 30000 });
    return await toast.textContent();
  }

  async verifyCreateAssistantDefaultOption() {
    await this.openRightSideNav();
    await this.assistantBuilderBtn.waitFor({ state: "visible" });
    await this.assistantBuilderBtn.click();
    const assistantDefaultOption = await this.page
      .locator('button[data-testid="select-dropdown-button"] >> span:has-text("Create Assistant")')
      .first();
    await this.page.waitForTimeout(3000);
    return assistantDefaultOption.isVisible();
  }

  /**
   * Verifies if both the "Code Interpreter Upload" button and the "File Upload" button are disabled.
   *
   *
   * @async
   * @returns {Promise<boolean>} Resolves to `true` if both buttons are disabled, `false` otherwise.
   *
   * @example
   * // Example usage:
   * const areBothButtonsDisabled = await verifyUploadBtnAreDisabled();
   * console.log(areBothButtonsDisabled); // Logs `true` if both buttons are disabled, `false` otherwise.
   */
  async verifyUploadBtnAreDisabled() {
    const codeInterpreterIsEnabled = this.page.getByTestId("code-files-upload-button");
    const isButton1Disabled = await codeInterpreterIsEnabled.isDisabled();

    const fileUploadIsEnabled = this.page.getByTestId("vector-stores-upload-button");
    const isButton2Disabled = await fileUploadIsEnabled.isDisabled();
    return isButton1Disabled && isButton2Disabled;
  }

  /**
   * Waits for the assistant name input field to be populated with the expected value.
   * @param {string} expectedName - The expected assistant name value
   * @param {number} [timeout=15000] - Maximum time to wait in milliseconds
   */
  async waitForAssistantNameValue(expectedName, timeout = 15000) {
    await this.page.waitForFunction(
      (expected) => {
        const input = document.querySelector("#name");
        return input && input.value && input.value.includes(expected);
      },
      expectedName,
      { timeout }
    );
  }

  /**
   * Waits for an alert toast to become visible.
   * @param {number} [timeout=15000] - Maximum time to wait in milliseconds
   */
  async waitForAlertToast(timeout = 15000) {
    await this.page.locator('[role="alert"]').waitFor({ state: "visible", timeout });
  }

  /**
   * Waits for an error toast containing the specified message to become visible.
   * @param {string} expectedMessage - The expected error message text
   * @param {number} [timeout=15000] - Maximum time to wait in milliseconds
   */
  async waitForErrorToast(expectedMessage, timeout = 15000) {
    const errorToast = this.page.locator("div.whitespace-pre-wrap.text-left", {
      hasText: expectedMessage,
    });
    await errorToast.waitFor({ state: "visible", timeout });
  }

  /**
   * Waits for the Allow Model Switching toggle to reach the expected aria-checked state.
   * Useful in edit mode where the toggle value is loaded asynchronously after the form opens.
   * @param {boolean} expected - The expected toggle state
   * @param {number} [timeout=15000]
   */
  async waitForAllowModelSwitchingValue(expected, timeout = 15000) {
    await this.page.waitForFunction(
      (expectedVal) => {
        const el = document.querySelector('[data-testid="allow-model-switching-toggle"]');
        return el && el.getAttribute("aria-checked") === String(expectedVal);
      },
      expected,
      { timeout }
    );
  }

  /**
   * Configures the Allow Model Switching toggle in the assistant editor to the desired state.
   * @param {boolean} enabled - Whether to enable the toggle
   */
  async _configureAllowModelSwitching(enabled) {
    const toggle = this.page.getByTestId("allow-model-switching-toggle");
    await toggle.scrollIntoViewIfNeeded({ timeout: 15000 });
    await toggle.waitFor({ state: "visible" });

    const ariaChecked = await toggle.getAttribute("aria-checked");
    const isOn = ariaChecked === "true";

    if (isOn !== enabled) {
      await toggle.click();
    }
  }

  /**
   * Gets the currently selected model label from the editor model dropdown.
   * @returns {Promise<string>} The selected model label
   */
  async getSelectedModelInEditor() {
    const btn = this.modelSelectDropdown.getByTestId("select-dropdown-button");
    await btn.scrollIntoViewIfNeeded();
    await btn.waitFor({ state: "visible" });
    return (await btn.innerText()).split("\n")[0].trim();
  }

  /**
   * Opens the editor model dropdown and returns all available model labels.
   * @returns {Promise<string[]>} Sorted list of model labels
   */
  async getAvailableModelsInEditor() {
    const btn = this.modelSelectDropdown.getByTestId("select-dropdown-button");
    await btn.waitFor({ state: "visible" });
    await btn.click();

    const options = this.modelSelectDropdown.locator('ul[role="listbox"] li');
    await options.first().waitFor({ state: "visible", timeout: 5000 });

    const count = await options.count();
    const models = [];
    for (let i = 0; i < count; i++) {
      const text = (await options.nth(i).innerText()).split("\n")[0].trim();
      if (text) {
        models.push(text);
      }
    }

    // Close the dropdown
    await btn.click();
    return models.sort();
  }

  /**
   * Clicks the side panel close (X) button and waits for the panel form to disappear.
   */
  async closeSidePanelWithXButton() {
    await this.sidePanelCloseBtn.waitFor({ state: "visible" });
    await this.sidePanelCloseBtn.click();
    await this.assistantPanelForm.waitFor({ state: "hidden", timeout: 5000 });
    console.log("Closed side panel via X button");
  }

  /**
   * Checks whether the side panel close (X) button is visible.
   * @returns {Promise<boolean>}
   */
  async isSidePanelCloseButtonVisible() {
    return await this.sidePanelCloseBtn.isVisible().catch(() => false);
  }

  /**
   * Checks whether the assistant panel form (right side panel content) is visible.
   * @returns {Promise<boolean>}
   */
  async isSidePanelOpen() {
    return await this.assistantPanelForm.isVisible().catch(() => false);
  }

  /**
   * Checks whether the model selector dropdown is visible in the assistant builder form.
   * Use this to guard tests that depend on USE_DB_MODEL_CONFIG being enabled.
   * @param {number} [timeout=5000]
   * @returns {Promise<boolean>}
   */
  async isModelSelectorVisible(timeout = 5000) {
    return await this.modelSelectDropdown
      .waitFor({ state: "visible", timeout })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Selects a specific model from the editor model dropdown by its display label.
   * @param {string} modelLabel - The display name of the model to select (e.g. "GPT-4.1")
   * @returns {Promise<void>}
   */
  async selectModelInEditor(modelLabel) {
    const btn = this.modelSelectDropdown.getByTestId("select-dropdown-button");
    await btn.scrollIntoViewIfNeeded();
    await btn.waitFor({ state: "visible" });
    await btn.click();

    const option = this.modelSelectDropdown.locator('ul[role="listbox"] li').filter({ hasText: modelLabel }).first();
    await option.waitFor({ state: "visible", timeout: 5000 });
    await option.click();

    // Confirm dropdown closed and selection updated
    await btn.waitFor({ state: "visible" });
  }

  /**
   * Opens the editor model dropdown and returns model labels in their display order.
   * Unlike getAvailableModelsInEditor(), this preserves the original render order.
   * @returns {Promise<string[]>} Ordered list of model labels
   */
  async getAvailableModelsInEditorOrdered() {
    const btn = this.modelSelectDropdown.getByTestId("select-dropdown-button");
    await btn.scrollIntoViewIfNeeded();
    await btn.waitFor({ state: "visible" });
    await btn.click();

    const options = this.modelSelectDropdown.locator('ul[role="listbox"] li:not([aria-disabled="true"])');
    await options.first().waitFor({ state: "visible", timeout: 5000 });

    const count = await options.count();
    const models = [];
    for (let i = 0; i < count; i++) {
      const text = (await options.nth(i).innerText()).split("\n")[0].trim();
      if (text) {
        models.push(text);
      }
    }

    await btn.click();
    return models;
  }

  /**
   * Opens the editor model dropdown and returns labels of model options that
   * carry a "Recommended" annotation badge.
   * @returns {Promise<string[]>} Labels of recommended models in display order
   */
  async getRecommendedModelsInEditor() {
    const btn = this.modelSelectDropdown.getByTestId("select-dropdown-button");
    await btn.scrollIntoViewIfNeeded();
    await btn.waitFor({ state: "visible" });
    await btn.click();

    const options = this.modelSelectDropdown.locator('ul[role="listbox"] li');
    await options.first().waitFor({ state: "visible", timeout: 5000 });

    const count = await options.count();
    const recommended = [];
    for (let i = 0; i < count; i++) {
      const badge = options.nth(i).getByText("Recommended", { exact: true });
      const hasRecommended = await badge.isVisible().catch(() => false);
      if (hasRecommended) {
        const text = (await options.nth(i).innerText()).split("\n")[0].trim();
        recommended.push(text);
      }
    }

    await btn.click();
    return recommended;
  }

  /**
   * Opens the editor model dropdown and checks whether a legacy model entry
   * is present as a disabled option (aria-disabled="true").
   * @returns {Promise<boolean>} True if a disabled legacy entry is visible
   */
  async isLegacyModelEntryVisible() {
    const btn = this.modelSelectDropdown.getByTestId("select-dropdown-button");
    await btn.scrollIntoViewIfNeeded();
    await btn.waitFor({ state: "visible" });
    await btn.click();

    const options = this.modelSelectDropdown.locator('ul[role="listbox"] li');
    await options.first().waitFor({ state: "visible", timeout: 5000 });

    const disabledOption = this.modelSelectDropdown.locator('ul[role="listbox"] li[aria-disabled="true"]').first();

    const visible = await disabledOption.isVisible().catch(() => false);

    await btn.click();
    return visible;
  }

  /**
   * Returns the text content of the first disabled (legacy) model entry in the
   * editor model dropdown.
   * @returns {Promise<string|null>} Text of the legacy entry, or null if absent
   */
  async getLegacyModelEntryText() {
    const btn = this.modelSelectDropdown.getByTestId("select-dropdown-button");
    await btn.scrollIntoViewIfNeeded();
    await btn.waitFor({ state: "visible" });
    await btn.click();

    const options = this.modelSelectDropdown.locator('ul[role="listbox"] li');
    await options.first().waitFor({ state: "visible", timeout: 5000 });

    const disabledOption = this.modelSelectDropdown.locator('ul[role="listbox"] li[aria-disabled="true"]').first();

    const text = await disabledOption.innerText().catch(() => null);

    await btn.click();
    return text ? text.trim() : null;
  }

  /**
   * Clicks the Save button and checks whether a legacy-model validation message
   * is shown, blocking the save.
   * Returns true if the validation message appeared (save was blocked).
   * @returns {Promise<boolean>}
   */
  async isSaveBlockedByLegacyModel() {
    await this.saveBtn.scrollIntoViewIfNeeded();
    await this.saveBtn.click();

    const validationMsg = this.page.getByTestId("legacy-model-save-error");
    const blocked = await validationMsg
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);

    return blocked;
  }
}
