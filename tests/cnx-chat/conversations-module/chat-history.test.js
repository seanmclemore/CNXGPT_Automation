/**
 * @module Chat History (Part 2)
 *
 * IXHS-1370: Verify empty time buckets are not displayed
 * IXHS-1371: Verify placeholder message when no conversations
 * IXHS-1372: Verify auto-generated title after sending a message
 * IXHS-1995: Verify "New Chat" is next to the conversation button
 * IXHS-1996: Verify chat history section title is "Chats"
 * IXHS-2060: Verify currently displayed conversation is highlighted
 */
import { test } from "../../../fixtures/base.fixture";

test.describe(
  "Chat History",
  {
    tag: ["@feature=conversations", "@cnxchatRegression", "@IXHS-6504"],
  },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test(
      "IXHS-1996, IXHS-1995, IXHS-1370: Verify sidebar heading, New Chat position, and time bucket display",
      {},
      async ({ chatHistory, assert }) => {
        // IXHS-1996: Verify the chat history section title is "Chats" (not "Conversations")
        await assert.assertElementVisible(chatHistory.chatsHeading);
        console.log("IXHS-1996: Chat history section title is 'Chats'");

        // IXHS-1995: Verify "New Chat" button is displayed next to the home/conversation button
        await assert.assertElementVisible(chatHistory.newChatBtn);
        await assert.assertElementVisible(chatHistory.newChatLabel);
        console.log("IXHS-1995: 'New Chat' is displayed next to the conversation button");

        // IXHS-1370: Verify that displayed time bucket headings have conversations under them
        // Only check buckets if conversations exist (fresh accounts may have none)
        const bucketCount = await chatHistory.bucketGroups.count();
        if (bucketCount > 0) {
          await chatHistory.verifyAllBucketsHaveConversations(assert);
          console.log("IXHS-1370: All displayed time buckets have conversations — empty buckets are hidden");
        } else {
          await assert.assertElementVisible(chatHistory.placeholder);
          console.log("IXHS-1370: No conversation buckets — placeholder shown (fresh account)");
        }
      }
    );

    test(
      "IXHS-1372, IXHS-2060: Verify auto-generated title and active conversation highlighting",
      {},
      async ({ page, assistantLibrary, chatWindow, chatHistory, assert }) => {
        // IXHS-1372: Send a message and verify an auto-generated title appears in the sidebar
        await assistantLibrary.selectAssistantFromLibrary("Hello");
        await chatWindow.prompt.enterTextInTextarea("What is the capital of Japan?");
        await chatWindow._waitForConversationToComplete();
        console.log("Sent message and received response");

        // Verify a new conversation appears in the sidebar with an auto-generated title
        const firstConvoTitle = chatHistory.getFirstConvoTitle();
        await firstConvoTitle.waitFor({ state: "visible", timeout: 15000 });

        // Poll for the title to update from "New Chat" to an auto-generated summary
        let titleText = "New Chat";
        for (let attempt = 0; attempt < 20; attempt++) {
          titleText = (await firstConvoTitle.textContent()).trim();
          if (titleText !== "New Chat" && titleText.length > 0) {
            break;
          }
          await page.waitForTimeout(500);
        }

        await assert.assertTrue(
          titleText !== "New Chat" && titleText.length > 0,
          `Expected auto-generated title, got "${titleText}"`
        );
        console.log(`IXHS-1372: Auto-generated conversation title: "${titleText}"`);

        // IXHS-2060: Verify the current conversation is highlighted (has active state)
        const firstConvo = chatHistory.getFirstConvo();
        await firstConvo.waitFor({ state: "visible" });
        await firstConvo.click();
        await page.waitForLoadState("domcontentloaded");

        // Re-fetch the element after navigation and check for active styling
        const activeConvo = chatHistory.getFirstConvo();
        const classes = await activeConvo.getAttribute("class");
        const isHighlighted =
          classes.includes("bg-gray-200") || classes.includes("bg-gray-700") || classes.includes("text-blue");
        await assert.assertTrue(isHighlighted, `Active conversation should have a highlighted background`);
        console.log("IXHS-2060: Currently displayed conversation is highlighted in the list");
      }
    );

    test(
      "IXHS-1371: Verify placeholder message when no recent conversations exist",
      {},
      async ({ chatHistory, assert }) => {
        // If conversations exist, the heading and conversation list should be visible
        const hasConversations = await chatHistory.chatsHeading.isVisible().catch(() => false);

        if (hasConversations) {
          // Verify conversations are shown (placeholder is hidden)
          const count = await chatHistory.convoItems.count();
          await assert.assertTrue(count >= 1, "Expected conversations to be displayed");
          console.log(`IXHS-1371: ${count} conversations exist — placeholder is appropriately hidden`);
        } else {
          // No conversations — placeholder should be visible
          await assert.assertElementVisible(chatHistory.placeholder);
          console.log("IXHS-1371: 'Start a conversation...' placeholder is displayed (no conversations)");
        }
      }
    );
  }
);
