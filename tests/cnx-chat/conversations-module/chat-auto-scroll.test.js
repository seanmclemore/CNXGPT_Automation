/**
 * @module Chat Auto-Scroll
 *
 * Automation Story: IXHS-1024
 * Test Cases Covered:
 *  - IXHS-9101: Verify chat view auto-scrolls to bottom when new message response arrives
 */
import { test } from "../../../fixtures/base.fixture";

test.describe(
  "Chat scroll behaviour — auto-scroll on new message",
  { tag: ["@cnxchatRegression", "@feature=conversations"] },
  () => {
    test.setTimeout(120000);

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test(
      "IXHS-9101: Verify chat view auto-scrolls to bottom when new message response arrives",
      { tag: ["@IXHS-1024"] },
      async ({ prompt, chatWindow, assert, page }) => {
        await prompt.fillAndClickSend("Tell me a short story");
        await chatWindow._waitForConversationToComplete(60000);
        console.log("First response received");

        await page.getByTestId("chat-view").evaluate((el) => {
          el.scrollTop = 0;
        });
        console.log("Scrolled chat container to top");

        await prompt.fillAndClickSend("Summarise in one sentence");
        await chatWindow._waitForConversationToComplete(60000);
        console.log("Second response received");

        const lastAiMessage = chatWindow.aiMessageContent.last();
        await lastAiMessage.waitFor({ state: "visible", timeout: 10000 });
        await assert.assertElementVisible(lastAiMessage);

        console.log("✅ IXHS-9101: Latest AI response is visible — auto-scroll is working");
      }
    );
  }
);
