/**
 * Represents the Assistant library section of the web application.
 * Provides methods to interact with elements within the library.
 */

export class AssistantLibrary {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.homeBtn = page.getByTestId("home-button").first();
    this.searchInput = page.getByTestId("search-bar-input");
    this.searchClearBtn = page.getByTestId("search-bar-clear-button");
    this.libraryGroups = page.getByTestId("assistant-library-groups");
    this.groupByDropdown = page
      .getByTestId("assistant-library-group-by")
      .or(page.getByRole("button", { name: /group by/i }));
    this.createBtn = page.getByTestId("create-assistant-button");
    this.assistantCards = page.getByTestId("assistant-card");
    // No data-testid on library container — using Tailwind utility class as selector
    this.libraryContainer = page.locator(".bg-canvas-bg");

    // Home screen banner — no data-testid on Banner component; using Tailwind class (same pattern as libraryContainer)
    this.homeBanner = page.locator(".bg-cnx-banner-blue");
    this.bannerCloseButton = page.getByRole("button", { name: "Close banner" });
  }

  /**
   * This method would select provided assistant from the assistant library.
   * @param assistantName - assistantName
   */
  async selectAssistantFromLibrary(assistantName) {
    await this.page.waitForLoadState("domcontentloaded");
    const assistantLibraryBtn = this.page.getByTestId("home-button").first();
    await assistantLibraryBtn.waitFor({ state: "visible" });
    await assistantLibraryBtn.click();

    const searchInput = this.page.getByTestId("search-bar-input");
    await searchInput.waitFor({ state: "visible", timeout: 15000 });
    await searchInput.clear();
    await searchInput.pressSequentially(assistantName, { delay: 30 });

    const assistantCard = this.page.getByTestId("assistant-card").filter({ hasText: assistantName }).first();
    await assistantCard.waitFor({ state: "visible", timeout: 15000 });
    await assistantCard.click();
  }

  /**
   * Reloads the page and searches for the assistant in the library, retrying up to maxRetries times
   * if the assistant card is not found. Useful after creating a new assistant where backend
   * propagation may delay the assistant appearing in the list.
   *
   * The assistant list is backed by a 3-tier cache (LRU → Redis → MongoDB).
   * After an assistant is created via API, there can be a multi-second delay
   * before the LRU/Redis caches are invalidated and the new assistant appears
   * in the GET /api/assistants/v2/ response. The exponential backoff between
   * retries gives the cache enough time to propagate.
   *
   * @param {string} assistantName - The name of the assistant to find and select
   * @param {number} maxRetries - Maximum number of reload attempts (default: 8)
   */
  async reloadAndSelectAssistant(assistantName, maxRetries = 8) {
    // Use data-testid locator (matches AssistantCard.tsx) instead of fragile
    // Tailwind CSS class selectors that break when styling changes.
    const assistantCard = this.page.getByTestId("assistant-card").filter({ hasText: assistantName }).first();

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      console.log(`[reloadAndSelectAssistant] Attempt ${attempt}/${maxRetries} — reloading page...`);

      // Set up the response listener BEFORE reload so it captures the
      // /api/assistants response that fires during page load. Previously
      // the listener was created AFTER reload({ waitUntil: "networkidle" }),
      // which meant the response had already arrived and was always missed.
      //
      // The URL filter must match the React app's list call:
      //   GET /api/assistants/v2?endpoint=assistants&limit=100&order=desc
      // but NOT match sub-resource URLs like /api/assistants/v2/tools,
      // /api/assistants/v2/documents, or /api/assistants/v2/<id>.
      const isAssistantListUrl = (url) => {
        const parsed = new URL(url);
        return parsed.pathname.endsWith("/api/assistants/v2") || parsed.pathname.endsWith("/api/assistants/v2/");
      };
      const assistantListPromise = this.page
        .waitForResponse((resp) => isAssistantListUrl(resp.url()) && resp.status() === 200, { timeout: 30000 })
        .catch(() => null);

      await this.page.reload({ waitUntil: "domcontentloaded" });

      // Wait for the assistant list API response that was captured during reload.
      // The endpoint returns { data: Assistant[], first_id, last_id, has_more }
      // — the array is nested under .data, NOT the top-level response.
      const assistantListResp = await assistantListPromise;
      if (assistantListResp) {
        try {
          const respUrl = assistantListResp.url();
          const body = await assistantListResp.json();
          const assistants = Array.isArray(body) ? body : Array.isArray(body?.data) ? body.data : [];
          const found = assistants.some((a) => a.name === assistantName);
          console.log(`[reloadAndSelectAssistant] Captured URL: ${respUrl}`);
          console.log(
            `[reloadAndSelectAssistant] Assistant list API returned ${assistants.length} assistants, target "${assistantName}" ${found ? "FOUND" : "NOT in list"}`
          );
          if (!found) {
            console.log(`[reloadAndSelectAssistant] Assistant not in API response, retrying...`);
            continue;
          }
        } catch {
          console.log(`[reloadAndSelectAssistant] Could not parse assistant list response, continuing...`);
        }
      } else {
        console.log(`[reloadAndSelectAssistant] Assistant list API response not detected, continuing...`);
      }

      // Wait for network to settle after DOM is ready so card data is hydrated.
      await this.page.waitForLoadState("networkidle").catch(() => {});

      const homeBtn = this.page.getByTestId("home-button").first();
      await homeBtn.waitFor({ state: "visible", timeout: 15000 });
      await homeBtn.click();

      // Use searchAssistant which waits for search bar to be visible and enabled
      await this.searchAssistant(assistantName);

      try {
        await assistantCard.waitFor({ state: "visible", timeout: 10000 });
        console.log(`[reloadAndSelectAssistant] Assistant "${assistantName}" found on attempt ${attempt}`);
        await assistantCard.click();
        return;
      } catch {
        console.log(`[reloadAndSelectAssistant] Assistant card not visible after search, retrying...`);
        const searchInput = this.page.getByTestId("search-bar-input");
        await searchInput.clear();
      }
    }

    throw new Error(`Assistant "${assistantName}" was not found in the library after ${maxRetries} reload attempts`);
  }

  async editAssistant(assistantName) {
    console.log("Edit the assistant");
    await this.searchAssistant(assistantName);
    await this.page
      .locator('button[id*="headlessui-menu-button-"]')
      .nth(1)
      .waitFor({ state: "visible", timeout: 15000 });
    await this.page.locator('button[id*="headlessui-menu-button-"]').nth(1).click();
    await this.page.getByRole("menuitem", { name: "Edit" }).waitFor({ state: "visible", timeout: 10000 });
    await this.page.getByRole("menuitem", { name: "Edit" }).click();
    console.log("Edit assistant form is opened");
  }

  async searchAssistant(assistantName) {
    console.log("Searching assistant");

    const searchInput = this.page.getByTestId("search-bar-input");
    await searchInput.waitFor({ state: "visible", timeout: 15000 });
    await searchInput.waitFor({ state: "attached", timeout: 15000 });
    // Wait until the search bar is enabled (not disabled)
    await this.page.waitForFunction(
      () => {
        const input = document.querySelector("[data-testid='search-bar-input']");
        return input && !input.disabled && !input.readOnly;
      },
      { timeout: 15000 }
    );
    await searchInput.fill(assistantName);
    // Wait for search results to settle after debounce
    await this.page.waitForTimeout(500);

    console.log("Found assistant");
  }
  /**
   * Checks whether an assistant with the given name exists in the library.
   * Navigates to the library, searches, and returns true/false without throwing.
   * @param {string} assistantName - The assistant name to search for
   * @param {number} [timeout=10000] - Max time to wait for the card to appear
   * @returns {Promise<boolean>}
   */
  async isAssistantInLibrary(assistantName, timeout = 10000) {
    const homeBtn = this.page.getByTestId("home-button").first();
    await homeBtn.waitFor({ state: "visible", timeout: 10000 });
    await homeBtn.click();

    const searchInput = this.page.getByTestId("search-bar-input");
    await searchInput.waitFor({ state: "visible", timeout: 10000 });
    await searchInput.clear();
    await searchInput.pressSequentially(assistantName, { delay: 30 });

    const assistantCard = this.page.getByTestId("assistant-card").filter({ hasText: assistantName }).first();

    return await assistantCard
      .waitFor({ state: "visible", timeout })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * This method will delete the private assistant
   * @param {string} assistantName - assistant name
   */
  async deleteAssistant(assistantName) {
    await this.page.reload();
    await this.page.waitForLoadState("domcontentloaded");
    const homeBtn = this.page.getByTestId("home-button").first();
    await homeBtn.waitFor({ state: "visible", timeout: 15000 });
    await homeBtn.click();

    await this.searchAssistant(assistantName);
    // Wait for the assistant card menu button to be visible after search results settle
    const menuButton = this.page.getByTestId("assistant-card-menu-button").first();
    await menuButton.waitFor({ state: "visible", timeout: 15000 });
    console.log("clicking on the 3 dots card");
    await menuButton.click();
    console.log("clicked on the 3 dots card");
    await this.page.getByTestId("delete-assistant-button").first().click();
    await this.page.getByTestId("selection-dialog-close").click();
    console.log("deleted assistant: " + assistantName);
  }

  /**
   * Returns the first group header element in the library (e.g., "Featured").
   */
  getFirstGroupHeader() {
    return this.page.locator("[data-testid^='groupNameHeader-']").first();
  }

  /**
   * Returns the data-testid attribute of the first group header.
   * @returns {Promise<string>}
   */
  async getFirstGroupName() {
    const header = this.getFirstGroupHeader();
    await header.waitFor({ state: "visible", timeout: 10000 });
    return await header.getAttribute("data-testid");
  }

  /**
   * Navigates to the assistant library by clicking the home button.
   */
  async navigateToLibrary() {
    const homeBtn = this.page.getByTestId("home-button").first();
    await homeBtn.click();
    await this.page.getByTestId("search-bar-input").waitFor({ state: "visible", timeout: 10000 });
  }

  /**
   * Searches for assistants in the library search bar and waits for results to update.
   * @param {string} term - The search term to enter
   * @returns {Promise<number>} The count of visible assistant cards after search
   */
  async searchLibrary(term) {
    await this.searchInput.waitFor({ state: "visible", timeout: 10000 });
    const countBefore = await this.assistantCards.count();
    await this.searchInput.clear();
    await this.searchInput.pressSequentially(term, { delay: 30 });
    await this._waitForCardCountToChange(countBefore);
    return await this.assistantCards.count();
  }

  /**
   * Clears the search bar and waits for the full card list to restore.
   */
  async clearSearch() {
    const countBefore = await this.assistantCards.count();
    const clearBtn = this.searchClearBtn;
    const isVisible = await clearBtn.isVisible().catch(() => false);
    if (isVisible) {
      await clearBtn.click();
    } else {
      await this.searchInput.clear();
    }
    await this._waitForCardCountToChange(countBefore);
  }

  /**
   * Waits for the assistant card count to change from a known value, then stabilize.
   * @param {number} previousCount - The card count before the action that triggers change
   * @param {number} [timeout=5000] - Maximum time to wait in ms
   */
  async _waitForCardCountToChange(previousCount, timeout = 5000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      await this.page.waitForTimeout(150);
      const count = await this.assistantCards.count();
      if (count !== previousCount) {
        await this.page.waitForTimeout(200);
        return;
      }
    }
  }

  /**
   * Returns the computed background color of the library container.
   * @returns {Promise<string>} The CSS background-color value (e.g., "rgb(255, 255, 255)")
   */
  async getLibraryBackgroundColor() {
    await this.libraryContainer.first().waitFor({ state: "visible" });
    return await this.libraryContainer.first().evaluate((el) => getComputedStyle(el).backgroundColor);
  }

  /**
   * Checks if the Group By dropdown is visible in the library view.
   * @returns {Promise<boolean>} True if the dropdown is visible
   */
  async isGroupByDropdownVisible() {
    return await this.groupByDropdown
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Returns the count of visible assistant cards in the library view.
   * @returns {Promise<number>}
   */
  async getAssistantCardCount() {
    const cards = this.page.locator("div[data-testid='assistant-card']");
    await cards.first().waitFor({ state: "visible" });
    return await cards.count();
  }

  /**
   * Returns a locator for assistant cards, optionally filtered by text.
   * @param {string} [filterText] - Optional text to filter cards by
   * @returns {import('@playwright/test').Locator}
   */
  getAssistantCards(filterText) {
    const cards = this.page.locator("div[data-testid='assistant-card']");
    return filterText ? cards.filter({ hasText: filterText }) : cards;
  }

  /**
   * Returns the names of category/team tabs visible in the library.
   * @returns {Promise<string[]>}
   */
  async getLibraryTabNames() {
    await this.assistantCards.first().waitFor({ state: "visible", timeout: 10000 });
    const headings = this.page.locator("h2");
    const count = await headings.count();
    const names = [];
    for (let i = 0; i < count; i++) {
      const text = await headings.nth(i).textContent();
      if (text?.trim()) {
        names.push(text.trim());
      }
    }
    return names;
  }

  /**
   * Clicks a library tab by name (e.g., "Featured", "CX", "General").
   * @param {string} tabName
   */
  async clickLibraryTab(tabName) {
    const navLink = this.page.locator("navigation a, nav a").filter({ hasText: new RegExp(`^${tabName}$`) });
    const heading = this.page.locator(`h2`).filter({ hasText: new RegExp(`^${tabName}$`) });
    const linkVisible = await navLink
      .first()
      .isVisible()
      .catch(() => false);
    if (linkVisible) {
      await navLink.first().click();
      console.log(`Clicked library nav link: ${tabName}`);
    } else {
      await heading.first().waitFor({ state: "visible", timeout: 10000 });
      await heading.first().scrollIntoViewIfNeeded();
      console.log(`Scrolled to library group heading: ${tabName}`);
    }
  }

  /**
   * Searches for an assistant in the library and opens its edit form via the 3-dot card menu.
   * Only works for assistants owned by the current user (3-dot menu only appears for authors).
   * @param {string} assistantName - The name of the assistant to edit.
   */
  async editAssistantFromLibrary(assistantName) {
    await this.navigateToLibrary();

    // Dismiss unsaved changes confirmation dialog if it appears
    const editConfirmBtn = this.page.getByRole("dialog").getByRole("button", { name: "Edit", exact: true });
    const dialogVisible = await editConfirmBtn
      .waitFor({ state: "visible", timeout: 3000 })
      .then(() => true)
      .catch(() => false);
    if (dialogVisible) {
      await editConfirmBtn.click();
      console.log("Dismissed unsaved changes confirmation dialog");
    }

    // Search with retry — newly created assistants may not be indexed immediately
    const targetCard = this.page.getByTestId("assistant-card").filter({ hasText: assistantName }).first();
    for (let attempt = 1; attempt <= 4; attempt++) {
      await this.searchAssistant(assistantName);
      const found = await targetCard
        .waitFor({ state: "visible", timeout: 5000 })
        .then(() => true)
        .catch(() => false);
      if (found) {
        break;
      }
      console.log(`[editAssistantFromLibrary] Card not found on attempt ${attempt}/4 — reloading library...`);
      await this.navigateToLibrary();
    }
    await targetCard.waitFor({ state: "visible", timeout: 10000 });

    const cardMenuBtn = targetCard.getByTestId("assistant-card-menu-button");
    await cardMenuBtn.waitFor({ state: "visible" });
    await cardMenuBtn.click();

    const editMenuItem = this.page.getByTestId("assistant-card-edit-menu-item").first();
    await editMenuItem.waitFor({ state: "visible" });
    await editMenuItem.click();

    // Handle edit confirmation dialog that appears when another assistant panel is already open
    const postClickConfirmBtn = this.page.getByRole("dialog").getByRole("button", { name: "Edit", exact: true });
    const postClickDialogVisible = await postClickConfirmBtn
      .waitFor({ state: "visible", timeout: 3000 })
      .then(() => true)
      .catch(() => false);
    if (postClickDialogVisible) {
      await postClickConfirmBtn.click();
    }

    await this.expandAssistantBuilderIfCollapsed();

    // Wait for the edit form to load the correct assistant
    const nameInput = this.page.getByTestId("assistant-name-input");
    await nameInput.waitFor({ state: "visible", timeout: 10000 });
    await this.page.waitForFunction(
      (expected) => {
        const input = document.querySelector("[data-testid='assistant-name-input']");
        return input && input.value === expected;
      },
      assistantName,
      { timeout: 10000 }
    );
    console.log(`Opened edit form for assistant: ${assistantName}`);
  }

  /**
   * Finds the first system-created assistant card (one without a 3-dot menu).
   * @returns {Promise<string|null>} The card name, or null if none found.
   */
  async findSystemAssistantCard() {
    const allCards = this.getAssistantCards();
    await allCards.first().waitFor({ state: "visible" });
    const cardCount = await allCards.count();

    for (let i = 0; i < cardCount; i++) {
      const card = allCards.nth(i);
      const menuBtn = card.getByTestId("assistant-card-menu-button");
      const hasMenu = await menuBtn.isVisible().catch(() => false);
      if (!hasMenu) {
        const cardName = await card.locator("h3").first().textContent();
        console.log(`Found system-created assistant: "${cardName}" (no 3-dot menu)`);
        return cardName;
      }
    }
    return null;
  }

  /**
   * Checks if the 3-dot menu button is visible on a specific assistant card.
   * @param {string} assistantName - The name of the assistant card to check
   * @returns {Promise<boolean>} True if the menu button is visible
   */
  async isCardMenuVisible(assistantName) {
    const card = this.getAssistantCards(assistantName).first();
    await card.waitFor({ state: "visible" });
    const menuBtn = card.getByTestId("assistant-card-menu-button");
    return await menuBtn.isVisible().catch(() => false);
  }

  /**
   * Checks whether the search bar clear (X) button has the visible opacity class.
   * The clear button uses Tailwind opacity-0/opacity-100 for visibility,
   * so we check the CSS class directly for reliability.
   * @returns {Promise<boolean>} True if the clear button has opacity-100.
   */
  async isSearchBarClearButtonVisible() {
    const classes = await this.searchClearBtn.getAttribute("class");
    return classes !== null && classes.includes("opacity-100");
  }

  /**
   * Clicks the search bar clear (X) button to clear the input text.
   * Waits for the button to have opacity-100 before clicking.
   */
  async clickSearchBarClearButton() {
    await this.page.waitForFunction((selector) => {
      const el = document.querySelector(selector);
      return el && el.classList.contains("opacity-100");
    }, '[data-testid="search-bar-clear-button"]');
    await this.searchClearBtn.click();
    console.log("Clicked search bar clear button");
  }

  /**
   * Gets the current value of the search bar input.
   * @returns {Promise<string>} The current input value.
   */
  async getSearchBarInputValue() {
    return await this.searchInput.inputValue();
  }

  /**
   * Clicks the create assistant (+) button to open the assistant side panel.
   */
  async clickCreateAssistantButton() {
    await this.createBtn.waitFor({ state: "visible" });
    await this.createBtn.click();
    console.log("Clicked create assistant button");
  }

  /**
   * Checks whether the create assistant (+) button is disabled.
   * @returns {Promise<boolean>} True if the button is disabled.
   */
  async isCreateAssistantButtonDisabled() {
    await this.createBtn.waitFor({ state: "attached" });
    return await this.createBtn.isDisabled();
  }

  /**
   * Checks whether the home screen banner is currently visible.
   * Banner only renders if `config.banner.text` is set AND `hasSeenBanner` is not in localStorage.
   * @returns {Promise<boolean>}
   */
  async isBannerVisible() {
    return await this.homeBanner
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Returns the first anchor link inside the banner (rendered via ReactMarkdown).
   * @returns {import('@playwright/test').Locator}
   */
  getBannerLink() {
    return this.homeBanner.locator("a").first();
  }

  /**
   * Removes the `hasSeenBanner` flag from localStorage so the banner re-appears on next load.
   * Must be called before a page reload to ensure banner is visible in tests.
   * @returns {Promise<void>}
   */
  async clearBannerSeenFlag() {
    await this.page.evaluate(() => localStorage.removeItem("hasSeenBanner"));
    console.log("Cleared hasSeenBanner localStorage flag");
  }

  async expandAssistantBuilderIfCollapsed() {
    // After clicking "Create Assistant", React must update conversation.endpoint before
    // the builder nav link renders. Wait for the accordion button to exist (any state)
    // before checking whether it is collapsed — avoids a false-positive "already open"
    // when the element simply hasn't rendered yet.
    const anyBuilderBtn = this.page.locator('button[data-testid="assistant-builder-button"]');
    await anyBuilderBtn.waitFor({ state: "visible", timeout: 15000 });

    const builderToggle = this.page.locator('div[data-state="closed"] button[data-testid="assistant-builder-button"]');
    const isCollapsed = await builderToggle.isVisible();

    if (isCollapsed) {
      console.log("Assistant builder section is closed, opening it now...");
      await builderToggle.click();
      console.log("Assistant builder section is now open.");
    } else {
      console.log("Assistant builder section is already open.");
    }
  }

  /**
   * Navigates to the library, clicks Create Assistant, and expands the builder panel.
   * Consolidates the 4-line setup sequence that appears at the start of every
   * assistant-creation test.
   * @returns {Promise<void>}
   */
  async openAssistantBuilder() {
    await this.navigateToLibrary();
    await this.createBtn.waitFor({ state: "visible" });
    await this.createBtn.click();
    await this.expandAssistantBuilderIfCollapsed();
  }
}
