//@ts-check

/**
 * Represents the chat history / conversations sidebar section.
 * Provides locators and methods for interacting with conversation list elements.
 */
export class ChatHistory {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.chatsHeading = page.getByText("Chats", { exact: true });
    this.newChatBtn = page.getByTestId("new-conversation-button");
    this.newChatLabel = this.newChatBtn.locator("span").filter({ hasText: "New Chat" });
    this.bucketGroups = page.getByTestId("conversations-group");
    this.convoItems = page.getByTestId("convo-item");
    this.placeholder = page.getByText("Start a conversation...");
  }

  /**
   * Returns the conversation title locator for the first conversation item.
   */
  getFirstConvoTitle() {
    return this.convoItems.first().getByTestId("conversation-title");
  }

  /**
   * Returns the first conversation item locator.
   */
  getFirstConvo() {
    return this.convoItems.first();
  }

  /**
   * Verifies that every visible time bucket group has at least one conversation item.
   * @param {object} assert - The custom Assertions instance
   */
  async verifyAllBucketsHaveConversations(assert) {
    const bucketCount = await this.bucketGroups.count();
    await assert.assertTrue(bucketCount >= 1, "Expected at least one time bucket group");

    for (let i = 0; i < bucketCount; i++) {
      const group = this.bucketGroups.nth(i);
      const heading = group.getByTestId("conversations-group-name");
      const headingText = await heading.textContent();

      const convoItems = group.getByTestId("convo-item");
      const itemCount = await convoItems.count();
      await assert.assertTrue(itemCount >= 1, `Time bucket "${headingText}" is displayed but has no conversations`);
      console.log(`Bucket "${headingText}" has ${itemCount} conversation(s)`);
    }
  }
}
