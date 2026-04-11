/**
 * @fileoverview
 * IXHS-7527: E2E tests for User Feedback feature — GPT Chat UI
 *
 * Tests cover:
 * - Submit positive feedback (thumbs up)
 * - Submit negative feedback with reason codes and comment
 * - Verify feedback state persists when returning to a conversation
 */

import { test } from "../../../fixtures/base.fixture";
import { join } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const DEFAULT_ASSISTANT = assistantsData.assistants[0];

const TEST_MESSAGE = "What is 2 + 2?";
const POSITIVE_COMMENT = "Great answer, very helpful!";
const NEGATIVE_COMMENT = "The response was not what I expected.";
const NEGATIVE_REASON_CODES = ["incorrect", "not_relevant"];

test.describe("IXHS-7527: User Feedback — Chat UI", { tag: ["@feature=user-feedback", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton("no");
  });

  test(
    "IXHS-7988: Submit positive feedback (thumbs up)",
    { tag: ["@IXHS-7988"] },
    async ({ chatWindow, assert, assistantLibrary, prompt }) => {
      await assistantLibrary.selectAssistantFromLibrary(DEFAULT_ASSISTANT);
      await prompt.enterTextInTextarea(TEST_MESSAGE);
      await chatWindow.getAnyContentFromChatResponse(DEFAULT_ASSISTANT);

      // Submit positive feedback
      const confirmed = await chatWindow.shareFeedback(true, POSITIVE_COMMENT);
      await assert.assertIsTruthy(confirmed, "Positive feedback confirmation icon (green thumb) should be visible");
      console.log("✅ IXHS-7988: Positive feedback submitted and confirmed with green thumb icon");
    }
  );

  test(
    "IXHS-7989: Submit negative feedback with reason codes and comment",
    { tag: ["@IXHS-7989"] },
    async ({ chatWindow, assert, assistantLibrary, prompt }) => {
      await assistantLibrary.selectAssistantFromLibrary(DEFAULT_ASSISTANT);
      await prompt.enterTextInTextarea(TEST_MESSAGE);
      await chatWindow.getAnyContentFromChatResponse(DEFAULT_ASSISTANT);

      // Submit negative feedback with reason codes
      const confirmed = await chatWindow.shareFeedback(false, NEGATIVE_COMMENT, NEGATIVE_REASON_CODES);
      await assert.assertIsTruthy(confirmed, "Negative feedback confirmation icon (red thumb) should be visible");
      console.log("✅ IXHS-7989: Negative feedback submitted with reason codes and confirmed with red thumb icon");
    }
  );

  test(
    "IXHS-8002: Feedback state persists when returning to a conversation",
    { tag: ["@IXHS-8002"] },
    async ({ chatWindow, assert, assistantLibrary, prompt, leftSideMenu }) => {
      // Step 1: Send a message and submit positive feedback
      await assistantLibrary.selectAssistantFromLibrary(DEFAULT_ASSISTANT);
      await prompt.enterTextInTextarea(TEST_MESSAGE);
      await chatWindow.getAnyContentFromChatResponse(DEFAULT_ASSISTANT);
      await chatWindow.shareFeedback(true, "Persistence test feedback");

      // Step 2: Navigate away — start a new conversation
      await leftSideMenu.newChatWindow();

      // Step 3: Return to the previous conversation via history
      await leftSideMenu.selectFirstConversation();

      // Step 4: Verify feedback state is still present
      const feedbackState = await chatWindow.getFeedbackState();
      await assert.assertIsTruthy(
        feedbackState.hasPositive,
        "Positive feedback icon should persist after navigating back to the conversation"
      );
      console.log(
        "✅ IXHS-8002: Feedback state persisted — positive thumb still shown after returning to conversation"
      );
    }
  );
});
