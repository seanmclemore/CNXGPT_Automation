//@ts-check
/**
 * MemorySettings — Page Object for the Memory tab inside the Settings dialog.
 *
 * Owns: opening the Settings dialog, switching to the Memory tab, and the
 * Memory tab's add form, list, edit/save/cancel, delete confirmation, empty
 * state, loading, and error states.
 *
 * Source UI: client/src/components/Nav/SettingsTabs/Memory/Memory.tsx and
 * MemoryRow.tsx in CNXChatGPT.
 */
export class MemorySettings {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.memoryApiPattern = "**/api/memory**";

    // Settings dialog open path
    this.profile = page.getByTestId("nav-user");
    this.settingsLink = page.getByTestId("nav-settings-link");
    this.settingsDialog = page.getByRole("dialog");
    // Radix DialogPrimitive.Close renders a native button whose accessible
    // name comes from an <span className="sr-only">Close</span> child (see
    // client/src/components/ui/Dialog.tsx). That name is not localized in
    // Dialog.tsx itself, so role+name is stable here. Prefer a testid if one
    // lands on the dialog close button in the future.
    this.settingsDialogClose = this.settingsDialog.getByRole("button", { name: "Close" });

    // The Memory tab trigger has no data-testid. Use tab position (General,
    // Speech, Memory) so this stays stable across locale changes.
    this.memoryTabTrigger = this.settingsDialog.getByRole("tab").nth(2);

    // Memory tab content
    this.memoryTabContent = page.getByTestId("memory-tab-content");
    this.addInput = page.getByTestId("memory-add-input");
    this.addSubmit = page.getByTestId("memory-add-submit");
    this.addCategoryDropdown = page.getByTestId("memory-add-category");

    this.memoryList = page.getByTestId("memory-list");
    this.emptyState = page.getByTestId("memory-empty-state");
    this.emptyStateText = this.memoryTabContent.getByText(/no memories/i).first();
    this.loadingIndicator = page.getByTestId("memory-loading");
    this.errorState = page.getByTestId("memory-error");
    this.errorStateText = this.memoryTabContent.getByText(/could not load memories/i).first();
    this.errorRetryButton = this.memoryTabContent.getByRole("button", { name: /retry/i });
  }

  /**
   * Opens the Settings dialog. No-ops if already open.
   */
  async openSettingsDialog() {
    if (await this.settingsDialog.isVisible().catch(() => false)) {
      return;
    }
    await this.profile.waitFor({ state: "visible" });
    await this.profile.click();
    await this.settingsLink.waitFor({ state: "visible", timeout: 5000 });
    await this.settingsLink.click();
    await this.settingsDialog.waitFor({ state: "visible", timeout: 5000 });
  }

  /**
   * Closes the Settings dialog by clicking the X button. No-ops if not open.
   */
  async closeSettingsDialog() {
    if (!(await this.settingsDialog.isVisible().catch(() => false))) {
      return;
    }
    await this.settingsDialogClose.click({ timeout: 5000 });
    await this.settingsDialog.waitFor({ state: "hidden", timeout: 5000 });
  }

  /**
   * Opens the Settings dialog and switches to the Memory tab.
   * Waits for either the memory list, empty state, loading, or error state to
   * confirm the tab has rendered.
   */
  async openMemoryTab() {
    await this.openSettingsDialog();
    await this.memoryTabTrigger.waitFor({ state: "visible", timeout: 5000 });
    await this.memoryTabTrigger.click();
    await this.memoryTabContent.waitFor({ state: "visible", timeout: 5000 });
    // Wait until the data fetch resolves (loading spinner disappears) so that
    // either list / empty / error is rendered before tests interact.
    await this.loadingIndicator.waitFor({ state: "hidden", timeout: 15000 }).catch(() => {});
  }

  /**
   * Selects a memory category from the add form's dropdown.
   * The Dropdown component applies its `testId` prop directly to the Listbox
   * button (see client/src/components/ui/Dropdown.tsx) — there is no inner
   * "dropdown-menu" element, so we click the testid'd locator itself.
   * @param {"preference"|"identity"|"context"|"project"} category
   */
  async selectAddCategory(category) {
    await this.addCategoryDropdown.waitFor({ state: "visible", timeout: 5000 });
    await this.addCategoryDropdown.click();
    // Listbox.Option renders no data-testid and its visible label is a
    // localized string (com_nav_memory_category_*), so role+name would break
    // in non-English locales. `data-theme` is the option's stable
    // machine-readable value ("preference" | "identity" | "context" |
    // "project") set by Dropdown.tsx — see client/src/components/ui/Dropdown.tsx.
    const option = this.page.locator(`[data-theme="${category}"]`);
    await option.waitFor({ state: "visible", timeout: 5000 });
    await option.click();
    // Listbox closes on selection — wait for the options panel to detach so
    // subsequent clicks aren't swallowed by the open listbox.
    await option.waitFor({ state: "hidden", timeout: 5000 }).catch(() => {});
  }

  /**
   * Fills the add form and submits a new memory fact.
   * Waits for the input to clear after a successful POST.
   * @param {{fact: string, category?: "preference"|"identity"|"context"|"project"}} params
   */
  async addMemory({ fact, category }) {
    await this.addInput.waitFor({ state: "visible", timeout: 5000 });
    await this.addInput.fill(fact);
    if (category) {
      await this.selectAddCategory(category);
    }
    await this.addSubmit.waitFor({ state: "visible" });
    await this.addSubmit.click();
    // Wait for the input to clear — signals the POST succeeded and the row is in the list.
    // Pass the element handle directly to avoid a raw CSS string in the browser context.
    await this.addInput.waitFor({ state: "visible", timeout: 5000 });
    const inputHandle = await this.addInput.elementHandle();
    await this.page.waitForFunction((el) => el.value === "", inputHandle, { timeout: 10000 }).catch(() => {});
  }

  /**
   * Returns the memory row locator that contains the given fact text.
   * @param {string} factText
   * @returns {import('@playwright/test').Locator}
   */
  getRowByFact(factText) {
    return this.memoryList.locator("li[data-testid^='memory-row-']").filter({ hasText: factText });
  }

  /**
   * Returns the memory row locator for a specific memoryId.
   * @param {string} memoryId
   * @returns {import('@playwright/test').Locator}
   */
  getRowById(memoryId) {
    return this.page.getByTestId(`memory-row-${memoryId}`);
  }

  /**
   * Edits a row inline: clicks edit, replaces the fact text, and saves.
   * @param {string} memoryId
   * @param {string} newFact
   */
  async editMemory(memoryId, newFact) {
    const editBtn = this.page.getByTestId(`memory-edit-${memoryId}`);
    await editBtn.waitFor({ state: "visible", timeout: 5000 });
    await editBtn.click();

    const editInput = this.page.getByTestId(`memory-edit-input-${memoryId}`);
    await editInput.waitFor({ state: "visible", timeout: 5000 });
    await editInput.fill(newFact);

    const saveBtn = this.page.getByTestId(`memory-save-${memoryId}`);
    await saveBtn.click();
    // Edit form collapses on success.
    await editInput.waitFor({ state: "hidden", timeout: 10000 });
  }

  /**
   * Clicks the trash icon to request deletion (shows the confirm panel).
   * @param {string} memoryId
   */
  async requestDelete(memoryId) {
    const trashBtn = this.page.getByTestId(`memory-delete-${memoryId}`);
    await trashBtn.waitFor({ state: "visible", timeout: 5000 });
    await trashBtn.click();
    await this.page.getByTestId(`memory-delete-confirm-${memoryId}`).waitFor({ state: "visible", timeout: 5000 });
  }

  /**
   * Confirms a previously requested deletion. Waits for the row to be removed.
   * @param {string} memoryId
   */
  async confirmDelete(memoryId) {
    const confirmBtn = this.page.getByTestId(`memory-delete-confirm-button-${memoryId}`);
    await confirmBtn.waitFor({ state: "visible", timeout: 5000 });
    await confirmBtn.click();
    await this.getRowById(memoryId).waitFor({ state: "hidden", timeout: 10000 });
  }

  /**
   * Cancels a previously requested deletion without removing the memory.
   * Waits for the confirmation panel to close.
   * @param {string} memoryId
   */
  async cancelDelete(memoryId) {
    const cancelBtn = this.page.getByTestId(`memory-delete-cancel-${memoryId}`);
    await cancelBtn.waitFor({ state: "visible", timeout: 5000 });
    await cancelBtn.click();
    await this.page.getByTestId(`memory-delete-confirm-${memoryId}`).waitFor({ state: "hidden", timeout: 5000 });
  }

  /**
   * Returns true when the error state element is visible in the Memory tab.
   * @returns {Promise<boolean>}
   */
  async isErrorStateVisible() {
    const byTestId = await this.errorState
      .waitFor({ state: "visible", timeout: 8000 })
      .then(() => true)
      .catch(() => false);
    if (byTestId) {
      return true;
    }
    const byText = await this.errorStateText
      .waitFor({ state: "visible", timeout: 3000 })
      .then(() => true)
      .catch(() => false);
    if (byText) {
      return true;
    }
    return await this.errorRetryButton
      .waitFor({ state: "visible", timeout: 3000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Returns true when the Memory tab trigger is visible inside the Settings dialog.
   * @returns {Promise<boolean>}
   */
  async isMemoryTabVisible() {
    return await this.memoryTabTrigger
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Returns the current visible text label of the Memory tab trigger.
   * Useful for localization tests that compare labels across locale changes.
   * @returns {Promise<string>}
   */
  async getMemoryTabLabel() {
    await this.memoryTabTrigger.waitFor({ state: "visible", timeout: 5000 });
    return this.memoryTabTrigger.innerText();
  }

  /**
   * Clicks the Memory tab trigger and waits for the tab panel to appear,
   * but does NOT wait for the loading spinner to resolve.
   * Use this when you need to observe the loading state before data arrives.
   */
  async clickMemoryTab() {
    await this.memoryTabTrigger.waitFor({ state: "visible", timeout: 5000 });
    await this.memoryTabTrigger.click();
    await this.memoryTabContent.waitFor({ state: "visible", timeout: 5000 });
  }

  /**
   * Intercepts all requests to the memory API endpoint via page routing.
   * Encapsulates the raw Playwright page.route call so test files remain
   * free of direct Playwright API usage.
   * @param {(route: import('@playwright/test').Route) => Promise<void>} handler
   */
  async routeMemoryRequest(handler) {
    await this.page.route(this.memoryApiPattern, handler);
  }

  /**
   * Removes the route override for the memory API endpoint.
   */
  async unrouteMemoryRequest() {
    await this.page.unroute(this.memoryApiPattern);
  }

  /**
   * Returns the count of memory rows currently visible in the list.
   * @returns {Promise<number>}
   */
  async countRows() {
    if (!(await this.memoryList.isVisible().catch(() => false))) {
      return 0;
    }
    return await this.memoryList.locator("li[data-testid^='memory-row-']").count();
  }

  /**
   * Returns true when the empty state placeholder is visible.
   * @returns {Promise<boolean>}
   */
  async isEmptyStateVisible() {
    const byTestId = await this.emptyState
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    if (byTestId) {
      return true;
    }
    return await this.emptyStateText
      .waitFor({ state: "visible", timeout: 3000 })
      .then(() => true)
      .catch(() => false);
  }
}
