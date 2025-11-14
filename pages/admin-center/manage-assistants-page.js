export class ManageAssistantsPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;

    // --- Common UI Elements ---
    this.searchBox = page.locator('input[type="text"]').first();
    this.addAssistantBtn = page.getByRole("button", { name: "Add Assistant" });
    this.removeAssistantconfirmationBtn = page.getByRole("button", { name: "Remove" });

    // --- Assistant Form Fields (Modal) ---
    this.assistantName = page.locator("#assistantName");
    this.category = page.locator("#category");
    this.description = page.locator("#description");
    this.instructions = page.locator("#instructions");
    this.model = page.locator("#model");
    this.sharedWith = page.locator("#shareWith");
    this.addBtn = page.getByRole("button", { name: "Add", exact: true });
    this.updateBtn = page.getByRole("button", { name: "Update", exact: true });
  }

  // -------------------
  // Assistant List Actions
  // -------------------

  async searchAssistant(assistantName) {
    await this.searchBox.waitFor({ state: "visible" });
    await this.searchBox.fill(assistantName);
    await this.searchBox.press("Enter");
    await this.page.waitForTimeout(2000);
  }

  async getFirstAssistantName() {
    const name = await this.page.locator(".divTableRow:nth-of-type(1) div.divTableCell:nth-of-type(2)").textContent();
    return name?.trim() || "";
  }

  async getAssistantRow(assistantName) {
    return this.page.locator("div.divTableRow", { hasText: assistantName }).first();
  }

  async verifyAssistantFields(name, description, instruction) {
    console.log(`Searching and opening edit modal for assistant: ${name}`);
    await this.searchAssistant(name);

    const row = await this.getAssistantRow(name);
    await row.locator("i.fa-pen-to-square").click();

    await this.assistantName.waitFor({ state: "visible" });

    const rowName = (await this.assistantName.inputValue()).trim();
    const rowDescription = (await this.description.inputValue()).trim();
    const rowInstruction = (await this.instructions.inputValue()).trim();

    if (rowName !== name.trim()) {
      throw new Error(`Expected name "${name}", got "${rowName}"`);
    }
    if (rowDescription !== description.trim()) {
      throw new Error(`Expected description "${description}", got "${rowDescription}"`);
    }
    if (rowInstruction !== instruction.trim()) {
      throw new Error(`Expected instruction "${instruction}", got "${rowInstruction}"`);
    }

    await this.page.locator(".modal-content button.btn-close").click();
  }

  /**
   * Verifies that all fields in the edit modal for a given assistant are not null/empty
   * @param {string} name - Assistant name to search and open
   */
  async verifyAssistantFieldsNotEmpty(name) {
    console.log(`Verifying that fields for assistant "${name}" are not empty`);

    // Open the edit modal
    await this.searchAssistant(name);
    const row = await this.getAssistantRow(name);
    await row.locator("i.fa-pen-to-square").click();

    await this.assistantName.waitFor({ state: "visible" });

    // Get values
    const assistantNameValue = (await this.assistantName.inputValue()).trim();
    const categoryValue = (await this.category.inputValue()).trim();
    const descriptionValue = (await this.description.inputValue()).trim();
    const instructionsValue = (await this.instructions.inputValue()).trim();

    // Assert not empty
    if (!assistantNameValue) {
      throw new Error("Assistant Name is empty");
    }
    if (!categoryValue) {
      throw new Error("Category is empty");
    }
    if (!descriptionValue) {
      throw new Error("Description is empty");
    }
    if (!instructionsValue) {
      throw new Error("Instructions are empty");
    }

    console.log("All fields are populated for assistant:", name);

    // Close modal
    await this.page.locator(".modal-content button.btn-close").click();
  }

  async addAssistant(name, category, description, instruction, model, sharedWith, teams = []) {
    console.log(`➕ Adding assistant: ${name}`);
    await this.addAssistantBtn.click();

    await this.assistantName.fill(name);
    if (category) {
      await this.category.selectOption(category);
    }
    if (description) {
      await this.description.fill(description);
    }
    if (instruction) {
      await this.instructions.fill(instruction);
    }
    if (model) {
      await this.model.selectOption(model);
    }
    if (sharedWith) {
      await this.sharedWith.selectOption(sharedWith);
    }

    for (const teamName of teams) {
      const teamCheckbox = this.page.locator(`input#${teamName}`);
      await teamCheckbox.waitFor({ state: "visible" });
      await teamCheckbox.check();
    }

    await this.addBtn.click();
    await this.addBtn.waitFor({ state: "hidden" });
  }

  async updateAssistant(name, newDescription, newInstruction, newModel) {
    console.log(`Updating assistant: ${name}`);
    await this.searchAssistant(name);

    const row = await this.getAssistantRow(name);
    await row.locator("i.fa-pen-to-square").click();

    if (newDescription) {
      await this.description.fill(newDescription);
    }
    if (newInstruction) {
      await this.instructions.fill(newInstruction);
    }
    if (newModel) {
      await this.model.selectOption(newModel);
    }

    await this.updateBtn.waitFor({ state: "visible" });
    await this.updateBtn.click();
    await this.updateBtn.waitFor({ state: "hidden" });
  }

  async deleteAssistant(name) {
    console.log(`Deleting assistant: ${name}`);
    await this.searchAssistant(name);
    const row = await this.getAssistantRow(name);
    const deleteBtn = row.getByTestId("delete-assistant-icon");
    await deleteBtn.waitFor({ state: "visible" });
    await deleteBtn.click();

    // Confirm delete modal
    const removeBtn = this.page.getByRole("button", { name: "Remove" });
    await removeBtn.waitFor({ state: "visible" });
    await removeBtn.click();
  }
}
