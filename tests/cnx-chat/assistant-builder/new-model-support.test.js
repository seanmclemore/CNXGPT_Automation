/**
 * @module Assistant Builder — New OpenAI Model Support
 *
 * Tests for the new Azure OpenAI model additions (IXHS-8213).
 * Verifies that GPT-4.1, GPT-4.1 Mini, GPT-5 Mini, GPT-5.3, GPT-5.4,
 * GPT-5.4 Pro, and GPT-5.4 Mini are available in the assistant builder
 * model dropdown when USE_DB_MODEL_CONFIG=true.
 *
 * Automation Story: IXHS-8213 (branch: story/IXHS-8213-new-openai-models-e2e)
 *
 * Test Cases Covered:
 *  - IXHS-8515: Verify all new Azure OpenAI models appear in assistant builder model dropdown
 *  - IXHS-8516: Verify assistant can be created and saved with a new OpenAI model (GPT-4.1)
 *  - IXHS-8517: Verify existing models (GPT-4o, GPT-4o Mini) are unaffected by new model additions
 */
import { test } from "../../../fixtures/base.fixture";

const shortId = () => `${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 6)}`;

/**
 * Regex patterns for the 7 new models added in IXHS-8213.
 * Using patterns instead of exact strings so point-release renames
 * (e.g. "GPT-4.1 Preview") don't break the test.
 */
const NEW_MODEL_PATTERNS = [
  { label: "GPT-4.1", pattern: /^GPT-4\.1$/i },
  { label: "GPT-4.1 Mini", pattern: /^GPT-4\.1[- ]mini$/i },
  { label: "GPT-5 Mini", pattern: /^GPT-5[- ]mini$/i },
  { label: "GPT-5.3", pattern: /^GPT-5\.3$/i },
  { label: "GPT-5.4", pattern: /^GPT-5\.4$/i },
  { label: "GPT-5.4 Pro", pattern: /^GPT-5\.4[- ]pro$/i },
  { label: "GPT-5.4 Mini", pattern: /^GPT-5\.4[- ]mini$/i },
];

/** Exact display labels for pre-existing models that must not regress */
const LEGACY_MODELS = [
  { label: "GPT-4o", pattern: /^GPT-4o$/i },
  { label: "GPT-4o Mini", pattern: /^GPT-4o Mini$/i },
];

/**
 * Deletes an assistant via the application API by name.
 * @param {import('@playwright/test').Page} page
 * @param {string} name
 */
async function cleanupAssistant(page, name) {
  const baseUrl = process.env.CNXCHAT_URL || page.url().split("/").slice(0, 3).join("/");
  const listUrl = `${baseUrl}/api/assistants/v2?endpoint=assistants&order=desc&limit=100`;

  const listResponse = await page.request.get(listUrl);
  if (!listResponse.ok()) {
    console.log(`Cleanup: failed to list assistants (${listResponse.status()}) — skipping`);
    return;
  }

  const data = await listResponse.json();
  const assistants = data?.data ?? data ?? [];
  const match = assistants.find((a) => a.name === name);

  if (!match) {
    console.log(`Cleanup: assistant "${name}" not found via API — skipping`);
    return;
  }

  const deleteUrl = `${baseUrl}/api/assistants/v2/${match.id}?endpoint=assistants`;
  const deleteResponse = await page.request.delete(deleteUrl);
  if (deleteResponse.ok()) {
    console.log(`Cleanup: deleted assistant "${name}"`);
  } else {
    console.log(`Cleanup: failed to delete assistant "${name}" (${deleteResponse.status()})`);
  }
}

test.describe(
  "New OpenAI Model Support — Model Dropdown",
  { tag: ["@cnxchatRegression", "@feature=model-support"] },
  () => {
    test.setTimeout(120000);

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test(
      "IXHS-8515: Verify all new Azure OpenAI models appear in assistant builder model dropdown",
      { tag: ["@IXHS-8213"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        await assistantLibrary.openAssistantBuilder();

        const available = await rightMenu.isModelSelectorVisible();
        test.skip(!available, "Model selector not present — USE_DB_MODEL_CONFIG may be disabled on this environment");

        const models = await rightMenu.getAvailableModelsInEditor();
        console.log(`Available models (${models.length}): ${models.join(", ")}`);

        await assert.assertArrayLengthGreaterThan(models, 0);

        for (const { label, pattern } of NEW_MODEL_PATTERNS) {
          const found = models.some((m) => pattern.test(m));
          await assert.assertTrue(
            found,
            `Expected new model matching "${label}" (${pattern}) to be present. Available: [${models.join(", ")}]`
          );
          console.log(`✅ Found new model: ${label}`);
        }

        console.log(
          `✅ IXHS-8515: All ${NEW_MODEL_PATTERNS.length} new models are present in the assistant builder dropdown`
        );
      }
    );
  }
);

test.describe(
  "New OpenAI Model Support — Assistant Creation",
  { tag: ["@cnxchatRegression", "@feature=model-support"] },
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
          console.log(`Cleanup: could not delete assistant "${name}": ${e.message}`);
        }
      }
      assistantNames.length = 0;
    });

    test(
      "IXHS-8516: Verify assistant can be created and saved with a new OpenAI model (GPT-4.1)",
      { tag: ["@IXHS-8213"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        const assistantName = `IXHS8516-GPT41-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.openAssistantBuilder();

        const available = await rightMenu.isModelSelectorVisible();
        test.skip(!available, "Model selector not present — USE_DB_MODEL_CONFIG may be disabled on this environment");

        const availableModels = await rightMenu.getAvailableModelsInEditor();
        const gpt41Model = availableModels.find((m) => /^GPT-4\.1$/i.test(m));
        test.skip(
          !gpt41Model,
          `GPT-4.1 not available on this environment — available: [${availableModels.join(", ")}]`
        );

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "New model support test",
          "Test instructions for GPT-4.1",
          "CX",
          "Private",
          "",
          { model: gpt41Model }
        );
        await assert.assertTrue(created, "Assistant should be created successfully with GPT-4.1");

        // Verify the model persisted after save
        await assistantLibrary.editAssistantFromLibrary(assistantName);
        await rightMenu.assistantName.waitFor({ state: "visible" });
        await rightMenu.waitForAssistantNameValue(assistantName);

        const persistedModel = await rightMenu.getSelectedModelInEditor();
        await assert.assertTrue(
          /^GPT-4\.1$/i.test(persistedModel),
          `Model should persist as GPT-4.1 after save, got "${persistedModel}"`
        );

        console.log(
          `✅ IXHS-8516: Assistant created with GPT-4.1 and model persisted after save — "${persistedModel}"`
        );
      }
    );

    test(
      "IXHS-9075: New assistant created via UI defaults to GPT-5.4 model",
      { tag: ["@IXHS-9075"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        const assistantName = `IXHS9075-DefaultGPT54-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.openAssistantBuilder();

        const available = await rightMenu.isModelSelectorVisible();
        test.skip(!available, "Model selector not present — USE_DB_MODEL_CONFIG may be disabled on this environment");

        // Verify the default model shown in a new assistant builder form is GPT-5.4
        const defaultModel = await rightMenu.getSelectedModelInEditor();
        console.log(`Default model in new assistant builder: "${defaultModel}"`);
        await assert.assertTrue(
          /^GPT-5\.4$/i.test(defaultModel),
          `New assistant builder should default to GPT-5.4, got "${defaultModel}"`
        );

        // Create the assistant without explicitly selecting a model
        const created = await rightMenu.createNewAssistant(
          assistantName,
          "Default model regression test",
          "Test instructions for default model check",
          "CX",
          "Private"
        );
        await assert.assertTrue(created, "Assistant should be created successfully");

        // Open the assistant editor and verify the persisted model is GPT-5.4
        await assistantLibrary.editAssistantFromLibrary(assistantName);
        await rightMenu.assistantName.waitFor({ state: "visible" });
        await rightMenu.waitForAssistantNameValue(assistantName);

        const persistedModel = await rightMenu.getSelectedModelInEditor();
        await assert.assertTrue(
          /^GPT-5\.4$/i.test(persistedModel),
          `Saved assistant should have GPT-5.4 as its model, got "${persistedModel}"`
        );

        console.log(
          `✅ IXHS-9075: New assistant defaults to GPT-5.4 — builder default: "${defaultModel}", persisted: "${persistedModel}"`
        );
      }
    );

    test(
      "IXHS-8517: Verify existing models (GPT-4o, GPT-4o Mini) are unaffected by new model additions",
      { tag: ["@IXHS-8213"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        const assistantName = `IXHS8517-LegacyModel-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.openAssistantBuilder();

        const available = await rightMenu.isModelSelectorVisible();
        test.skip(!available, "Model selector not present — USE_DB_MODEL_CONFIG may be disabled on this environment");

        const availableModels = await rightMenu.getAvailableModelsInEditor();
        console.log(`Available models (${availableModels.length}): ${availableModels.join(", ")}`);

        // Assert total count grew to cover new models alongside legacy ones
        const minExpected = NEW_MODEL_PATTERNS.length + LEGACY_MODELS.length;
        await assert.assertArrayLengthGreaterThan(availableModels, minExpected - 1);

        // Verify all legacy models are still present (exact pattern match, not substring)
        for (const { label, pattern } of LEGACY_MODELS) {
          const found = availableModels.some((m) => pattern.test(m));
          await assert.assertTrue(
            found,
            `Legacy model "${label}" should still be present but was not found. Available: [${availableModels.join(", ")}]`
          );
          console.log(`✅ Legacy model still present: ${label}`);
        }

        // Create an assistant with GPT-4o Mini to confirm it still works end-to-end
        const legacyModel = availableModels.find((m) => /^GPT-4o Mini$/i.test(m));
        test.skip(!legacyModel, "GPT-4o Mini not available — skipping creation check");

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "Legacy model regression test",
          "Test instructions for GPT-4o Mini",
          "CX",
          "Private",
          "",
          { model: legacyModel }
        );
        await assert.assertTrue(created, `Assistant should be created successfully with legacy model "${legacyModel}"`);

        console.log(
          `✅ IXHS-8517: Legacy models present, total=${availableModels.length} (≥${minExpected}). Created assistant with "${legacyModel}" successfully.`
        );
      }
    );
  }
);
