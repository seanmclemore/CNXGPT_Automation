import { waitForSuccessToastAndClose } from "../../../utils/e-alerts-helper";

export class AddAssistantComponent {
  constructor(page) {
    this.page = page;
    this.setPage(page);
  }

  setPage(page) {
    console.log("[AddAssistantComponent] Initializing locators");

    this.page = page;

    // Text fields
    this.assistantName = page.locator("#assistantName");
    this.description = page.locator("#description");
    this.instructions = page.locator("#instructions");

    // Dropdowns
    this.categoryDropdown = page.getByTestId("category-dropdown-selector");
    this.sharedWithDropdown = page.getByTestId("shared-with-dropdown-selector");

    // Teams list
    this.teamCheckboxes = page.locator('[data-testid^="team-selection-checkbox-"]');

    // PII
    this.piiToggle = page.getByTestId("pii-redaction-toggle");
    this.piiReasonInput = page.locator("#pii-redaction-disabled-reason");

    // Submit
    this.submitBtn = page.getByTestId("modal-submit-button");
  }

  async waitForOpen() {
    console.log("[AddAssistantComponent] Waiting for Add Assistant modal to open");
    await this.assistantName.waitFor({ state: "visible", timeout: 10000 });
  }

  async fillAssistantName(name) {
    console.log(`[AddAssistantComponent] Filling assistant name: ${name}`);
    await this.assistantName.fill(name);
  }

  async selectCategory(category) {
    console.log(`[AddAssistantComponent] Selecting category: ${category}`);
    await this.categoryDropdown.selectOption(category);
  }

  async fillDescription(description) {
    console.log("[AddAssistantComponent] Filling description");
    await this.description.fill(description);
  }

  async fillInstructions(instructions) {
    console.log("[AddAssistantComponent] Filling instructions");
    await this.instructions.fill(instructions);
  }

  async selectSharedWith(option) {
    console.log(`[AddAssistantComponent] Selecting shared-with option: ${option}`);
    await this.sharedWithDropdown.selectOption(option);
  }

  async selectTeams(teamNames = []) {
    console.log("[AddAssistantComponent] Selecting teams:", teamNames);

    for (const teamName of teamNames) {
      console.log(`[AddAssistantComponent] Selecting team: ${teamName}`);

      // 1. Locate label by visible text
      const label = this.page.locator("label", { hasText: teamName });
      await label.waitFor({ state: "visible", timeout: 5000 });

      // 2. Resolve the checkbox id from the label
      const checkboxId = await label.getAttribute("for");
      if (!checkboxId) {
        throw new Error(`[AddAssistantComponent] No 'for' attribute found for team label: ${teamName}`);
      }

      // 3. Check the checkbox by id
      const checkbox = this.page.locator(`#${checkboxId}`);
      await checkbox.waitFor({ state: "attached", timeout: 5000 });
      await checkbox.check();
    }
  }

  async setPiiRedaction(enabled, reason = "") {
    console.log(`[AddAssistantComponent] Setting PII redaction: ${enabled}`);

    const isChecked = await this.piiToggle.isChecked();

    if (enabled !== isChecked) {
      console.log("[AddAssistantComponent] Toggling PII switch");
      await this.piiToggle.click();
    }

    if (!enabled) {
      console.log("[AddAssistantComponent] Filling PII disabled reason");
      await this.piiReasonInput.waitFor({ state: "visible" });
      await this.piiReasonInput.fill(reason);
    }
  }

  async submit(expectedToast) {
    console.log("[AddAssistantComponent] Submitting Add Assistant form");
    await this.submitBtn.waitFor({ state: "visible" });
    await this.submitBtn.click();
    console.log("[AddAssistantComponent] Submit button clicked");

    // Give the modal a moment to close; don't block if it stays open
    await this.submitBtn
      .waitFor({ state: "hidden", timeout: 5000 })
      .catch(() => console.log("[AddAssistantComponent] Modal did not close within 5s"));

    console.log("[AddAssistantComponent] Waiting for success toast");
    await waitForSuccessToastAndClose(this.page, expectedToast);

    console.log("[AddAssistantComponent] Assistant successfully created");
  }

  async addAssistant({
    name,
    category,
    description,
    instruction,
    sharedWith,
    teams = [],
    piiEnabled = true,
    piiDisabledReason = "",
  }) {
    await this.waitForOpen();
    await this.fillAssistantForm({
      name,
      category,
      description,
      instruction,
      sharedWith,
      teams,
      piiEnabled,
      piiDisabledReason,
    });
    await this.submit("added");
  }

  async editAssistant({
    name,
    category,
    description,
    instruction,
    sharedWith,
    teams = [],
    piiEnabled = true,
    piiDisabledReason = "",
  }) {
    await this.waitForOpen();
    await this.fillAssistantForm({
      name,
      category,
      description,
      instruction,
      sharedWith,
      teams,
      piiEnabled,
      piiDisabledReason,
    });
    await this.submit("updated");
  }
  async fillAssistantForm({
    name,
    category,
    description,
    instruction,
    sharedWith,
    teams = [],
    piiEnabled = true,
    piiDisabledReason = "",
  }) {
    console.log("[AddAssistantComponent] Starting assistant creation");

    await this.waitForOpen();

    if (name) {
      await this.fillAssistantName(name);
    }

    if (category) {
      await this.selectCategory(category);
    }

    if (description) {
      await this.fillDescription(description);
    }

    if (instruction) {
      await this.fillInstructions(instruction);
    }

    if (sharedWith) {
      await this.selectSharedWith(sharedWith);
    }

    if (sharedWith === "Share only with Team" && teams.length > 0) {
      await this.selectTeams(teams);
    }

    await this.setPiiRedaction(piiEnabled, piiDisabledReason);

    //await this.submit(options);
  }
}
