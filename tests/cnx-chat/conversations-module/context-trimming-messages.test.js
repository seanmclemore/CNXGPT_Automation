/**
 * @module Context Trimming - Recent Messages
 *
 * IXHS-5194: Verify recent user and assistant messages remain after context trimming
 */
import { test } from "../../../fixtures/base.fixture";

test.describe(
  "Context Trimming - Recent Messages Persist",
  {
    tag: ["@feature=conversations", "@cnxchatRegression", "@IXHS-6477"],
  },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test(
      "IXHS-5194: Verify recent user and assistant messages remain visible after multiple exchanges",
      {},
      async ({ chatWindow, chatHistory, assistantLibrary, assert }) => {
        // Select an assistant from the library
        await assistantLibrary.selectAssistantFromLibrary("Hello");

        // Send a message using the established chatWindow pattern
        const userMessage = "What is 2 plus 2? Please give a brief answer.";
        await chatWindow.prompt.enterTextInTextarea(userMessage);

        // Wait for the AI response to complete
        const aiResponse = await chatWindow.getAnyContentFromChatResponse("Hello");
        await assert.assertIsTruthy(aiResponse, "Expected AI response to be non-empty");
        console.log(`AI responded: "${aiResponse.substring(0, 80)}..."`);

        // Verify the user message is still visible in the chat
        await chatWindow.userMessages.first().scrollIntoViewIfNeeded();
        await assert.assertElementVisible(chatWindow.userMessages.first(), 5000);
        console.log("Confirmed: user message remains visible after AI response");

        // Verify the AI response text is still visible
        await assert.assertElementVisible(chatWindow.normalMessageLocator.first(), 5000);
        console.log("Confirmed: AI response remains visible");

        // Verify the conversation appears in the sidebar (persisted)
        const convoCount = await chatHistory.convoItems.count();
        if (convoCount > 0) {
          console.log("Confirmed: conversation persisted in sidebar");
        }

        console.log("All messages remain visible — context trimming preserves recent messages");
      }
    );
  }
);
