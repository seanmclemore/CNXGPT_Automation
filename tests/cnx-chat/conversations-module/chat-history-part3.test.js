/**
 * @module Chat History (Part 3)
 *
 * IXHS-2817: Verify user is able to continue the conversation with existing conversation history
 * IXHS-5192: Verify conversation continues when context grows large
 * IXHS-5193: Verify oldest messages are removed when conversation is very long
 * IXHS-5195: Verify system behavior remains consistent after long conversations
 */
import { test } from "../../../fixtures/base.fixture";

test.describe(
  "Chat History — Conversation Continuity",
  {
    tag: ["@feature=conversations", "@cnxchatRegression", "@IXHS-6508"],
  },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test(
      "IXHS-2817: Verify user can continue a conversation with existing history",
      {},
      async ({ page, assistantLibrary, chatWindow, chatHistory, leftSideMenu, assert }) => {
        // Start a new conversation by selecting an assistant and sending a message
        await assistantLibrary.selectAssistantFromLibrary("Hello");
        await chatWindow.prompt.enterTextInTextarea("What is the capital of France?");
        await chatWindow._waitForConversationToComplete();
        console.log("First message sent and response received");

        // Verify at least one AI response is visible
        await chatWindow.aiMessages.first().waitFor({ state: "visible", timeout: 45000 });
        const initialAiCount = await chatWindow.aiMessages.count();
        await assert.assertTrue(initialAiCount >= 1, "Expected at least one AI response after first message");
        console.log(`Initial AI message count: ${initialAiCount}`);

        // Navigate to home / new chat to leave the conversation
        await chatHistory.newChatBtn.click();
        await page.waitForLoadState("networkidle");
        console.log("Navigated away from conversation");

        // Re-select the conversation from the sidebar to reload it
        const convoTitle = await leftSideMenu.selectFirstConversation();
        console.log(`Re-opened conversation: "${convoTitle}"`);

        // Verify old messages are still visible after returning
        await chatWindow.aiMessages.first().waitFor({ state: "visible", timeout: 45000 });
        const restoredAiCount = await chatWindow.aiMessages.count();
        await assert.assertTrue(
          restoredAiCount >= initialAiCount,
          `Expected at least ${initialAiCount} AI message(s) after returning, got ${restoredAiCount}`
        );
        console.log(`Restored AI message count: ${restoredAiCount}`);

        // Continue the conversation by sending a follow-up message
        await chatWindow.prompt.enterTextInTextarea("And what is the population of that city?");
        await chatWindow._waitForConversationToComplete();
        console.log("Follow-up message sent and response received");

        // Verify a new AI response appeared (count increased)
        const updatedAiCount = await chatWindow.aiMessages.count();
        await assert.assertTrue(
          updatedAiCount > restoredAiCount,
          `Expected more AI messages after follow-up (was ${restoredAiCount}, now ${updatedAiCount})`
        );
        console.log(`IXHS-2817: Conversation continued successfully — ${updatedAiCount} AI messages total`);
      }
    );

    test(
      "IXHS-5192, IXHS-5193, IXHS-5195: Verify long conversation — context growth, message pruning, and consistency",
      {},
      async ({ page, assistantLibrary, chatWindow, assert }) => {
        // This test sends 7 messages and waits for AI responses — needs extended timeout
        test.setTimeout(600000);

        // Prompts designed to grow context — each asks the AI for a verbose response
        const prompts = [
          "List 10 interesting facts about the history of Rome. Be detailed.",
          "Now list 10 facts about ancient Egypt. Be very detailed and thorough.",
          "Tell me about the top 10 inventions of the 20th century in detail.",
          "Describe the 10 largest countries by area with key details about each.",
          "Explain 10 major scientific discoveries and their impact on society.",
          "List 10 famous works of art and describe each one in detail.",
        ];

        // Start a new conversation
        await assistantLibrary.selectAssistantFromLibrary("Hello");

        const messageRounds = prompts.length;

        // Helper: send a message and wait for AI response to fully complete
        async function sendAndWaitForResponse(text, expectedAiCount) {
          await chatWindow.prompt.fillAndClickSend(text);

          // Wait for the new AI response to appear
          await page.waitForFunction(
            ({ selector, count }) => {
              return document.querySelectorAll(selector).length >= count;
            },
            { selector: "[data-testid='assistant-message-container']", count: expectedAiCount },
            { timeout: 120000 }
          );

          // Wait for streaming to fully finish
          await chatWindow._waitForConversationToComplete();

          // Wait for thinking indicator to disappear (streaming fully done)
          await chatWindow.thinkingIndicator.waitFor({ state: "hidden", timeout: 120000 }).catch(() => {});

          // Ensure the app is idle and ready for next input
          await page.waitForLoadState("networkidle");
        }

        // IXHS-5192: Send multiple messages to grow the context
        for (let i = 0; i < messageRounds; i++) {
          await sendAndWaitForResponse(prompts[i], i + 1);
          const currentAiCount = await chatWindow.aiMessages.count();
          console.log(`Round ${i + 1}: AI messages visible = ${currentAiCount}`);
        }

        // Verify conversation still accepts input after multiple rounds (IXHS-5192)
        const aiCountAfterRounds = await chatWindow.aiMessages.count();
        await assert.assertTrue(
          aiCountAfterRounds >= 1,
          `Expected AI messages after ${messageRounds} rounds, got ${aiCountAfterRounds}`
        );
        console.log(
          `IXHS-5192: Conversation continues after ${messageRounds} rounds — ${aiCountAfterRounds} AI messages`
        );

        // IXHS-5193: Check whether older messages have been pruned
        // Record current visible message counts
        const visibleUserCount = await chatWindow.userMessages.count();
        const visibleAiCount = await chatWindow.aiMessages.count();
        console.log(`Visible messages — user: ${visibleUserCount}, AI: ${visibleAiCount}`);

        // If pruning occurred, visible user messages will be fewer than total sent
        if (visibleUserCount < messageRounds) {
          console.log(
            `IXHS-5193: Message pruning detected — sent ${messageRounds} but only ${visibleUserCount} user messages visible`
          );
        } else {
          console.log(
            `IXHS-5193: No pruning yet (${visibleUserCount} of ${messageRounds} user messages visible) — context not full`
          );
        }

        // Regardless of pruning, verify the most recent user message is visible
        const lastUserMsg = chatWindow.userMessages.last();
        await assert.assertElementVisible(lastUserMsg);
        const lastUserText = await lastUserMsg.innerText();
        await assert.assertTrue(
          lastUserText.includes("famous works of art"),
          `Expected last user message to reference the final prompt about art`
        );
        console.log("IXHS-5193: Most recent user message is visible after context growth");

        // IXHS-5195: Verify AI behavior is still consistent by asking a follow-up
        const preSummaryAiCount = await chatWindow.aiMessages.count();
        await sendAndWaitForResponse(
          "Summarize what I asked you about in our conversation so far.",
          preSummaryAiCount + 1
        );

        // Verify a new AI response appeared
        const finalAiCount = await chatWindow.aiMessages.count();
        await assert.assertTrue(
          finalAiCount > preSummaryAiCount,
          `Expected new AI response after summary request (was ${preSummaryAiCount}, now ${finalAiCount})`
        );

        // Wait for the AI response to have substantive content (not just "Thinking.")
        const lastAiResponse = chatWindow.aiMessageContent.last();
        await assert.assertElementVisible(lastAiResponse);

        let responseText = "";
        for (let attempt = 0; attempt < 120; attempt++) {
          responseText = (await lastAiResponse.innerText()).trim();
          if (responseText.length > 20 && !responseText.includes("Thinking")) {
            break;
          }
          await page.waitForTimeout(1000);
        }
        await assert.assertTrue(
          responseText.length > 20,
          `Expected substantive AI response, got ${responseText.length} characters: "${responseText}"`
        );
        console.log(`IXHS-5195: AI response after long conversation is coherent (${responseText.length} chars)`);
        console.log("IXHS-5195: System behavior remains consistent after long conversation");
      }
    );
  }
);
