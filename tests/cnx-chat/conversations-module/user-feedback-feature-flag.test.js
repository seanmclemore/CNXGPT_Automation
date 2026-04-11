/**
 * @fileoverview
 * IXHS-7527: E2E test for User Feedback feature flag gating
 *
 * Verifies that when the ENABLE_USER_FEEDBACK feature flag is disabled,
 * the feedback UI (thumbs up/down buttons) is not visible on AI messages.
 *
 * NOTE: This test requires the ENABLE_USER_FEEDBACK flag to be set to false
 * on the target environment. It should run against an environment where
 * the feature flag is explicitly disabled.
 *
 * Set the env var FEEDBACK_FLAG_DISABLED=true to enable this test,
 * or run with: npx playwright test --grep "@feature-flag-feedback"
 */

import { test } from "../../../fixtures/base.fixture";
import { join } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const DEFAULT_ASSISTANT = assistantsData.assistants[0];

const TEST_MESSAGE = "Hello, how are you?";

const isFlagDisabled = process.env.FEEDBACK_FLAG_DISABLED === "true";

test.describe(
  "IXHS-7527: User Feedback — Feature Flag Gating",
  { tag: ["@feature=user-feedback", "@feature-flag-feedback", "@cnxchatRegression"] },
  () => {
    test.skip(!isFlagDisabled, "Skipped: FEEDBACK_FLAG_DISABLED is not set to true on this environment");

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test(
      "IXHS-8003: Feedback UI is hidden when feature flag is off",
      { tag: ["@IXHS-8003"] },
      async ({ chatWindow, assert, assistantLibrary, prompt }) => {
        // Send a message to generate an AI response
        await assistantLibrary.selectAssistantFromLibrary(DEFAULT_ASSISTANT);
        await prompt.enterTextInTextarea(TEST_MESSAGE);
        await chatWindow.getAnyContentFromChatResponse(DEFAULT_ASSISTANT);

        // Verify feedback buttons are NOT visible
        const isFeedbackVisible = await chatWindow.isFeedbackUIVisible(3000);
        await assert.assertTrue(
          !isFeedbackVisible,
          "Feedback buttons (thumbs up/down) should NOT be visible when feature flag is disabled"
        );
        console.log("✅ IXHS-8003: Feedback UI (thumbs up/down) is hidden when ENABLE_USER_FEEDBACK flag is off");
      }
    );
  }
);
