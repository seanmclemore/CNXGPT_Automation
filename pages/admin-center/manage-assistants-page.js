import { PaginationComponent } from "../../components/admin-center/pagination-component";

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

    // --- Pagination Selectors
    this.paginationSelectors = {
      nextButton: (page) => page.getByTestId("next-button-manage-assistants-pagination"),
      prevButton: (page) => page.getByTestId("go-previous-page-button-manage-assistants-pagination"),
      firstButton: (page) => page.getByTestId("go-first-page-button-manage-assistants-pagination"),
      lastButton: (page) => page.getByTestId("last-page-button-manage-assistants-pagination"),
      currentPageNumber: (page) => () => page.locator("li.page-item.active > button.page-link"),
      goToPageInput: (page) => page.getByTestId("go-to-page-button-manage-assistants-pagination"),
      itemsPerPageInput: (page) => page.getByTestId("change-page-size-selection-manage-assistants-pagination"),
      updateItemsPerPageBtn: (page) => page.getByTestId("update-page-size-button-manage-assistants-pagination"),
      pageButtons: (page) => page.getByTestId(/^go-to-page-button-manage-assistants-pagination-/),
    };

    // lazy init for PaginationComponent
    this.pagination = null;
  }

  // -------------------
  // Column Header Helpers
  // -------------------

  /**
   * Returns a locator for a specific column header in the manage assistants table.
   * @param {string} columnName - The visible text of the column header
   * @returns {import('@playwright/test').Locator}
   */
  getColumnHeaderLocator(columnName) {
    return this.page.locator("div.divTableHead", { hasText: columnName }).first();
  }

  // -------------------
  // Assistant List Actions
  // -------------------

  async openAddAssistant() {
    await this.addAssistantBtn.waitFor({ state: "visible" });
    await this.addAssistantBtn.click();
  }

  async searchAssistant(assistantName) {
    await this.searchBox.waitFor({ state: "visible" });

    // Register the watcher BEFORE fill so the debounced search request is captured
    // even if it fires after networkidle would have resolved.
    // Use a broad URL filter (/api/) rather than the specific search endpoint URL.
    // The admin-center search API may use a different path than the chat API (/api/assistants/v2).
    // A broad filter catches any background GET (e.g., the initial table-load response) and
    // prevents blocking indefinitely when the search is client-side only.
    const searchSettled = this.page
      .waitForResponse((resp) => resp.url().includes("/api/") && resp.ok() && resp.request().method() === "GET", {
        timeout: 10000,
      })
      .catch(() => null); // Graceful no-op if search is client-side (no network call)

    await this.searchBox.fill(assistantName);
    await this.searchBox.press("Enter");
    await searchSettled;
  }

  async getAssistantRow(assistantName) {
    // Use the broad div.divTableRow selector (no divTableBody scope) so that newly-created
    // or pending rows — which may be rendered outside divTableBody in some environments —
    // are also matched. div.divTableBody > div.divTableRow is too restrictive here.
    const row = this.page.locator("div.divTableRow", { hasText: assistantName }).first();
    await row.waitFor({ state: "visible", timeout: 15000 });
    return row;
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

  async openEditForFirstAssistant(name = "editAssistant1") {
    console.log(`openEditForFirstAssistant(): clicking on edit assistant: ${name}`);
    await this.searchAssistant(name);
    const row = await this.getAssistantRow(name);
    const editBtn = row.getByTestId("edit-assistant-icon");
    await editBtn.waitFor({ state: "visible", timeout: 15000 });
    await editBtn.click();

    const editTitle = this.page.getByRole("heading", { name: /edit assistant/i });
    await editTitle.waitFor({ state: "visible" });
    console.log(`openEditForFirstAssistant(): opened edit window and returned assistant: ${name}`);
    return name;
  }

  /**
   * Test fast typing for any input field in the Edit Assistant modal
   * @param {string} assistantName - Name of the assistant to edit
   * @param {string} fieldSelector - CSS selector of the input field
   * @param {string} text - Text to type fast
   * @returns {object} - { expected, actual }
   */
  async testFastTyping(assistantName, fieldSelector, text) {
    const inputField = this.page.locator(fieldSelector);
    await inputField.waitFor({ state: "visible" });
    await inputField.fill("");
    // Type fast
    for (const char of text) {
      await inputField.type(char, { delay: 10 });
    }

    // Get the final value typed
    const finalValue = await inputField.inputValue();

    return { expected: text, actual: finalValue };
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

  // ===========================
  // Pagination Methods
  // ===========================
  getPagination() {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    return this.pagination;
  }

  async goToPage(pageNumber) {
    await this.getPagination().goToPage(pageNumber);
  }

  async nextPage() {
    await this.getPagination().goToNextPage();
  }

  async prevPage() {
    await this.getPagination().goToPreviousPage();
  }

  async goToFirstPage() {
    await this.getPagination().goToFirstPage();
  }

  async goToLastPage() {
    await this.getPagination().goToLastPage();
  }

  async getCurrentPageNumber() {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    return await this.pagination.getCurrentPageNumber();
  }

  async getTotalPages() {
    return await this.getPagination().getTotalPages();
  }

  async getItemsPerPage() {
    return await this.getPagination().getItemsPerPage();
  }

  async changeItemsPerPage(count) {
    await this.getPagination().changeItemsPerPage(count);
  }

  async getCurrentRowCount() {
    return await this.page.locator("div.divTableBody > div.divTableRow").count();
  }
}
