/**
 * @module TeamConfigurations
 */

export class TeamConfigurationsPage {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.selectTeamDropdown = page.locator("#selectTeam");
    this.autoApprovalToggleBtn = page.locator("#toggle.toggle-checkbox");
    this.restrictAssistantCreationToggle = page.locator("#toggleCreateAssistant");
    this.defaultToolsSection = page.locator("#default-tools-info");
    this.defaultToolToggles = page.locator("#default-tools-info").locator('input[type="checkbox"]');
    // IX Customer Tools section
    this.ixCustomerToolsSection = page.locator("#team-configurations-IXHCustomer-available-tools");
    this.addToolButton = page.getByTestId("add-tool-icon-button");
    this.deleteToolButton = page.getByTestId("delete-tool-icon-button");
    this.addToolModalTitle = page.locator(".modal-title");
    this.modalAssignButton = page.getByTestId("modal-assign-button");
    this.modalCancelButton = page.getByTestId("modal-cancel-button");
    this.modalCloseButton = page.getByTestId("modal-close-button");
    this.bulkDeleteConfirmButton = page.getByTestId("modal-bulk-confirmation-confirm-button");
    this.bulkDeleteCancelButton = page.getByTestId("modal-bulk-confirmation-cancel-button");
  }

  /**
   * Returns a locator for the toggle associated with the given default tool name.
   * Uses the aria-label "Toggle {toolName}" present on each checkbox input.
   * @param {string} toolName - Tool display name (e.g. "Browse Website", "Generate Images")
   */
  getDefaultToolToggle(toolName) {
    return this.page.getByRole("checkbox", { name: `Toggle ${toolName}` });
  }

  getDefaultToolNames() {
    return this.page.locator("#default-tools-info .tool-title");
  }

  /**
   * Checks whether the default tools section is visible on the page.
   * @param {number} [timeout=10000]
   */
  async isDefaultToolsSectionVisible(timeout = 10000) {
    return await this.defaultToolsSection
      .waitFor({ state: "visible", timeout })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Returns whether a specific default tool toggle is currently checked (enabled).
   * @param {string} toolName - Visible label text for the tool
   */
  async isDefaultToolEnabled(toolName) {
    const toggle = this.getDefaultToolToggle(toolName);
    const exists = await toggle.count().catch(() => 0);
    if (!exists) {
      return null;
    }
    return await toggle.isChecked().catch(() => null);
  }

  /**
   * Toggles a specific default tool and returns the new checked state.
   * @param {string} toolName - Visible label text for the tool
   */
  async toggleDefaultTool(toolName) {
    const toggle = this.getDefaultToolToggle(toolName);
    await toggle.waitFor({ state: "attached" });
    // The checkbox is CSS-hidden inside a label+slider toggle — click the parent label instead.
    await toggle.evaluate((input) => {
      input.closest("label")?.scrollIntoView();
      input.closest("label")?.click();
    });
    return await toggle.isChecked();
  }

  async selectFirstTeam() {
    await this.selectTeamDropdown.waitFor({ state: "visible" });
    await this.selectTeamDropdown.selectOption({ index: 1 });
  }

  async selectTeamFromDropdown(teamName) {
    try {
      // Click the team selector dropdown
      await this.selectTeamDropdown.waitFor({ state: "visible" });
      await this.selectTeamDropdown.click();

      // Select the team
      const teamDropdown = this.page.locator("#selectTeam");
      await teamDropdown.waitFor({ state: "visible" });
      await teamDropdown.selectOption({ label: teamName });

      // inputValue() returns the option's value attribute (an ID), not display text —
      // compare against the selected option's visible text instead.
      const selectedText = await this.selectTeamDropdown
        .locator("option:checked")
        .textContent()
        .catch(() => "");
      if (selectedText.trim() !== teamName) {
        throw new Error(`Team dropdown text mismatch. Expected: '${teamName}', Found: '${selectedText.trim()}'`);
      }
    } catch (error) {
      console.error(`Error clicking the dropdown for team: '${teamName}':`, error);
      throw error;
    }
  }

  async toggleAutoApproval(teamName) {
    try {
      await this.autoApprovalToggleBtn.waitFor({ state: "visible" });

      const initialToggleState = await this.autoApprovalToggleBtn.evaluate((toggle) => toggle.checked);
      await this.autoApprovalToggleBtn.click();

      // Verify that the state has changed correctly
      const newToggleState = await this.autoApprovalToggleBtn.evaluate((toggle) => toggle.checked);
      if (newToggleState === initialToggleState) {
        throw new Error(`Auto Approval toggle state did not change as expected for team '${teamName}'`);
      }
      console.log(`Auto Approval toggle state for team '${teamName}' changed to: ${newToggleState ? "On" : "Off"}`);

      // Restore the toggle state back to its original state
      if (newToggleState !== initialToggleState) {
        await this.autoApprovalToggleBtn.click();
      }
      const finalToggleState = await this.autoApprovalToggleBtn.evaluate((toggle) => toggle.checked);

      // Verify that the status is restored correctly
      if (finalToggleState !== initialToggleState) {
        throw new Error(
          `Failed to restore the Auto Approval toggle state for team '${teamName}'. Expected: ${initialToggleState ? "On" : "Off"}, Found: ${finalToggleState ? "On" : "Off"}`
        );
      }
      console.log(
        `Auto Approval toggle state for team '${teamName}' has been successfully restored to: ${initialToggleState ? "On" : "Off"}`
      );
    } catch (error) {
      console.error(`Failed setting Auto-Approval of New Assistants for: '${teamName}':`, error);
    }
  }

  // IX Customer Tools

  /**
   * Returns the number of assignable tools currently shown in the open Add Tool modal.
   * Call only when the modal is already open.
   * @returns {Promise<number>}
   */
  async getAssignableToolCountInModal() {
    return this.page.locator('[data-testid^="assign-tool-"][data-testid$="-selector-button"]').count();
  }

  /**
   * Closes the Add Tool modal via the Cancel button and waits for it to disappear.
   */
  async closeAddToolModal() {
    await this.modalCancelButton.waitFor({ state: "visible" });
    await this.modalCancelButton.click();
    await this.addToolModalTitle.waitFor({ state: "hidden", timeout: 10000 }).catch(async () => {
      if (await this.addToolModalTitle.isVisible()) {
        throw new Error("Add Tool modal did not close after clicking Cancel");
      }
    });
  }

  async isIxCustomerToolsSectionVisible(timeout = 10000) {
    return this.ixCustomerToolsSection
      .waitFor({ state: "visible", timeout })
      .then(() => true)
      .catch(() => false);
  }

  getIxCustomerToolSelectorButton(index) {
    return this.page.locator(`[data-testid="assign-tool-${index}-selector-button"]`);
  }

  getIxCustomerToolCheckbox(index) {
    return this.page.locator(`[data-testid="is-selected-tool-item-${index}"]`);
  }

  async getAssignedIxCustomerToolCount() {
    return this.page
      .locator('[data-testid^="is-selected-tool-item-"]')
      .count()
      .catch(() => 0);
  }

  async hasAssignableToolsInModal() {
    return this.getIxCustomerToolSelectorButton(0)
      .isVisible({ timeout: 3000 })
      .catch(() => false);
  }

  async openAddToolModal() {
    await this.addToolButton.waitFor({ state: "visible" });
    await this.addToolButton.click();
    await this.addToolModalTitle.waitFor({ state: "visible" });
  }

  async selectIxCustomerToolAtIndex(index) {
    const button = this.getIxCustomerToolSelectorButton(index);
    await button.waitFor({ state: "visible" });
    await button.click();
  }

  async confirmToolAssignment() {
    await this.modalAssignButton.waitFor({ state: "visible" });
    await this.modalAssignButton.click();
    // Wait for the modal to close — Blazor processes the assignment callback before hiding it
    await this.addToolModalTitle.waitFor({ state: "hidden", timeout: 15000 }).catch(async () => {
      if (await this.addToolModalTitle.isVisible()) {
        throw new Error("Modal did not close after confirmToolAssignment");
      }
    });
  }

  async waitForIxCustomerGridUpdate(expectedCountGreaterThan = 0, timeout = 10000) {
    await this.page
      .waitForFunction(
        (count) => document.querySelectorAll('[data-testid^="is-selected-tool-item-"]').length > count,
        expectedCountGreaterThan,
        { timeout }
      )
      .catch(() => {});
  }

  async deleteIxCustomerToolAtIndex(index) {
    const countBefore = await this.getAssignedIxCustomerToolCount();
    const checkbox = this.getIxCustomerToolCheckbox(index);
    await checkbox.waitFor({ state: "visible" });
    await checkbox.check();
    await this.deleteToolButton.click();
    await this.bulkDeleteConfirmButton.waitFor({ state: "visible" });
    await this.bulkDeleteConfirmButton.click();
    await this.page
      .waitForFunction(
        (count) => document.querySelectorAll('[data-testid^="is-selected-tool-item-"]').length < count,
        countBefore,
        { timeout: 10000 }
      )
      .catch((e) => {
        console.warn(`Grid did not update after tool deletion: ${e.message}`);
      });
  }

  async toggleRestrictAssistantCreation(teamName) {
    try {
      await this.restrictAssistantCreationToggle.waitFor({ state: "visible" });

      const initialToggleState = await this.restrictAssistantCreationToggle.evaluate((toggle) => toggle.checked);
      await this.restrictAssistantCreationToggle.click();

      const newToggleState = await this.restrictAssistantCreationToggle.evaluate((toggle) => toggle.checked);
      if (newToggleState === initialToggleState) {
        throw new Error(`Restrict assistant creation toggle state did not change as expected for team '${teamName}'`);
      }
      console.log(
        `Restrict assistant creation toggle for team '${teamName}' changed to: ${newToggleState ? "On" : "Off"}`
      );

      // Restore the toggle state back to its original state
      if (newToggleState !== initialToggleState) {
        await this.restrictAssistantCreationToggle.click();
      }
      const finalToggleState = await this.restrictAssistantCreationToggle.evaluate((toggle) => toggle.checked);

      if (finalToggleState !== initialToggleState) {
        throw new Error(
          `Failed to restore the Restrict assistant creation toggle for team '${teamName}'. Expected: ${initialToggleState ? "On" : "Off"}, Found: ${finalToggleState ? "On" : "Off"}`
        );
      }
      console.log(
        `Restrict assistant creation toggle for team '${teamName}' restored to: ${initialToggleState ? "On" : "Off"}`
      );
    } catch (error) {
      console.error(`Failed setting Restrict assistant creation for: '${teamName}':`, error);
      throw error;
    }
  }
}
