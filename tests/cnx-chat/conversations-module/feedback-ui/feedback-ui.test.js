/**
 * @module Conversations - Inline Feedback UI
 *
 * UI tests for the inline feedback feature on AI answer cards (IXHS-7515).
 * Verifies thumbs up/down visibility, inline panel behaviour, reason chips,
 * non-blocking submission, character limit enforcement, persisted feedback
 * state on conversation return, and feature flag gating.
 *
 * Environment requirement: ENABLE_USER_FEEDBACK=true for tests IXHS-7996
 * through IXHS-8002. IXHS-8003 requires ENABLE_USER_FEEDBACK=false and
 * auto-skips when the flag is enabled.
 *
 * Automation Story: IXHS-7515
 *
 * Test Cases Covered:
 *  - IXHS-7996: Thumbs up and thumbs down buttons are visible on each AI answer
 *  - IXHS-7997: Clicking thumbs up shows inline optional comment panel
 *  - IXHS-7998: Clicking thumbs down shows reason chips and optional comment
 *  - IXHS-7999: Selecting a reason chip and submitting negative feedback is non-blocking
 *  - IXHS-8000: Comment field enforces 500 character limit
 *  - IXHS-8002: Returning to a conversation shows previously submitted feedback state
 *  - IXHS-8003: Feedback UI is hidden when feature flag is disabled
 */
import { test } from "../../../../fixtures/base.fixture";
import { AssistantsClient } from "../../../../api-clients/cnxgpt/assistant.client";

const shortId = () => `${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 6)}`;

/**
 * Cached feature flag state across the serial describe block.
 * null  = not yet determined
 * true  = ENABLE_USER_FEEDBACK is active in this environment
 * false = ENABLE_USER_FEEDBACK is NOT active
 * @type {boolean|null}
 */
let feedbackFeatureDeployed = null;

// ─────────────────────────────────────────────────────────────────────────────
// Feature-Enabled Tests (IXHS-7996 … IXHS-8002)
// ─────────────────────────────────────────────────────────────────────────────
test.describe.serial(
  "Feedback UI - Feature-Enabled Tests",
  { tag: ["@IXHS-7515", "@cnxchatRegression", "@feature=feedback-ui"] },
  () => {
    test.setTimeout(180000);

    const assistantNames = [];

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test.afterEach(async ({ page }) => {
      const client = new AssistantsClient(page.request);
      for (const name of assistantNames) {
        try {
          await client.deleteAssistantByName(name);
        } catch (e) {
          console.log(`Cleanup failed for "${name}": ${e.message}`);
        }
      }
      assistantNames.length = 0;
    });

    // ── IXHS-7996 ────────────────────────────────────────────────────────────
    test(
      "IXHS-7996: Thumbs up and thumbs down buttons are visible on each AI answer",
      { tag: ["@IXHS-7515"] },
      async ({ assistantLibrary, header, rightMenu, prompt, chatWindow, assert }) => {
        // ARRANGE
        const assistantName = `IXHS7996-FeedbackVisible-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "Feedback visibility test",
          "You are a helpful assistant.",
          "CX",
          "Private"
        );
        await assert.assertTrue(created, "Assistant should be created");

        // ACT — send a message and wait for the AI response
        await assistantLibrary.reloadAndSelectAssistant(assistantName);
        await prompt.fillAndClickSend("Say hello");
        await chatWindow.aiMessages.first().waitFor({ state: "visible" });
        // Wait for the AI response to finish streaming before probing feedback UI
        await chatWindow.aiMessageContent.first().waitFor({ state: "visible", timeout: 30000 });

        // Probe feature availability
        const isEnabled = await chatWindow.isFeedbackFeatureEnabled(15000);
        feedbackFeatureDeployed = isEnabled;
        test.skip(!isEnabled, "ENABLE_USER_FEEDBACK is not active in this environment");

        // Hover over the last AI message to trigger group-hover CSS
        await chatWindow.hoverLastAIMessage();

        // ASSERT — both thumb buttons are visible
        await assert.assertElementVisible(chatWindow.feedbackThumbsUp.last());
        await assert.assertElementVisible(chatWindow.feedbackThumbsDown.last());

        console.log("✅ IXHS-7996: Thumbs up and thumbs down buttons are visible on AI answer card");
      }
    );

    // ── IXHS-7997 ────────────────────────────────────────────────────────────
    test(
      "IXHS-7997: Clicking thumbs up shows inline optional comment panel",
      { tag: ["@IXHS-7515"] },
      async ({ assistantLibrary, header, rightMenu, prompt, chatWindow, assert }) => {
        test.skip(feedbackFeatureDeployed === false, "ENABLE_USER_FEEDBACK is not active in this environment");

        // ARRANGE
        const assistantName = `IXHS7997-ThumbsUp-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "Thumbs up panel test",
          "You are a helpful assistant.",
          "CX",
          "Private"
        );
        await assert.assertTrue(created, "Assistant should be created");

        // ACT
        await assistantLibrary.reloadAndSelectAssistant(assistantName);
        await prompt.fillAndClickSend("Say hello");
        await chatWindow.aiMessages.first().waitFor({ state: "visible" });

        await chatWindow.clickThumbsUp();

        // ASSERT — panel is open with comment field; chips are absent (positive)
        const panelOpen = await chatWindow.isFeedbackPanelOpen();
        await assert.assertTrue(panelOpen, "Feedback panel should be open after clicking thumbs up");

        await assert.assertElementVisible(chatWindow.feedbackComment.last());

        const chipsVisible = await chatWindow.feedbackChips
          .last()
          .waitFor({ state: "visible", timeout: 2000 })
          .then(() => true)
          .catch(() => false);
        await assert.assertFalse(chipsVisible, "Reason chips should NOT appear for thumbs up (positive feedback)");

        const thumbsUpActive = await chatWindow.isFeedbackThumbsUpActive();
        await assert.assertTrue(thumbsUpActive, "Thumbs up button should be highlighted when clicked");

        console.log(
          "✅ IXHS-7997: Clicking thumbs up opens inline panel with comment field only; thumbs up is highlighted"
        );
      }
    );

    // ── IXHS-7998 ────────────────────────────────────────────────────────────
    test(
      "IXHS-7998: Clicking thumbs down shows reason chips and optional comment",
      { tag: ["@IXHS-7515"] },
      async ({ assistantLibrary, header, rightMenu, prompt, chatWindow, assert }) => {
        test.skip(feedbackFeatureDeployed === false, "ENABLE_USER_FEEDBACK is not active in this environment");

        // ARRANGE
        const assistantName = `IXHS7998-ThumbsDown-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "Thumbs down panel test",
          "You are a helpful assistant.",
          "CX",
          "Private"
        );
        await assert.assertTrue(created, "Assistant should be created");

        // ACT
        await assistantLibrary.reloadAndSelectAssistant(assistantName);
        await prompt.fillAndClickSend("Say hello");
        await chatWindow.aiMessages.first().waitFor({ state: "visible" });

        await chatWindow.clickThumbsDown();

        // ASSERT — panel is open with all 5 chips and comment field
        const panelOpen = await chatWindow.isFeedbackPanelOpen();
        await assert.assertTrue(panelOpen, "Feedback panel should be open after clicking thumbs down");

        await assert.assertElementVisible(chatWindow.feedbackChips.last());

        const chipCount = await chatWindow.getFeedbackChipCount();
        await assert.assertEquals(5, chipCount, "Expected 5 reason chips for thumbs down feedback");

        await assert.assertElementVisible(chatWindow.feedbackComment.last());

        const thumbsDownActive = await chatWindow.isFeedbackThumbsDownActive();
        await assert.assertTrue(thumbsDownActive, "Thumbs down button should be highlighted when clicked");

        console.log(
          "✅ IXHS-7998: Clicking thumbs down opens panel with 5 reason chips and optional comment field; thumbs down is highlighted"
        );
      }
    );

    // ── IXHS-7999 ────────────────────────────────────────────────────────────
    test(
      "IXHS-7999: Selecting a reason chip and submitting negative feedback is non-blocking",
      { tag: ["@IXHS-7515"] },
      async ({ assistantLibrary, header, rightMenu, prompt, chatWindow, assert }) => {
        test.skip(feedbackFeatureDeployed === false, "ENABLE_USER_FEEDBACK is not active in this environment");

        // ARRANGE
        const assistantName = `IXHS7999-NonBlocking-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "Non-blocking submit test",
          "You are a helpful assistant.",
          "CX",
          "Private"
        );
        await assert.assertTrue(created, "Assistant should be created");

        // ACT
        await assistantLibrary.reloadAndSelectAssistant(assistantName);
        await prompt.fillAndClickSend("Say hello");
        await chatWindow.aiMessages.first().waitFor({ state: "visible" });

        await chatWindow.clickThumbsDown();

        const panelOpenBefore = await chatWindow.isFeedbackPanelOpen();
        await assert.assertTrue(panelOpenBefore, "Panel should be open before submitting");

        // Select the "Incorrect" reason chip
        await chatWindow.clickFeedbackChip("incorrect");

        // Submit feedback
        await chatWindow.submitFeedback();

        // ASSERT — panel closes immediately (non-blocking, fire-and-forget)
        const panelOpenAfter = await chatWindow.isFeedbackPanelOpen();
        await assert.assertFalse(panelOpenAfter, "Panel should close immediately after submit (non-blocking)");

        // The chat input should still be interactive — UI is not blocked
        await assert.assertElementVisible(chatWindow.prompt.promptTextarea);

        console.log("✅ IXHS-7999: Feedback submitted non-blocking; panel closed immediately without blocking the UI");
      }
    );

    // ── IXHS-8000 ────────────────────────────────────────────────────────────
    test(
      "IXHS-8000: Comment field enforces 500 character limit",
      { tag: ["@IXHS-7515"] },
      async ({ assistantLibrary, header, rightMenu, prompt, chatWindow, assert }) => {
        test.skip(feedbackFeatureDeployed === false, "ENABLE_USER_FEEDBACK is not active in this environment");

        // ARRANGE
        const assistantName = `IXHS8000-CharLimit-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "Comment char limit test",
          "You are a helpful assistant.",
          "CX",
          "Private"
        );
        await assert.assertTrue(created, "Assistant should be created");

        // ACT
        await assistantLibrary.reloadAndSelectAssistant(assistantName);
        await prompt.fillAndClickSend("Say hello");
        await chatWindow.aiMessages.first().waitFor({ state: "visible" });

        // Open feedback panel
        await chatWindow.clickThumbsUp();
        const panelOpen = await chatWindow.isFeedbackPanelOpen();
        await assert.assertTrue(panelOpen, "Feedback panel should be open before typing comment");

        // Attempt to type 501 characters
        const oversizedText = "A".repeat(501);
        const commentField = chatWindow.feedbackComment.last();
        await commentField.fill(oversizedText);

        // ASSERT — input is capped at 500 characters (maxLength attribute)
        const actualValue = await commentField.inputValue();
        await assert.assertEquals(500, actualValue.length, "Comment field should cap input at 500 characters");

        console.log(
          `✅ IXHS-8000: Comment field enforces 500-character limit (typed 501, stored ${actualValue.length})`
        );
      }
    );

    // ── IXHS-8002 ────────────────────────────────────────────────────────────
    test(
      "IXHS-8002: Returning to a conversation shows previously submitted feedback state",
      { tag: ["@IXHS-7515"] },
      async ({ page, assistantLibrary, header, rightMenu, prompt, chatWindow, chatHistory, assert }) => {
        test.skip(feedbackFeatureDeployed === false, "ENABLE_USER_FEEDBACK is not active in this environment");

        // ARRANGE
        const assistantName = `IXHS8002-PersistState-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "Feedback persist state test",
          "You are a helpful assistant.",
          "CX",
          "Private"
        );
        await assert.assertTrue(created, "Assistant should be created");

        // ACT — get AI response and submit thumbs up feedback
        await assistantLibrary.reloadAndSelectAssistant(assistantName);
        await prompt.fillAndClickSend("Say hello");
        await chatWindow.aiMessages.first().waitFor({ state: "visible" });

        await chatWindow.clickThumbsUp();
        const panelOpen = await chatWindow.isFeedbackPanelOpen();
        await assert.assertTrue(panelOpen, "Panel should be open after clicking thumbs up");

        await chatWindow.submitFeedback();

        const panelClosedAfterSubmit = await chatWindow.isFeedbackPanelOpen();
        await assert.assertFalse(panelClosedAfterSubmit, "Panel should close after submission");

        // Navigate away — start a new chat session
        await chatHistory.newChatBtn.waitFor({ state: "visible" });
        await chatHistory.newChatBtn.click();
        await page.waitForLoadState("domcontentloaded");

        // Return to the original conversation (first item in history)
        const firstConvo = chatHistory.getFirstConvo();
        await firstConvo.waitFor({ state: "visible" });
        await firstConvo.click();
        await page.waitForLoadState("domcontentloaded");

        // Wait for AI messages to reload in the reopened conversation
        await chatWindow.aiMessages.first().waitFor({ state: "visible" });

        // ASSERT — thumbs up is highlighted, reflecting the previously submitted rating
        const thumbsUpActive = await chatWindow.isFeedbackThumbsUpActive();
        await assert.assertTrue(
          thumbsUpActive,
          "Thumbs up should be highlighted after returning to conversation — feedback state must be persisted"
        );

        console.log(
          "✅ IXHS-8002: Returning to conversation correctly shows previously submitted thumbs up feedback state"
        );
      }
    );
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// Feature-Disabled Test (IXHS-8003)
// ─────────────────────────────────────────────────────────────────────────────
test.describe("Feedback UI - Feature Flag Disabled", { tag: ["@cnxchatRegression", "@feature=feedback-ui"] }, () => {
  test.setTimeout(180000);

  const assistantNames = [];

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton("no");
  });

  test.afterEach(async ({ page }) => {
    const client = new AssistantsClient(page.request);
    for (const name of assistantNames) {
      try {
        await client.deleteAssistantByName(name);
      } catch (e) {
        console.log(`Cleanup failed for "${name}": ${e.message}`);
      }
    }
    assistantNames.length = 0;
  });

  // ── IXHS-8003 ────────────────────────────────────────────────────────────
  test(
    "IXHS-8003: Feedback UI is hidden when feature flag is disabled",
    { tag: ["@IXHS-7515"] },
    async ({ assistantLibrary, header, rightMenu, prompt, chatWindow, assert }) => {
      // Skip if the serial block already confirmed the feature is enabled
      if (feedbackFeatureDeployed === true) {
        console.log(
          "ℹ️ IXHS-8003: ENABLE_USER_FEEDBACK is active in this environment — test requires it to be disabled"
        );
        test.skip(true, "ENABLE_USER_FEEDBACK is enabled; IXHS-8003 requires it to be disabled");
        return;
      }

      // ARRANGE
      const assistantName = `IXHS8003-FlagDisabled-${shortId()}`;
      assistantNames.push(assistantName);

      await assistantLibrary.navigateToLibrary();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();

      const created = await rightMenu.createNewAssistant(
        assistantName,
        "Feature flag disabled test",
        "You are a helpful assistant.",
        "CX",
        "Private"
      );
      await assert.assertTrue(created, "Assistant should be created");

      // ACT — get AI response and probe feature state
      await assistantLibrary.reloadAndSelectAssistant(assistantName);
      await prompt.fillAndClickSend("Say hello");
      await chatWindow.aiMessages.first().waitFor({ state: "visible" });

      const isEnabled = await chatWindow.isFeedbackFeatureEnabled();
      if (isEnabled) {
        console.log("ℹ️ IXHS-8003: ENABLE_USER_FEEDBACK is active — cannot test disabled state in this environment");
        test.skip(true, "ENABLE_USER_FEEDBACK is enabled; cannot test disabled state in this environment");
        return;
      }

      // ASSERT — no feedback containers rendered when feature flag is off
      const feedbackContainerCount = await chatWindow.messageFeedback.count();
      await assert.assertEquals(
        0,
        feedbackContainerCount,
        "No feedback containers should exist in DOM when ENABLE_USER_FEEDBACK is disabled"
      );

      console.log("✅ IXHS-8003: Feedback UI correctly absent from DOM when ENABLE_USER_FEEDBACK is disabled");
    }
  );
});
