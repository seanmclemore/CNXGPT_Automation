/**
 * Represents the left side menu section of the web application.
 * Provides methods to interact with elements within the sidebar.
 * Validate share link for the chat conversation
 * In this class there is a constructor for the LeftSideMenu class
 * Takes a Playwright page object as input
 * Define element locators for various UI elements in the left side menu
 * @author Lalitha
 */

export class LeftSideMenu {
  constructor(page) {
    this.page = page;
    this.newChat = page.locator("button[data-state='closed']").first();
    this.leftSideNavState = page.getByText("Open sidebar").nth(1);
    this.leftChatBtn = page.locator("button[data-state='closed']").nth(1);
    this.leftChatMessage = page.locator('(//div[@title="Assistant"]//following::div)[1]');
    this.shareButton = page.getByText("Share");
    this.createLink = page.getByText("Create link");
    this.copyLink = page.getByText("Copy link");
    this.headerLink = page.locator("button#export-share");
    this.profile = page.getByTestId("nav-user");
    this.settings = page.getByText("Settings");
    this.manage = page.getByText("Manage");
    this.manageFirstLink = page.locator("(//td)[1]");
    this.closeBtn = page.getByRole("button", { name: "Close" });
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

  /*
   * This method is to click on new chat in the left side panel
   * @author Lalitha
   */
  async leftPanelShareLink() {
    try {
      //to do with new chat text logic
      await new Promise((resolve) => setTimeout(resolve, 10000));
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
  async leftSharedLink() {
    try {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      await this.shareButton.click();
      await this.createLink.click();
      console.log("Clicked on the shareButton and createLink");
      await new Promise((resolve) => setTimeout(resolve, 5000));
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
    await new Promise((resolve) => setTimeout(resolve, 2000)); // Wait 2 second
    await this.copyLink.click();
    const val = await this.page.evaluate(() => navigator.clipboard.readText());
    console.log("Clipboard text:", val);
    const newContext = await this.page.context();
    const newPage = await newContext.newPage();
    await newPage.goto(val);
    await newPage.waitForLoadState("networkidle");
    console.log("check for the page=" + JSON.stringify(newPage));
    const content = await newPage.content();
    console.log(content);
    try {
      const linkResponse = await newPage.locator("text=" + promptMessage);
      const capturedText = await linkResponse.innerText();
      await new Promise((resolve) => setTimeout(resolve, 10000)); // Capture the text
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
    await this.leftSharedLink();
    await this.closeBtn.click();
    await new Promise((resolve) => setTimeout(resolve, 15000));
    await this.profile.click();
    await this.settings.click();
    await new Promise((resolve) => setTimeout(resolve, 5000));
    await this.manage.click();
    await new Promise((resolve) => setTimeout(resolve, 5000));
    await this.manageFirstLink.click();
    await new Promise((resolve) => setTimeout(resolve, 5000));
    const val = await this.page.evaluate(() => navigator.clipboard.readText());
    console.log("Clipboard text:", val);
    const newContext = await this.page.context();
    const newPage = await newContext.newPage();
    await newPage.goto(val);
    await newPage.waitForLoadState("networkidle");
    console.log("check for the page=" + JSON.stringify(newPage));
    const content = await newPage.content();
    console.log(content);
    try {
      const linkResponse = await newPage.locator("text=" + promptMessage);
      const capturedText = await linkResponse.innerText();
      await new Promise((resolve) => setTimeout(resolve, 10000)); // Capture the text
      console.log("Actual Text : " + capturedText);
      return capturedText;
    } catch (error) {
      console.error("Error finding chat response:", error); // Log the error
    }
  }

  /*
   * This method is to click on the left chat message and header link for the share button
   * Calling the method leftsharedLink
   * @author Lalitha
   */
  async headerShareLink() {
    try {
      await new Promise((resolve) => setTimeout(resolve, 5000));
      await this.leftChatMessage.click();
      await this.headerLink.click();
      await new Promise((resolve) => setTimeout(resolve, 5000));
      await this.leftSharedLink();
      console.log(" Calling leftsharedLink method ");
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
}
