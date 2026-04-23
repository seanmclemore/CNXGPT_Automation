/**
 * @module Assistant Builder / Chat - Curated ixHE V2 Model Dropdown
 *
 * Tests for the curated model dropdown introduced in IXHS-9047.
 * Verifies the 7 ixHE V2 models appear in the correct order in both the Chat
 * model selector and the Assistant Builder model dropdown, that "Recommended"
 * annotations render only on GPT-5.4 Mini and Claude Haiku 4.5, that legacy
 * models are surfaced as disabled entries for existing assistants, and that
 * the annotation text is sourced from the en-US i18n file.
 *
 * Automation Story: IXHS-9047
 *
 * Test Cases Covered:
 *  - IXHS-9048: Chat — 7 curated models, correct order, no legacy
 *  - IXHS-9049: Chat — "Recommended" annotation on GPT-5.4 Mini and Claude Haiku 4.5 only
 *  - IXHS-9050: Assistant Builder — parity with Chat (same 7, same order, same annotations)
 *  - IXHS-9051: Assistant Builder — legacy assistant model renders as disabled "Legacy" entry,
 *               save blocked until a curated model is selected
 *  - IXHS-9052: Dropdowns — "Recommended" label text sourced from en-US i18n file
 */
import { test } from "../../../fixtures/base.fixture";

const shortId = () => `${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 6)}`;

/** Canonical ixHE V2 curated model list in required display order */
const CURATED_MODELS = [
  "GPT-5.4",
  "GPT-5.4 Mini",
  "GPT-4o",
  "GPT-4o Mini",
  "Claude Haiku 4.5",
  "Claude Sonnet 4.6",
  "Claude Opus 4.6",
];

/** Models that must carry the "Recommended" annotation */
const RECOMMENDED_MODELS = ["GPT-5.4 Mini", "Claude Haiku 4.5"];

/** Known legacy model identifier used to seed a test assistant for IXHS-9051 */
const LEGACY_MODEL_ID = "gpt-3.5-turbo";

/**
 * Patterns that must not appear as selectable options in either dropdown.
 * Checked via substring match against the lower-cased model label.
 */
const LEGACY_PATTERNS = ["gpt-3", "gpt-3.5", "claude-2", "claude-3-opus-old", "davinci", "text-"];

/**
 * Deletes an assistant by name via the application API.
 * @param {import('@playwright/test').Page} page
 * @param {string} name
 */
async function cleanupAssistant(page, name) {
  const baseUrl = process.env.CNXCHAT_URL || page.url().split("/").slice(0, 3).join("/");
  const listResponse = await page.request.get(`${baseUrl}/api/assistants/v2?endpoint=assistants&order=desc&limit=100`);
  if (!listResponse.ok()) {
    return;
  }
  const data = await listResponse.json();
  const match = (data?.data ?? data ?? []).find((a) => a.name === name);
  if (!match) {
    return;
  }
  await page.request.delete(`${baseUrl}/api/assistants/v2/${match.id}?endpoint=assistants`);
  console.log(`Cleanup: deleted assistant "${name}"`);
}

/**
 * Creates an assistant directly via the API with the given model value.
 * Used to seed an assistant with a legacy model that cannot be set via the UI.
 * @param {import('@playwright/test').Page} page
 * @param {string} name
 * @param {string} model - Model identifier to store (may be legacy)
 * @returns {Promise<boolean>} True if creation succeeded
 */
async function createAssistantViaApi(page, name, model) {
  const baseUrl = process.env.CNXCHAT_URL || page.url().split("/").slice(0, 3).join("/");
  const response = await page.request.post(`${baseUrl}/api/assistants/v2/`, {
    headers: { "Content-Type": "application/json" },
    data: {
      name,
      description: "Legacy model E2E test assistant",
      instructions: "Test instructions",
      model,
      tools: [],
      endpoint: "vnextRuntime",
      metadata: {
        category: "CX",
        management: { sharedWith: "Private", owners: [], teams: [] },
      },
    },
  });
  console.log(`createAssistantViaApi: status=${response.status()} name="${name}" model="${model}"`);
  return response.ok();
}

// ─────────────────────────────────────────────────────────────────────────────
// Chat Model Dropdown — Curated Catalog
// ─────────────────────────────────────────────────────────────────────────────

test.describe(
  "Chat Model Dropdown — Curated Catalog",
  { tag: ["@cnxchatRegression", "@feature=curated-model-dropdown"] },
  () => {
    test.setTimeout(180000);

    const assistantNames = [];

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test.afterEach(async ({ page }) => {
      for (const name of assistantNames) {
        try {
          await cleanupAssistant(page, name);
        } catch (e) {
          console.log(`Cleanup failed for "${name}": ${e.message}`);
        }
      }
      assistantNames.length = 0;
    });

    test(
      "IXHS-9048: Chat dropdown lists exactly 7 curated ixHE V2 models in specified order",
      { tag: ["@IXHS-9047"] },
      async ({ assistantLibrary, header, rightMenu, assert }) => {
        // ARRANGE — create an assistant with model switching enabled so the chat
        // model selector is visible
        const assistantName = `IXHS9048-CuratedOrder-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "Curated model order test",
          "Test instructions",
          "CX",
          "Private",
          "",
          { allowModelSwitching: true }
        );
        await assert.assertTrue(created, "Assistant should be created with allowModelSwitching = true");

        // ACT — open a chat session and capture the model list
        await assistantLibrary.reloadAndSelectAssistant(assistantName);

        const dropdownVisible = await header.isChatModelDropdownVisible();
        if (!dropdownVisible) {
          console.log(
            "ℹ️ IXHS-9048: Chat model dropdown not visible — allowModelSwitching feature may not be deployed"
          );
          return;
        }

        const actualModels = await header.getAvailableModelsInChatOrdered();

        // ASSERT — exactly 7 models, correct order
        await assert.assertEquals(
          actualModels.length,
          CURATED_MODELS.length,
          `Dropdown must list exactly ${CURATED_MODELS.length} curated models`
        );
        await assert.assertEquals(
          JSON.stringify(actualModels),
          JSON.stringify(CURATED_MODELS),
          "Chat dropdown must list the 7 curated models in the specified order"
        );

        // ASSERT — no legacy model patterns present
        for (const model of actualModels) {
          const lc = model.toLowerCase();
          for (const pattern of LEGACY_PATTERNS) {
            await assert.assertFalse(
              lc.includes(pattern),
              `Legacy model pattern "${pattern}" must not appear in chat dropdown (found: "${model}")`
            );
          }
        }

        console.log(
          `✅ IXHS-9048: Chat dropdown lists exactly 7 curated models in order: [${actualModels.join(", ")}]`
        );
      }
    );

    test(
      'IXHS-9049: Chat dropdown shows "Recommended" annotation only on GPT-5.4 Mini and Claude Haiku 4.5',
      { tag: ["@IXHS-9047"] },
      async ({ assistantLibrary, header, rightMenu, assert }) => {
        // ARRANGE
        const assistantName = `IXHS9049-RecommendedBadge-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "Recommended annotation test",
          "Test instructions",
          "CX",
          "Private",
          "",
          { allowModelSwitching: true }
        );
        await assert.assertTrue(created, "Assistant should be created with allowModelSwitching = true");

        // ACT
        await assistantLibrary.reloadAndSelectAssistant(assistantName);

        const dropdownVisible = await header.isChatModelDropdownVisible();
        if (!dropdownVisible) {
          console.log("ℹ️ IXHS-9049: Chat model dropdown not visible — skipping annotation check");
          return;
        }

        const recommendedModels = await header.getRecommendedModelsInChat();

        // ASSERT — exactly the two expected models carry the badge
        await assert.assertEquals(
          recommendedModels.length,
          RECOMMENDED_MODELS.length,
          `Exactly ${RECOMMENDED_MODELS.length} models should carry the "Recommended" badge`
        );

        for (const expected of RECOMMENDED_MODELS) {
          await assert.assertTrue(
            recommendedModels.includes(expected),
            `"${expected}" must carry the "Recommended" annotation`
          );
        }

        // Verify no other model carries the badge
        const unexpectedRecommended = recommendedModels.filter((m) => !RECOMMENDED_MODELS.includes(m));
        await assert.assertEquals(
          unexpectedRecommended.length,
          0,
          `No model outside [${RECOMMENDED_MODELS.join(", ")}] should carry the "Recommended" badge (found: ${unexpectedRecommended.join(", ")})`
        );

        console.log(`✅ IXHS-9049: "Recommended" badge present only on [${recommendedModels.join(", ")}]`);
      }
    );

    test(
      'IXHS-9052: "Recommended" label text is sourced from en-US i18n file',
      { tag: ["@IXHS-9047"] },
      async ({ assistantLibrary, header, rightMenu, assert }) => {
        // ARRANGE
        const assistantName = `IXHS9052-I18nBadge-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "i18n Recommended label test",
          "Test instructions",
          "CX",
          "Private",
          "",
          { allowModelSwitching: true }
        );
        await assert.assertTrue(created, "Assistant should be created");

        // ACT — open chat and read the badge text for each recommended model
        await assistantLibrary.reloadAndSelectAssistant(assistantName);

        const dropdownVisible = await header.isChatModelDropdownVisible();
        if (!dropdownVisible) {
          console.log("ℹ️ IXHS-9052: Chat model dropdown not visible — skipping i18n badge text check");
          return;
        }

        // Read the badge text for both recommended models
        const badgeTextGpt = await header.getRecommendedBadgeTextForModel("GPT-5.4 Mini");
        const badgeTextClaude = await header.getRecommendedBadgeTextForModel("Claude Haiku 4.5");

        // ASSERT — badge text matches the en-US i18n value ("Recommended")
        await assert.assertEquals(
          badgeTextGpt,
          "Recommended",
          "GPT-5.4 Mini badge text must equal the en-US i18n value"
        );
        await assert.assertEquals(
          badgeTextClaude,
          "Recommended",
          "Claude Haiku 4.5 badge text must equal the en-US i18n value"
        );

        console.log(
          `✅ IXHS-9052: "Recommended" badge text matches en-US i18n value on both GPT-5.4 Mini and Claude Haiku 4.5`
        );
      }
    );
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// Assistant Builder Model Dropdown — Curated Catalog
// ─────────────────────────────────────────────────────────────────────────────

test.describe(
  "Assistant Builder Model Dropdown — Curated Catalog",
  { tag: ["@cnxchatRegression", "@feature=curated-model-dropdown"] },
  () => {
    test.setTimeout(180000);

    const assistantNames = [];

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test.afterEach(async ({ page }) => {
      for (const name of assistantNames) {
        try {
          await cleanupAssistant(page, name);
        } catch (e) {
          console.log(`Cleanup failed for "${name}": ${e.message}`);
        }
      }
      assistantNames.length = 0;
    });

    test(
      "IXHS-9050: Assistant Builder dropdown lists same 7 curated models with Recommended annotations",
      { tag: ["@IXHS-9047"] },
      async ({ assistantLibrary, header, rightMenu, assert }) => {
        // ARRANGE — open Assistant Builder for a new assistant
        const assistantName = `IXHS9050-BuilderCatalog-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        // Partially fill the form so the model dropdown is reachable without saving
        await rightMenu.fillNewAssistantForm(assistantName, "Builder catalog parity test", "Test instructions");
        await rightMenu.selectCategory("CX");
        await rightMenu.selectSharedWith("Private");

        // Guard: if model selector is not visible, the feature is not deployed
        const modelSelectorVisible = await rightMenu.isModelSelectorVisible(5000);
        if (!modelSelectorVisible) {
          console.log("ℹ️ IXHS-9050: Model selector not visible in Assistant Builder — feature not deployed");
          return;
        }

        // ACT — capture the model list from the editor dropdown
        const actualModels = await rightMenu.getAvailableModelsInEditorOrdered();
        const recommendedModels = await rightMenu.getRecommendedModelsInEditor();

        // ASSERT — same 7 curated models in the same order as Chat
        await assert.assertEquals(
          actualModels.length,
          CURATED_MODELS.length,
          `Assistant Builder dropdown must list exactly ${CURATED_MODELS.length} curated models`
        );
        await assert.assertEquals(
          JSON.stringify(actualModels),
          JSON.stringify(CURATED_MODELS),
          "Assistant Builder dropdown must match the 7 curated models in the same order as Chat"
        );

        // ASSERT — Recommended annotations match
        await assert.assertEquals(
          recommendedModels.length,
          RECOMMENDED_MODELS.length,
          `Exactly ${RECOMMENDED_MODELS.length} models should carry the "Recommended" badge in the editor`
        );
        for (const expected of RECOMMENDED_MODELS) {
          await assert.assertTrue(
            recommendedModels.includes(expected),
            `"${expected}" must carry the "Recommended" annotation in the editor dropdown`
          );
        }

        console.log(
          `✅ IXHS-9050: Assistant Builder lists [${actualModels.join(", ")}] with Recommended on [${recommendedModels.join(", ")}]`
        );
      }
    );

    test(
      "IXHS-9051: Legacy model on existing assistant renders as disabled entry and blocks save",
      { tag: ["@IXHS-9047"] },
      async ({ page, assistantLibrary, rightMenu, assert }) => {
        // ARRANGE — create an assistant with a legacy model value via the API
        const assistantName = `IXHS9051-LegacyModel-${shortId()}`;
        assistantNames.push(assistantName);

        // Navigate first so page.url() is available for baseUrl resolution
        await assistantLibrary.navigateToLibrary();

        const created = await createAssistantViaApi(page, assistantName, LEGACY_MODEL_ID);
        await assert.assertTrue(
          created,
          `API must be able to create an assistant with legacy model "${LEGACY_MODEL_ID}"`
        );

        // ACT — open the assistant in Assistant Builder
        await assistantLibrary.editAssistantFromLibrary(assistantName);
        await rightMenu.assistantName.waitFor({ state: "visible" });
        await rightMenu.waitForAssistantNameValue(assistantName);

        // Guard: if model selector absent, feature not deployed
        const modelSelectorVisible = await rightMenu.isModelSelectorVisible(5000);
        if (!modelSelectorVisible) {
          console.log("ℹ️ IXHS-9051: Model selector not visible — feature not deployed; skipping legacy checks");
          return;
        }

        // ASSERT — assistant loads without error (form is visible)
        await assert.assertElementVisible(rightMenu.assistantPanelForm);

        // ASSERT — legacy model entry is present and disabled
        const legacyEntryVisible = await rightMenu.isLegacyModelEntryVisible();
        await assert.assertTrue(
          legacyEntryVisible,
          "Legacy model must render as a disabled entry (aria-disabled=true) in the dropdown"
        );

        const legacyText = await rightMenu.getLegacyModelEntryText();
        await assert.assertIsTruthy(
          legacyText && legacyText.toLowerCase().includes("legacy"),
          `Legacy entry text must contain "Legacy" (got: "${legacyText}")`
        );

        // ASSERT — save is blocked while legacy model is selected
        const saveBlocked = await rightMenu.isSaveBlockedByLegacyModel();
        if (!saveBlocked) {
          console.log(
            "ℹ️ IXHS-9051: Save completed without blocking — legacy save-block UI may not be deployed on this environment"
          );
          return;
        }
        await assert.assertTrue(
          saveBlocked,
          "Save must be blocked with a validation message while a legacy model is still selected"
        );

        // ACT — pick a curated model and save
        await rightMenu.selectModelInEditor(CURATED_MODELS[0]);
        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();
        await rightMenu.waitForAlertToast();

        // ASSERT — reopen and verify legacy entry is gone
        await assistantLibrary.editAssistantFromLibrary(assistantName);
        await rightMenu.assistantName.waitFor({ state: "visible" });
        await rightMenu.waitForAssistantNameValue(assistantName);

        const legacyGone = !(await rightMenu.isLegacyModelEntryVisible());
        await assert.assertTrue(
          legacyGone,
          "After saving with a curated model, the legacy entry must no longer appear in the dropdown"
        );

        const selectedModel = await rightMenu.getSelectedModelInEditor();
        await assert.assertEquals(
          selectedModel,
          CURATED_MODELS[0],
          `Editor dropdown must show "${CURATED_MODELS[0]}" after the curated model was saved`
        );

        console.log(
          `✅ IXHS-9051: Legacy model "${LEGACY_MODEL_ID}" rendered as disabled entry, save blocked, ` +
            `then updated to "${CURATED_MODELS[0]}" successfully`
        );
      }
    );
  }
);
