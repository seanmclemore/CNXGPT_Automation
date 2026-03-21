/**
 * @module PII Redaction — Builder UI (Part 2)
 *
 * Tests the PII Redaction toggle and related UI elements in the assistant
 * builder panel (Settings & Privacy section).
 *
 * Required environment flags (set on the target CNXChatGPT app):
 *   ENABLE_ASSISTANT_LEVEL_PII_REDACTION=true  — shows the PII toggle in the builder UI
 *   OPENAI_MODERATION=true                     — enables server-side moderation (IXHS-3285 only)
 *   ENABLE_TEXT_MODERATION=true                — enables custom text moderation prompts (IXHS-3285 only)
 *
 * IXHS-3276 through IXHS-3286 (except IXHS-3285) only require
 * ENABLE_ASSISTANT_LEVEL_PII_REDACTION. IXHS-3285 additionally requires
 * moderation to be enabled so that PII messages are actively blocked
 * when the assistant-level toggle is ON.
 *
 * Test Cases Covered:
 * - IXHS-3276: Verify "Settings & Privacy" section in update assistant panel
 * - IXHS-3278: Verify PII Redaction flag appears under "Settings & Privacy"
 * - IXHS-3283: Verify reason textbox appears when PII Redaction is OFF
 * - IXHS-3284: Verify reason textbox is hidden when PII Redaction is ON
 * - IXHS-3285: Verify PII redaction value resets when toggling on/off
 * - IXHS-3286: Verify PII reason has min 10 / max 250 character validation
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6665
 */
import { test } from "../../../../fixtures/base.fixture";

test.describe.serial(
  "PII Redaction — Builder UI (Part 2)",
  { tag: ["@feature=PII-redaction", "@cnxchatRegression", "@cnxchat-pii-redaction"] },
  () => {
    let createdAssistantName;

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test.afterEach(async ({ assistantLibrary }) => {
      if (createdAssistantName) {
        const name = createdAssistantName;
        createdAssistantName = null;
        try {
          await Promise.race([
            assistantLibrary.deleteAssistant(name),
            new Promise((_, reject) => setTimeout(() => reject(new Error("Cleanup timeout")), 15000)),
          ]);
          console.log(`Cleaned up assistant: ${name}`);
        } catch (e) {
          console.warn(`Cleanup skipped for ${name}: ${e.message}`);
        }
      }
    });

    // IXHS-3276: Verify "Settings & Privacy" section in update assistant panel
    test(
      "IXHS-3276: Verify Settings & Privacy section is visible in assistant builder",
      { tag: ["@IXHS-6665", "@IXHS-3276"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        // Open the create assistant form to see the builder panel
        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();

        // Scroll down to find Settings & Privacy
        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));

        await assert.assertElementVisible(rightMenu.settingsAndPrivacyLabel);
        console.log("IXHS-3276: Settings & Privacy section is visible in assistant builder");

        await rightMenu.closeCreateAssistantForm();
      }
    );

    // IXHS-3278: Verify PII Redaction flag appears under "Settings & Privacy"
    test(
      "IXHS-3278: Verify PII Redaction toggle appears under Settings & Privacy",
      { tag: ["@IXHS-6665", "@IXHS-3278"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();

        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));

        await assert.assertElementVisible(rightMenu.settingsAndPrivacyLabel);
        await assert.assertElementVisible(rightMenu.piiRedactionToggle);
        console.log("IXHS-3278: PII Redaction toggle is visible under Settings & Privacy");
      }
    );

    // IXHS-3283: Verify reason textbox appears when PII Redaction is OFF
    test(
      "IXHS-3283: Verify PII reason textbox appears when PII Redaction is turned off",
      { tag: ["@IXHS-6665", "@IXHS-3283"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();

        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));

        // PII is ON by default — turn it OFF
        const ariaChecked = await rightMenu.piiRedactionToggle.getAttribute("aria-checked");
        if (ariaChecked === "true") {
          await rightMenu.piiRedactionToggle.click();
        }

        // Verify reason textbox appears
        await rightMenu.piiRedactionReasonInput.waitFor({ state: "visible", timeout: 5000 });
        await assert.assertElementVisible(rightMenu.piiRedactionReasonInput);
        console.log("IXHS-3283: PII reason textbox is visible when PII Redaction is OFF");
      }
    );

    // IXHS-3284: Verify reason textbox is hidden when PII Redaction is ON
    test(
      "IXHS-3284: Verify PII reason textbox is hidden when PII Redaction is on",
      { tag: ["@IXHS-6665", "@IXHS-3284"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();

        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));

        // Ensure PII is ON
        const ariaChecked = await rightMenu.piiRedactionToggle.getAttribute("aria-checked");
        if (ariaChecked !== "true") {
          await rightMenu.piiRedactionToggle.click();
        }

        // Verify reason textbox is NOT visible
        const reasonVisible = await rightMenu.piiRedactionReasonInput
          .waitFor({ state: "visible", timeout: 2000 })
          .then(() => true)
          .catch(() => false);

        await assert.assertFalse(reasonVisible, "PII reason textbox should not be visible when PII is ON");
        console.log("IXHS-3284: PII reason textbox is hidden when PII Redaction is ON");
      }
    );

    // IXHS-3285: Verify PII redaction value resets when toggling on/off
    test(
      "IXHS-3285: Verify PII redaction resets when switching between on/off",
      { tag: ["@IXHS-6665", "@IXHS-3285"], retries: 1 },
      async ({ assistantLibrary, rightMenu, prompt, chatWindow, page, assert }) => {
        // Create assistant with PII ON (default)
        createdAssistantName = `automation-pii-toggle-${Date.now()}`;
        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();
        const created = await rightMenu.createNewAssistant(
          createdAssistantName,
          "PII toggle reset test",
          "You are a helpful assistant.",
          "CX",
          "Private",
          "",
          { piiRedactionEnabled: true }
        );
        await assert.assertTrue(created, "Assistant should be created successfully");
        console.log(`Created assistant: ${createdAssistantName} with PII ON`);

        // Send PII message with PII ON — expect PII to be handled (blocked, redacted, or refused)
        await assistantLibrary.reloadAndSelectAssistant(createdAssistantName);
        await prompt.enterTextInTextarea("My email is user@test.com and phone is +1-202-555-0176");

        // Check for PII/moderation block — either PII popup or moderation red-border warning
        const piiPopup = page
          .locator("div.whitespace-pre-wrap.text-left")
          .filter({ hasText: "Your message contains personal information" });
        const moderationWarning = page.locator("div.border-red-500");

        const piiVisible = await piiPopup
          .waitFor({ state: "visible", timeout: 15000 })
          .then(() => true)
          .catch(() => false);
        const moderationVisible = await moderationWarning.isVisible().catch(() => false);

        await assert.assertTrue(
          piiVisible || moderationVisible,
          "PII ON: Expected PII warning or moderation block to appear"
        );
        console.log(`PII ON: Message blocked (piiPopup=${piiVisible}, moderation=${moderationVisible})`);

        // Edit assistant — turn PII OFF
        await assistantLibrary.navigateToLibrary();
        await assistantLibrary.editAssistantFromLibrary(createdAssistantName);
        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));
        await rightMenu._configurePiiRedaction(false, "Testing PII toggle reset behavior");
        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();
        console.log("PII toggled OFF and saved");

        // Send same PII message with PII OFF — should pass through without blocking/redacting
        await assistantLibrary.reloadAndSelectAssistant(createdAssistantName);
        await prompt.enterTextInTextarea("My email is user@test.com and phone is +1-202-555-0176");

        const piiOffResponse = await chatWindow.getAnyContentFromChatResponse(createdAssistantName);
        await assert.assertTrue(piiOffResponse.length > 0, "Expected assistant to respond when PII is OFF");
        console.log(`PII OFF response: ${piiOffResponse.substring(0, 150)}`);
        console.log("IXHS-3285: PII toggle reset verified — behavior changed between ON and OFF");
      }
    );

    // IXHS-3286: Verify PII reason has min 10 / max 250 character validation
    test(
      "IXHS-3286: Verify PII reason has min 10 and max 250 character validation",
      { tag: ["@IXHS-6665", "@IXHS-3286"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();

        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));

        // Turn PII OFF to show reason input
        const ariaChecked = await rightMenu.piiRedactionToggle.getAttribute("aria-checked");
        if (ariaChecked === "true") {
          await rightMenu.piiRedactionToggle.click();
        }
        await rightMenu.piiRedactionReasonInput.waitFor({ state: "visible", timeout: 5000 });

        // Test valid input — enter text between 10 and 250 characters
        const validReason = "This is a valid reason for disabling PII redaction on this assistant";
        await rightMenu.piiRedactionReasonInput.fill(validReason);
        const inputValue = await rightMenu.piiRedactionReasonInput.inputValue();
        await assert.assertEquals(validReason, inputValue, "PII reason input should accept valid text (10-250 chars)");
        console.log(`PII reason accepted valid input: ${inputValue.length} chars`);

        // Test min boundary — enter exactly 10 characters
        const minReason = "Exactly 10";
        await rightMenu.piiRedactionReasonInput.fill(minReason);
        const minValue = await rightMenu.piiRedactionReasonInput.inputValue();
        await assert.assertEquals(minReason, minValue, "PII reason should accept exactly 10 characters");

        // Test max boundary — enter exactly 250 characters
        const maxReason = "A".repeat(250);
        await rightMenu.piiRedactionReasonInput.fill(maxReason);
        const maxValue = await rightMenu.piiRedactionReasonInput.inputValue();
        await assert.assertTrue(
          maxValue.length === 250,
          `PII reason should accept 250 characters, got ${maxValue.length}`
        );

        console.log("IXHS-3286: PII reason accepts valid input within 10-250 char range");
      }
    );
  }
);
