//@ts-check
/**
 * Represents the left side menu section of the web application.
 * Provides methods to interact with elements within the sidebar.
 * Validate share link for the chat conversation
 * In this class there is a constructor for the LeftSideMenu class
 * Takes a Playwright page object as input
 * Define element locators for various UI elements in the left side menu
 * @author Lalitha
 */

import { expect } from "@playwright/test";

export class LeftSideMenu {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.newChat = page.getByTestId("nav-new-chat-button");
    this.leftSideNavState = page.getByText("Open sidebar").nth(1);
    this.leftChatBtn = page.locator("div[data-testid='edit-menu-button'] button").nth(0);
    this.leftChatMessage = page.locator('(//div[@title="Assistant"]//following::div)[1]');
    this.shareButton = page.locator("button[data-testid='share-button'] svg");
    this.createLink = page.getByRole("button", { name: "Create link" });
    this.copyLink = page.getByRole("button", { name: "Copy link" });
    this.exportLink = page.locator("button#export-share");
    this.updateLink = page.getByText("Update link");
    this.profile = page.getByTestId("nav-user");
    this.logoutButton = page.getByTestId("logout-button");
    this.settingsLink = page.getByTestId("nav-settings-link");
    this.settingsDialog = page.locator("[role='dialog']");
    this.langSelectorContainer = page.getByTestId("lang-selector");
    this.languageDropdownButton = this.langSelectorContainer.locator("[data-testid='dropdown-menu']");
    this.settings = page.getByText("Settings");
    this.manage = page.getByRole("button", { name: "Manage" });
    this.sharedLinks = page.locator("td a[target='_blank']").nth(0);
    this.linkResponseContent = page.getByText("Can you tell me a fun fact?");
    this.headerShareBtn = page.locator("//button[@id='presets-button']");
    this.closeBtn = page.getByRole("button", { name: "Close" });
    // Pinned assistants section
    this.pinnedSection = page.getByTestId("pinned-assistants");
    this.noPinnedMsg = page.getByText("No pinned assistants");
    this.newConversationBtn = page.getByTestId("new-conversation-button");
    // Scrollable container for the conversation list (inside the left nav)
    this.conversationsScrollContainer = page.getByTestId("nav-conversations-scroll");
    // Left nav toggle button (collapses/expands the sidebar)
    this.navToggleButton = page.getByTestId("left-nav-toggle-button");
    // ixHello Customer link inside the user profile menu.
    // Note: NavLinks.tsx passes data-testid (kebab) instead of dataTestId (camelCase) to NavLink,
    // so the rendered element has no data-testid. Using role+name selector as workaround.
    this.ixHelloCustomerMenuLink = page.getByRole("link", { name: "ixHello Customer" });
  }

  /**
   * Opens the Settings dialog and navigates to the Speech tab.
   */
  async openSpeechSettings() {
    await this.profile.waitFor({ state: "visible" });
    await this.profile.click();
    await this.settingsLink.waitFor({ state: "visible", timeout: 5000 });
    await this.settingsLink.click();
    await this.settingsDialog.waitFor({ state: "visible", timeout: 5000 });
    const speechTab = this.settingsDialog.getByRole("tab", { name: /speech/i });
    await speechTab.waitFor({ state: "visible", timeout: 5000 });
    await speechTab.click();
  }

  /**
   * Clicks the left nav toggle button to minimize (collapse) the sidebar.
   * After minimizing, the home button and new conversation button move to the top header.
   */
  async minimizeNav() {
    await this.navToggleButton.waitFor({ state: "visible" });
    await this.navToggleButton.click();
    console.log("Clicked nav toggle to minimize left navigation");
  }

  /**
   * Opens the user profile menu at the bottom of the left sidebar.
   * Waits for the menu items to be visible before returning.
   */
  async openUserProfileMenu() {
    await this.profile.waitFor({ state: "visible" });
    await this.profile.click();
    await this.ixHelloCustomerMenuLink.waitFor({ state: "visible", timeout: 5000 });
    console.log("User profile menu opened");
  }

  /**
   * Opens the user profile menu and clicks the sign-out (logout) button.
   * Waits for navigation away from the app before returning.
   */
  async signOut() {
    await this.profile.waitFor({ state: "visible" });
    await this.profile.click();
    await this.logoutButton.waitFor({ state: "visible", timeout: 5000 });
    await this.logoutButton.click();
    // Wait for the actual redirect destination rather than the current page's load event —
    // B2C logout chains through an intermediate URL before landing on /login.
    await this.page.waitForURL(/\/login/, { timeout: 30000 });
    console.log("Signed out");
  }

  /**
   * Opens the settings dialog and expands the language dropdown.
   */
  async openLanguageSelector() {
    if (!(await this.settingsDialog.isVisible().catch(() => false))) {
      await this.profile.waitFor({ state: "visible", timeout: 30000 });
      await this.profile.evaluate((el) => el.click());
      await this.settingsLink.waitFor({ state: "visible", timeout: 5000 });
      await this.settingsLink.evaluate((el) => el.click());
      await this.settingsDialog.waitFor({ state: "visible", timeout: 5000 });
    }

    await this.langSelectorContainer.waitFor({ state: "visible", timeout: 5000 });
    await this.languageDropdownButton.waitFor({ state: "visible", timeout: 5000 });
    await this.languageDropdownButton.click();
  }

  /**
   * Selects a language option by locale code (e.g. "es", "en", "fr-FR").
   * @param {string} languageCode
   */
  async selectLanguage(languageCode) {
    const option = this.page.locator(`[data-theme="${languageCode}"]`);
    await option.waitFor({ state: "visible", timeout: 5000 });
    await option.scrollIntoViewIfNeeded();
    await option.click();
    await option.waitFor({ state: "hidden", timeout: 5000 }).catch(() => {});
  }

  /**
   * Checks if the ixHello Customer link is visible in the user profile menu.
   * Returns false when ixHelloCustomerURL is not configured in startup config.
   * @returns {Promise<boolean>}
   */
  async isIxHelloCustomerLinkVisible() {
    await this.profile.waitFor({ state: "visible" });
    await this.profile.click();
    return await this.ixHelloCustomerMenuLink
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Opens the user profile menu, clicks the ixHello Customer link, and returns the new tab that opens.
   * Encapsulates the context event capture so tests do not reach into `page.context()` directly.
   * @returns {Promise<import('@playwright/test').Page>} The new page that opened in the new tab.
   */
  async openIxHelloCustomerLinkAndGetNewPage() {
    await this.openUserProfileMenu();
    const pagePromise = this.page.context().waitForEvent("page");
    await this.ixHelloCustomerMenuLink.click();
    const newPage = await pagePromise;
    await newPage.waitForLoadState("load");
    return newPage;
  }

  /**
   * Returns a locator for a pinned assistant by name in the left sidebar.
   * @param {string} assistantName
   * @returns {import('@playwright/test').Locator}
   */
  getPinnedAssistant(assistantName) {
    return this.page.getByTestId("pinned-assistant").filter({ hasText: assistantName });
  }

  /**
   * Clicks the pin/unpin button on a pinned assistant in the left sidebar to unpin it.
   * @param {string} assistantName
   */
  async unpinAssistantFromSidebar(assistantName) {
    const pinned = this.getPinnedAssistant(assistantName);
    const pinBtn = pinned.getByTestId("pinned-assistant-pin");
    await pinBtn.waitFor({ state: "visible" });
    await pinBtn.click();
    console.log(`Unpinned assistant from sidebar: ${assistantName}`);
  }

  /**
   * Returns the text content of all pinned assistants in order.
   * @returns {Promise<string[]>}
   */
  async getPinnedAssistantNames() {
    const items = this.page.getByTestId("pinned-assistant");
    const count = await items.count();
    const names = [];
    for (let i = 0; i < count; i++) {
      const text = await items.nth(i).locator("span.truncate").textContent();
      names.push(text.trim());
    }
    return names;
  }

  /**
   * Unpins all currently pinned assistants in the left sidebar.
   */
  async unpinAllAssistants() {
    const unpinButtons = this.page.getByTestId("pinned-assistant-pin");
    const count = await unpinButtons.count();
    for (let i = count - 1; i >= 0; i--) {
      await unpinButtons.nth(i).click();
      await this.page.waitForLoadState("networkidle");
    }
    if (count > 0) {
      console.log(`Unpinned ${count} assistant(s)`);
    }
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
  async openLeftSideNav() {
    try {
      const leftSideNavOpen = await this.leftSideNavState.isVisible({ timeout: 5000 });
      if (!leftSideNavOpen) {
        console.log("Side navigation is closed, opening it now...");
        await this.leftSideNavState.click();
        console.log("Left side navigation is now open.");
      } else {
        console.log("Left side navigation is already open.");
      }
    } catch (error) {
      console.error("Error while opening left side navigation:", error.message);
    }
  }
  /*
   * This method is to click on new chat window
   * @author Lalitha
   */
  async newChatWindow() {
    try {
      await this.newChat.click();
    } catch (error) {
      console.error("Error clicking new chat button:", error);
    }
  }

  /**
   * Clicks the "new conversation" button in the left sidebar and waits for the
   * chat surface to be ready (prompt textarea visible). Uses the
   * `new-conversation-button` testid that the frontend actually renders — the
   * legacy `newChat`/`newChatWindow` points at a testid (`nav-new-chat-button`)
   * that does not exist in the current client, so it silently no-ops.
   */
  async startNewConversation() {
    await this.newConversationBtn.waitFor({ state: "visible", timeout: 10000 });
    await this.newConversationBtn.click();
    // The chat prompt textarea carries data-testid="text-input" (see
    // client/src/components/Chat/Input/ChatForm.tsx:171). Waiting on it
    // confirms the chat surface is ready before the caller submits.
    await this.page.getByTestId("text-input").waitFor({ state: "visible", timeout: 10000 });
  }

  /*
   * This method is to click on new chat in the left side panel
   * @author Lalitha
   */
  async leftPanelShareLink() {
    try {
      //to do with new chat text logic
      await this.leftChatBtn.click();
      console.log("Clicked on the new chat in the left side panel");
    } catch (error) {
      console.error("Error clicking left chat button:", error);
    }
  }

  /*
   * This method is to click on share button and create link from the
   * new chat in the left side panel
   * @author Lalitha
   */
  async createSharedLink() {
    try {
      await this.page.waitForTimeout(4000);
      await this.shareButton.click();
      await this.createLink.click();
      console.log("Clicked on the shareButton and createLink");
    } catch (error) {
      console.error("Error clicking share or create link button:", error);
    }
  }

  /*
   * This method is to copy the link and open a window to
   * validate the prompt message
   * @author Lalitha
   */
  async copyLinkNewWindow(promptMessage) {
    try {
      await this.copyLink.click();
      const val = await this.page.evaluate(() => navigator.clipboard.readText());
      console.log("Clipboard text:", val);
      const newContext = await this.page.context();
      const newPage = await newContext.newPage();
      await newPage.goto(val);
      await newPage.waitForLoadState();

      const linkResponse = await newPage.locator("text=" + promptMessage);
      await linkResponse.waitFor();
      const capturedText = await linkResponse.innerText();
      console.log("Actual Text : " + capturedText);
      return capturedText;
    } catch (error) {
      console.error("Error finding chat response:", error); // Log the error
    }
  }

  /*
   * This method is to access shared link through user profile by
   * creating the link from the left side menu
   * @param {string} promptText - Capturing the prompt message in UI
   * return prompt message for validation
   * @author Lalitha
   */
  async profileSharedLinkSteps(promptMessage) {
    await this.leftPanelShareLink();
    await this.createSharedLink();
    await this.closeBtn.click();

    const copiedUrl = await this.page.evaluate(() => navigator.clipboard.readText());
    console.log("Clipboard url text:", copiedUrl);

    await this.profile.click();
    await this.settings.click();
    await this.manage.click();

    const pagePromise = this.page.context().waitForEvent("page");
    await this.sharedLinks.click();
    const newPage = await pagePromise;
    await newPage.waitForLoadState();
    await this.page.waitForTimeout(4000);
    const pageUrl = await newPage.url();
    console.log("New page URL: " + pageUrl);
    expect(pageUrl).toBe(copiedUrl);

    const linkResponse = this.page.locator("text=" + promptMessage);
    await linkResponse.waitFor({ state: "visible" });
    const capturedText = await linkResponse.innerText();
    console.log("capturedText: " + capturedText);
    return capturedText;
  }

  /*
   * This method is to click on the left chat message and header link for the share button
   * Calling the method leftsharedLink
   * @author Lalitha
   */
  async headerShareLink() {
    try {
      await this.exportLink.click();
      await this.createSharedLink();
      console.log("Shared link created");
    } catch (error) {
      console.error("Error clicking elements for sharing:", error);
    }
  }

  /**
   * Searches for a conversation in the conversation history and clicks on it.
   *
   * This function locates a link element containing the provided `searchText`, waits for it to become visible,
   * clicks on it, and then waits for the page to load after the click.
   *
   * @async
   * @param {string} searchText - The text to search for in the conversation history links.
   *
   * @example
   * // Example usage:
   * await searchConversationHistory('Voiceworx');
   */
  async searchConversationHistory(searchText) {
    const conversationHistory = this.page.getByRole("link", { name: searchText }).first();
    await conversationHistory.waitFor({ state: "visible" });
    await conversationHistory.click();
    await this.page.waitForLoadState("domcontentloaded");
  }

  /**
   * Scrolls the conversation list container to the bottom, triggering the
   * infinite-scroll hook to fetch the next page of conversations.
   */
  async scrollConversationList() {
    await this.conversationsScrollContainer.waitFor({ state: "visible" });
    await this.conversationsScrollContainer.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
  }

  /**
   * Selects (clicks) the first conversation in the left-side conversation list and waits
   * for the conversation content to appear. Returns the conversation title that was clicked.
   */
  async selectFirstConversation() {
    // Use the stable data-testid for conversation items
    const firstConvo = this.page.locator("a[data-testid='convo-item']").first();
    await firstConvo.waitFor({ state: "visible", timeout: 10000 });

    let title = "(unknown)";
    try {
      const titleEl = firstConvo.locator("[data-testid='conversation-title']");
      await titleEl.waitFor({ state: "visible", timeout: 2000 }).catch(() => {});
      title = (await titleEl.innerText()).trim();
    } catch (err) {
      console.warn("Could not read conversation title for logging:", err && err.message);
    }

    console.log("About to click conversation:", title);
    await firstConvo.click({ timeout: 10000 });

    // Wait for the conversation message area and at least one message to be visible
    try {
      await this.page.waitForSelector("#cnx-chat-message-multimessage-area", { state: "visible", timeout: 10000 });
      await this.page.waitForSelector(
        '#cnx-chat-message-multimessage-area [data-testid="assistant-message-content"], #cnx-chat-message-multimessage-area [data-testid="user-message-content"]',
        { state: "visible", timeout: 8000 }
      );
      console.log("Conversation messages loaded after click");
    } catch (err) {
      console.warn("Conversation messages did not appear quickly; proceeding anyway", err && err.message);
    }

    // short grace period
    await this.page.waitForTimeout(300);
    console.log("Clicked conversation:", title);
    return title;
  }
}
