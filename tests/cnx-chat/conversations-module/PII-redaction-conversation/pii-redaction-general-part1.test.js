/**
 * @module PII Redaction — General Redaction (Part 1)
 *
 * Tests foundational PII redaction UI elements in the assistant builder panel
 * (Settings & Privacy section).
 *
 * Required environment flags (set on the target CNXChatGPT app):
 *   ENABLE_ASSISTANT_LEVEL_PII_REDACTION=true
 *
 * Test Cases Covered:
 *   - IXHS-3270: Verify pii_redaction flag is available at the assistant level
 *   - IXHS-3271: Verify default value of PII Redaction is set to True (Force ON)
 *
 * Note: IXHS-3275 is already covered in assistant-builder-form-validation.test.js
 * with a superset test (visibility + Y-coordinate ordering). Not duplicated here.
 *
 * Note: IXHS-3054, IXHS-3099, IXHS-3100 (per-entity chat PII masking) are not
 * automatable at E2E level - Presidio redaction is server-side with graceful
 * fallback to original text, making assertions non-deterministic. These are
 * covered by unit tests in PresidioProvider.spec.js.
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6661
 */
import { test } from "../../../../fixtures/base.fixture";

test.describe(
  "PII Redaction — General Redaction Part 1: Builder UI",
  { tag: ["@feature=PII-redaction", "@cnxchatRegression", "@cnxchat-pii-redaction", "@IXHS-6661"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test(
      "IXHS-3270: Verify pii_redaction flag is available at the assistant level",
      { tag: ["@IXHS-6661", "@IXHS-3270"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();

        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));

        // Verify PII Redaction toggle and title are visible under Settings & Privacy
        await assert.assertElementVisible(rightMenu.settingsAndPrivacyLabel);
        await assert.assertElementVisible(rightMenu.piiRedactionToggle);
        await assert.assertElementVisible(rightMenu.piiRedactionTitle);
        console.log("IXHS-3270: PII Redaction toggle is visible at the assistant level");

        await rightMenu.closeCreateAssistantForm();
      }
    );

    test(
      "IXHS-3271: Verify default value of PII Redaction is set to True (Force ON)",
      { tag: ["@IXHS-6661", "@IXHS-3271"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();

        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));

        // Verify the PII toggle is ON by default (aria-checked="true")
        const ariaChecked = await rightMenu.piiRedactionToggle.getAttribute("aria-checked");
        await assert.assertEquals(
          "true",
          ariaChecked,
          "PII Redaction toggle should be ON (true) by default in a new assistant"
        );

        // Verify the reason textbox is NOT visible (only shows when PII is OFF)
        const reasonVisible = await rightMenu.isPiiReasonInputVisible();
        await assert.assertFalse(reasonVisible, "PII reason textbox should not be visible when PII is ON by default");

        console.log("IXHS-3271: PII Redaction defaults to ON (Force ON) in new assistant");

        await rightMenu.closeCreateAssistantForm();
      }
    );
  }
);
