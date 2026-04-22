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
