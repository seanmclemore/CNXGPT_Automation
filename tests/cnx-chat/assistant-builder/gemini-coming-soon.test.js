/**
 * @module GPT — Gemini (Coming Soon) Disabled Entry
 *
 * Tests for the static "Gemini (Coming Soon)" presentational entry in the
 * Chat and Assistant Builder model dropdowns (IXHS-9034).
 * Gemini is a non-selectable, purely UI placeholder — no provider is wired.
 *
 * Automation Story: IXHS-9034
 *
 * Test Cases Covered:
 *  - IXHS-9035: Chat - Verify 'Gemini (Coming Soon)' appears as disabled entry in model dropdown
 *  - IXHS-9036: Chat - Verify 'Gemini (Coming Soon)' cannot be selected via click or keyboard
 *  - IXHS-9037: Assistant Builder - Verify 'Gemini (Coming Soon)' appears as disabled entry in model dropdown
 *  - IXHS-9038: Assistant Builder - Verify existing model selection persists on save with Gemini disabled entry present
 */
import { test } from "../../../fixtures/base.fixture";
import { AssistantsClient } from "../../../api-clients/cnxgpt/assistant.client";

const shortId = () => `${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 6)}`;

const GEMINI_LABEL = "Gemini (Coming Soon)";
const GEMINI_TEST_ID = "model-option-gemini-coming-soon";

/**
 * Opens the assistant builder model dropdown and returns the listbox + the
 * Gemini list item locator. Centralises the editor dropdown plumbing so the
 * three call sites below stay in sync if the markup changes.
 *
 * Locators avoid raw text matching: the trigger and listbox are role/testid
 * based, and the Gemini option is found via `getByRole('option', { name })`
 * which Playwright resolves against the ARIA accessible name.
 *
 * @param {object} rightMenu
 */
async function openEditorDropdownAndLocateGemini(rightMenu) {
  const triggerBtn = rightMenu.modelSelectDropdown.getByTestId("select-dropdown-button");
  await triggerBtn.scrollIntoViewIfNeeded();
  await triggerBtn.waitFor({ state: "visible" });
  await triggerBtn.click();

  const listbox = rightMenu.modelSelectDropdown.getByRole("listbox");
  await listbox.waitFor({ state: "visible", timeout: 5000 });

  const geminiItem = listbox.getByRole("option", { name: GEMINI_LABEL });
  await geminiItem.waitFor({ state: "visible", timeout: 10000 });

  return { triggerBtn, listbox, geminiItem };
}

// ─────────────────────────────────────────────────────────────────────────────
// CHAT DROPDOWN TESTS
// ─────────────────────────────────────────────────────────────────────────────

test.describe(
  "Gemini Coming Soon — Chat Model Dropdown",
  { tag: ["@IXHS-9034", "@cnxchatRegression", "@feature=gemini-coming-soon"] },
  () => {
    test.setTimeout(120000);

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test(
      "IXHS-9035: Chat - Verify 'Gemini (Coming Soon)' appears as disabled entry in model dropdown",
      { tag: ["@IXHS-9035"] },
      async ({ page, header, assert }) => {
        const dropdownVisible = await header.isChatModelDropdownVisible();
        test.skip(!dropdownVisible, "Chat model dropdown not visible — runtime model switching may be disabled");

        // Open the dropdown and verify the Gemini entry is present + disabled
        await header.chatModelDropdownButton.click();
        const geminiOption = page.getByTestId(GEMINI_TEST_ID);
        await geminiOption.waitFor({ state: "visible", timeout: 10000 });
        await assert.assertTrue(
          await geminiOption.isDisabled(),
          `"${GEMINI_LABEL}" must be disabled in the chat dropdown`
        );

        // Close, reopen, and verify it's still there and still disabled
        await page.keyboard.press("Escape");
        await header.chatModelDropdownButton.click();
        await geminiOption.waitFor({ state: "visible", timeout: 10000 });
        await assert.assertTrue(
          await geminiOption.isDisabled(),
          `"${GEMINI_LABEL}" must remain disabled after closing and reopening the dropdown`
        );

        await page.keyboard.press("Escape");
        console.log(`✅ IXHS-9035: "${GEMINI_LABEL}" persists as a disabled entry across dropdown open/close`);
      }
    );

    test(
      "IXHS-9036: Chat - Verify 'Gemini (Coming Soon)' cannot be selected via click or keyboard",
      { tag: ["@IXHS-9036"] },
      async ({ page, header, assert }) => {
        const dropdownVisible = await header.isChatModelDropdownVisible();
        test.skip(!dropdownVisible, "Chat model dropdown not visible — runtime model switching may be disabled");

        const originalModel = await header.getSelectedModelInChat();
        console.log(`Original selected model: "${originalModel}"`);

        // Attempt 1: click the disabled entry
        await header.chatModelDropdownButton.click();
        const geminiOption = page.getByTestId(GEMINI_TEST_ID);
        await geminiOption.waitFor({ state: "visible", timeout: 10000 });
        await geminiOption.click({ force: true }).catch(() => {
          /* disabled buttons absorb the click */
        });
        await page.keyboard.press("Escape");

        await assert.assertEquals(
          originalModel,
          await header.getSelectedModelInChat(),
          `Model must not change after clicking disabled "${GEMINI_LABEL}"`
        );

        // Attempt 2: keyboard Enter on the disabled entry
        await header.chatModelDropdownButton.click();
        await geminiOption.waitFor({ state: "visible", timeout: 10000 });
        await geminiOption.press("Enter").catch(() => {
          /* disabled buttons absorb the key */
        });
        await page.keyboard.press("Escape");

        await assert.assertEquals(
          originalModel,
          await header.getSelectedModelInChat(),
          `Model must not change after keyboard Enter on disabled "${GEMINI_LABEL}"`
        );
        console.log(`✅ IXHS-9036: "${GEMINI_LABEL}" cannot be selected — model remains "${originalModel}"`);
      }
    );
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// ASSISTANT BUILDER EDITOR DROPDOWN TESTS
// ─────────────────────────────────────────────────────────────────────────────

test.describe(
  "Gemini Coming Soon — Assistant Builder Model Dropdown",
  { tag: ["@IXHS-9034", "@cnxchatRegression", "@feature=gemini-coming-soon"] },
  () => {
    test.setTimeout(180000);

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test(
      "IXHS-9037: Assistant Builder - Verify 'Gemini (Coming Soon)' appears as disabled entry in model dropdown",
      { tag: ["@IXHS-9037"] },
      async ({ page, assistantLibrary, rightMenu, assert }) => {
        await assistantLibrary.openAssistantBuilder();

        const modelSelectorVisible = await rightMenu.isModelSelectorVisible();
        test.skip(!modelSelectorVisible, "Model selector not present — USE_DB_MODEL_CONFIG may be disabled");

        const { geminiItem } = await openEditorDropdownAndLocateGemini(rightMenu);

        // Editor uses <li aria-disabled="true"> rather than a disabled button
        await assert.assertEquals(
          "true",
          await geminiItem.getAttribute("aria-disabled"),
          `"${GEMINI_LABEL}" must have aria-disabled="true" in the editor dropdown`
        );

        // Selection must not change after clicking the disabled entry
        const selectedBefore = await rightMenu.getSelectedModelInEditor().catch(() => null);
        await geminiItem.click({ force: true }).catch(() => {
          /* aria-disabled absorbs the click */
        });
        await page.keyboard.press("Escape");

        const selectedAfter = await rightMenu.getSelectedModelInEditor().catch(() => null);
        if (selectedBefore && selectedAfter) {
          await assert.assertEquals(
            selectedBefore,
            selectedAfter,
            `Editor model must not change after clicking disabled "${GEMINI_LABEL}"`
          );
        }
        console.log(`✅ IXHS-9037: "${GEMINI_LABEL}" is correctly disabled in the assistant builder dropdown`);
      }
    );

    test(
      "IXHS-9038: Assistant Builder - Verify existing model selection persists on save with Gemini disabled entry present",
      { tag: ["@IXHS-9038"] },
      async ({ page, assistantLibrary, rightMenu, assert }) => {
        const assistantName = `IXHS9038-GeminiPresent-${shortId()}`;

        try {
          await assistantLibrary.openAssistantBuilder();

          const modelSelectorVisible = await rightMenu.isModelSelectorVisible();
          test.skip(!modelSelectorVisible, "Model selector not present — USE_DB_MODEL_CONFIG may be disabled");

          // Confirm Gemini is present in the dropdown before save (without selecting it)
          await openEditorDropdownAndLocateGemini(rightMenu);
          await page.keyboard.press("Escape");

          const selectedModel = await rightMenu.getSelectedModelInEditor();
          console.log(`Selected model before save: "${selectedModel}"`);

          // Save the assistant with the default model
          const created = await rightMenu.createNewAssistant(
            assistantName,
            "Gemini presence regression test",
            "Verify Gemini disabled entry does not affect model persistence",
            "CX",
            "Private"
          );
          await assert.assertTrue(created, "Assistant should be created successfully");

          // Re-open the saved assistant and verify the model persisted
          await assistantLibrary.editAssistantFromLibrary(assistantName);
          await rightMenu.assistantName.waitFor({ state: "visible" });
          await rightMenu.waitForAssistantNameValue(assistantName);

          const persistedModel = await rightMenu.getSelectedModelInEditor();
          await assert.assertEquals(
            selectedModel,
            persistedModel,
            `Model must persist after save. Expected "${selectedModel}", got "${persistedModel}"`
          );

          // Gemini must still be present and still disabled after reload
          const { geminiItem } = await openEditorDropdownAndLocateGemini(rightMenu);
          await assert.assertEquals(
            "true",
            await geminiItem.getAttribute("aria-disabled"),
            `"${GEMINI_LABEL}" must still be disabled after reload`
          );
          await page.keyboard.press("Escape");

          console.log(
            `✅ IXHS-9038: Model "${persistedModel}" persisted after save; "${GEMINI_LABEL}" remains disabled`
          );
        } finally {
          // Per-test cleanup — guarantees the created assistant is removed
          // even when an assertion above fails. Avoids shared mutable state.
          await new AssistantsClient(page.request)
            .deleteAssistantByName(assistantName)
            .catch((e) => console.log(`Cleanup: could not delete assistant "${assistantName}": ${e.message}`));
        }
      }
    );
  }
);
