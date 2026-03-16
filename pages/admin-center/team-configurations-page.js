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

      // Verify that the dropdown collapses and the selected team is rendered
      const teamDropdownText = await this.selectTeamDropdown.inputValue();
      if (teamDropdownText !== teamName) {
        throw new Error(`Team dropdown text mismatch. Expected: '${teamName}', Found: '${teamDropdownText}'`);
      }
    } catch (error) {
      console.error(`Error clicking the dropdown for team: '${teamName}':`, error);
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
