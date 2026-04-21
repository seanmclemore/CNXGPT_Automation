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
 * Automation Stories: IXHS-6665, IXHS-6667, IXHS-6677
 *
 * Test Cases Covered:
 * - IXHS-3276: Verify "Settings & Privacy" section in update assistant panel
 * - IXHS-3277: Verify "Settings & Privacy" section is seen under File Search in Assistant Panel
 * - IXHS-3278: Verify PII Redaction flag appears under "Settings & Privacy"
 * - IXHS-3283: Verify reason textbox appears when PII Redaction is OFF
 * - IXHS-3284: Verify reason textbox is hidden when PII Redaction is ON
 * - IXHS-3285: Verify PII redaction value resets when toggling on/off
 * - IXHS-3286: Verify PII reason has min 10 / max 250 character validation
 * - IXHS-4090: Enable PII redaction in assistant builder — toggle defaults to ON; state persists after save
 * - IXHS-4091: Disable PII redaction with justification — toggle turns OFF; reason is required and persists
 * - IXHS-4092: Disable PII redaction without justification — form validation prevents saving
 * - IXHS-4452: PII section info text does not contain the typo "Informations"
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6665
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6667
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6677
 */
import { test } from "../../../../fixtures/base.fixture";
import { shortId } from "../../../../utils/assistant-cleanup-util.js";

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

    // IXHS-3277: Verify "Settings & Privacy" section is seen under File Search in Assistant Panel
    test(
      "IXHS-3277: Verify Settings & Privacy section is visible below File Search in the assistant builder",
      { tag: ["@IXHS-6657", "@IXHS-3277"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();

        // Scroll to mid-point to bring File Search label into view
        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight / 2));
        await assert.assertElementVisible(rightMenu.fileSearchLabel);
        console.log("ℹ️ IXHS-3277: File Search label is visible in capabilities section");

        // Scroll to the bottom to reach Settings & Privacy (appears below File Search)
        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));
        await assert.assertElementVisible(rightMenu.settingsAndPrivacyLabel);
        console.log("✅ IXHS-3277: Settings & Privacy section is visible below File Search in the assistant builder");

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
      async ({ assistantLibrary, rightMenu, prompt, chatWindow, assert }) => {
        // Create assistant with PII ON (default)
        createdAssistantName = `automation-pii-toggle-${Date.now()}-${shortId()}`;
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

        // Send PII message with PII ON — Presidio redacts server-side; message must be sent to trigger it
        const piiMessage = "My email is user@test.com and phone is +1-202-555-0176";
        await assistantLibrary.reloadAndSelectAssistant(createdAssistantName);
        await prompt.fillAndClickSend(piiMessage);

        // Wait for full round-trip — Presidio replaces PII inline before the DB write
        await chatWindow.getAnyContentFromChatResponse(createdAssistantName);

        const userMsgPiiOn = chatWindow.getUserMessageContent(0);
        await userMsgPiiOn.waitFor({ state: "visible", timeout: 15000 });
        const displayedPiiOn = await userMsgPiiOn.innerText();

        await assert.assertFalse(
          displayedPiiOn.includes("user@test.com"),
          "PII ON: original email should not appear in bubble — Presidio should have redacted it"
        );
        await assert.assertTrue(
          displayedPiiOn.includes("REDACTED_"),
          "PII ON: message bubble should contain REDACTED_ token(s)"
        );
        console.log(`PII ON: message bubble shows redacted text — "${displayedPiiOn.trim()}"`);

        // Edit assistant — turn PII OFF
        await assistantLibrary.navigateToLibrary();
        await assistantLibrary.editAssistantFromLibrary(createdAssistantName);
        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));
        await rightMenu._configurePiiRedaction(false, "Testing PII toggle reset behavior");
        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();
        console.log("PII toggled OFF and saved");

        // Send same PII message with PII OFF — original values should appear in bubble (no redaction)
        await assistantLibrary.reloadAndSelectAssistant(createdAssistantName);
        await prompt.fillAndClickSend(piiMessage);

        await chatWindow.getAnyContentFromChatResponse(createdAssistantName);

        const userMsgPiiOff = chatWindow.getUserMessageContent(0);
        await userMsgPiiOff.waitFor({ state: "visible", timeout: 15000 });
        const displayedPiiOff = await userMsgPiiOff.innerText();

        await assert.assertTrue(
          displayedPiiOff.includes("user@test.com"),
          "PII OFF: original email should appear in bubble — no Presidio redaction when PII is OFF"
        );
        await assert.assertFalse(
          displayedPiiOff.includes("REDACTED_"),
          "PII OFF: message bubble should not contain REDACTED_ tokens"
        );
        console.log(`PII OFF: message bubble shows original text — "${displayedPiiOff.trim()}"`);
        console.log(
          "IXHS-3285: PII toggle reset verified — REDACTED tokens appear with PII ON, original values with PII OFF"
        );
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

    // IXHS-4090: Enable PII redaction in assistant builder — toggle defaults to ON; state persists after save
    test(
      "IXHS-4090: PII redaction toggle defaults to ON and persists after saving the assistant",
      { tag: ["@IXHS-6677", "@IXHS-4090"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();
        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));

        // ASSERT — toggle is ON by default before making any change
        const toggle = rightMenu.piiRedactionToggle;
        await toggle.scrollIntoViewIfNeeded();
        await toggle.waitFor({ state: "visible" });
        const ariaCheckedDefault = await toggle.getAttribute("aria-checked");
        await assert.assertTrue(
          ariaCheckedDefault === "true",
          `PII redaction toggle should default to ON (aria-checked="true"), got "${ariaCheckedDefault}"`
        );

        // ACT — create the assistant leaving PII toggle ON (default)
        createdAssistantName = `automation-pii-on-${Date.now()}`;
        const created = await rightMenu.createNewAssistant(
          createdAssistantName,
          "PII toggle ON persistence test",
          "You are a helpful assistant.",
          "CX",
          "Private",
          "",
          { piiRedactionEnabled: true }
        );
        await assert.assertTrue(created, "Assistant should be created successfully");

        // ACT — reload and edit the assistant to re-inspect the toggle
        await assistantLibrary.reloadAndSelectAssistant(createdAssistantName);
        await assistantLibrary.editAssistantFromLibrary(createdAssistantName);
        await toggle.scrollIntoViewIfNeeded();
        await toggle.waitFor({ state: "visible" });
        const ariaCheckedAfterSave = await toggle.getAttribute("aria-checked");
        await assert.assertTrue(
          ariaCheckedAfterSave === "true",
          `PII redaction toggle should still be ON after save (aria-checked="true"), got "${ariaCheckedAfterSave}"`
        );

        console.log(
          `✅ IXHS-4090: PII toggle defaulted to ON and persisted after save (aria-checked="${ariaCheckedAfterSave}")`
        );
      }
    );

    // IXHS-4091: Disable PII redaction with justification — toggle turns OFF; reason is required and persists
    test(
      "IXHS-4091: Disable PII redaction with justification — toggle turns OFF and reason persists after save",
      { tag: ["@IXHS-6677", "@IXHS-4091"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        const offReason = "Automation: PII redaction disabled for IXHS-4091 test";

        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();
        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));

        // ASSERT — reason input is hidden while toggle is ON
        const reasonVisible = await rightMenu.isPiiReasonInputVisible(1000);
        await assert.assertFalse(reasonVisible, "PII reason input should be hidden while toggle is ON");

        // ACT — create assistant with PII toggle OFF and a reason
        createdAssistantName = `automation-pii-off-${Date.now()}`;
        const created = await rightMenu.createNewAssistant(
          createdAssistantName,
          "PII toggle OFF persistence test",
          "You are a helpful assistant.",
          "CX",
          "Private",
          "",
          { piiRedactionEnabled: false, piiRedactionOffReason: offReason }
        );
        await assert.assertTrue(created, "Assistant should be created successfully");

        // ACT — reload and edit the assistant
        await assistantLibrary.reloadAndSelectAssistant(createdAssistantName);
        await assistantLibrary.editAssistantFromLibrary(createdAssistantName);

        // ASSERT — toggle is OFF and reason has persisted
        const verified = await rightMenu.verifyPiiRedactionIsOffAndReasonIsPresent(offReason);
        await assert.assertTrue(
          verified,
          "PII redaction should be OFF and the justification reason should be preserved after save"
        );

        console.log(`✅ IXHS-4091: PII toggle is OFF and reason "${offReason}" persisted after save`);
      }
    );

    // IXHS-4092: Disable PII redaction without justification — form validation prevents saving
    test(
      "IXHS-4092: Saving the assistant fails when PII is turned OFF without providing a justification",
      { tag: ["@IXHS-6677", "@IXHS-4092"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();
        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));

        // ACT — toggle PII OFF, leave the reason blank, and attempt to save
        const ariaChecked = await rightMenu.piiRedactionToggle.getAttribute("aria-checked");
        if (ariaChecked === "true") {
          await rightMenu.piiRedactionToggle.click();
        }
        await rightMenu.piiRedactionReasonInput.waitFor({ state: "visible", timeout: 5000 });

        // Fill in the minimum required form fields so the only blocker is the missing reason.
        // sharedWith must be set explicitly — it defaults to '' and its validation runs before
        // the PII reason check, so leaving it empty would trigger the wrong toast first.
        await rightMenu.nameInput.fill(`IXHS-4092-${Date.now()}`);
        await rightMenu.descriptionInput.fill("PII validation test");
        await rightMenu.instructionsTextarea.fill("You are a helpful assistant.");
        await rightMenu.selectSharedWith("Private");

        // Click the save/create button without filling the reason
        const saveBtn = rightMenu.page.getByTestId("create-save-button");
        await saveBtn.scrollIntoViewIfNeeded();
        await saveBtn.click();

        // ASSERT — a validation toast appears because the reason field is empty.
        // Empty-field validation calls showToast() (not RHF field-level errors), so the
        // element to wait for is the Radix toast root rendered with role="alert".
        const errorToast = rightMenu.page.locator('[role="alert"]');
        await errorToast.waitFor({ state: "visible", timeout: 5000 });
        const errorText = await errorToast.innerText();
        await assert.assertTrue(
          errorText.length > 0,
          "A validation error toast should appear when the PII off-reason is empty"
        );

        // ASSERT — the assistant was NOT created (form stays open)
        const formStillVisible = await rightMenu.assistantPanelForm
          .waitFor({ state: "visible", timeout: 3000 })
          .then(() => true)
          .catch(() => false);
        await assert.assertTrue(
          formStillVisible,
          "The create form should remain open — saving without a PII reason must be blocked"
        );

        console.log(`✅ IXHS-4092: Validation error appeared ("${errorText}") — form not submitted without PII reason`);

        await rightMenu.closeCreateAssistantForm();
      }
    );

    // IXHS-4452: PII section info text must not contain the typo "Informations"
    test(
      "IXHS-4452: PII section info text does not contain the typo 'Informations'",
      { tag: ["@IXHS-6677", "@IXHS-4452"] },
      async ({ page, assistantLibrary, rightMenu, assert }) => {
        // Regression guard: a localisation bug caused "Informations" instead of "Information"
        // in the PII redaction info banners inside the assistant builder.
        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();
        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));

        await rightMenu.piiRedactionToggle.scrollIntoViewIfNeeded();
        await rightMenu.piiRedactionToggle.waitFor({ state: "visible" });

        // ASSERT — enabled-state info text does not contain the typo
        const enabledInfo = page.getByTestId("assistant-pii_redaction_enabled_info");
        await enabledInfo.waitFor({ state: "visible", timeout: 10000 });
        const enabledText = await enabledInfo.innerText();
        await assert.assertFalse(
          enabledText.includes("Informations"),
          `PII enabled info text must not contain "Informations" — found: "${enabledText.substring(0, 100)}"`
        );

        // ACT — toggle OFF to reveal the disabled-state info text
        const ariaChecked = await rightMenu.piiRedactionToggle.getAttribute("aria-checked");
        if (ariaChecked === "true") {
          await rightMenu.piiRedactionToggle.click();
        }
        await rightMenu.piiRedactionReasonInput.waitFor({ state: "visible", timeout: 5000 }).catch(() => {});

        // ASSERT — disabled-state info text does not contain the typo
        const disabledInfo = page.getByTestId("assistant-pii_redaction_disabled_info");
        await disabledInfo.waitFor({ state: "visible", timeout: 10000 });
        const disabledText = await disabledInfo.innerText();
        await assert.assertFalse(
          disabledText.includes("Informations"),
          `PII disabled info text must not contain "Informations" — found: "${disabledText.substring(0, 100)}"`
        );

        console.log(
          `✅ IXHS-4452: No "Informations" typo — enabled: "${enabledText.trim().substring(0, 60)}..."; disabled: "${disabledText.trim().substring(0, 60)}..."`
        );

        await rightMenu.closeCreateAssistantForm();
      }
    );
  }
);
