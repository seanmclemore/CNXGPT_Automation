/**
 * @module Preset Context Building
 *
 * Verifies that preset instructions are included in the agent context
 * when sending a chat message. The test creates a preset with custom
 * instructions, sends a message, and intercepts the outgoing /chat API
 * request to confirm the preset instructions appear in the payload.
 *
 * Test Cases Covered:
 * - IXHS-6332: Preset Instructions Appended to Agent Context
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6693
 */
import { test } from "../../../fixtures/base.fixture";

const PRESET_NAME = "automation-preset-context";
const PRESET_INSTRUCTIONS = "Always respond in formal English with bullet points.";
const ASSISTANT_NAME = "Hello";

test.describe("Preset Context Building", { tag: ["@feature=presets", "@cnxchatRegression", "@IXHS-6693"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test.afterEach(async ({ header }) => {
    try {
      await header.clearAllPreset();
      console.log("Preset cleanup completed");
    } catch (e) {
      console.warn(`Preset cleanup skipped: ${e.message}`);
    }
  });

  // IXHS-6332: Preset Instructions Appended to Agent Context
  test(
    "IXHS-6332: Verify preset instructions are appended to agent context",
    { tag: ["@IXHS-6332", "@cnxgpt-release-2.0"], retries: 1 },
    async ({ header, prompt, assert }) => {
      // Steps 1-4: Create a preset with instructions and an assistant
      await header.setTonePreset(PRESET_NAME, ASSISTANT_NAME, PRESET_INSTRUCTIONS);
      console.log(`Preset "${PRESET_NAME}" created with instructions and assistant "${ASSISTANT_NAME}"`);

      // Step 5: Send a message and intercept the /chat API request
      const requestBody = await prompt.sendAndInterceptChatRequest("Hello");
      console.log(`Chat request payload: ${JSON.stringify(requestBody, null, 2).substring(0, 500)}`);

      // Verify the request body contains the preset instructions
      const bodyStr = JSON.stringify(requestBody);
      await assert.assertTrue(
        bodyStr.includes(PRESET_INSTRUCTIONS),
        `Expected /chat request to contain preset instructions "${PRESET_INSTRUCTIONS}", got: ${bodyStr.substring(0, 400)}`
      );
      console.log("IXHS-6332: Preset instructions confirmed in agent context payload");
    }
  );
});
