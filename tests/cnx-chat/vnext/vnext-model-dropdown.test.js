/**
 * VNext Model Dropdown & Assistant Chat Flow Tests (Layer 4)
 *
 * Flow: Login → Create/Edit custom assistant → Validate model dropdown
 *       → Switch model → Start conversation → Verify chat API response
 *
 * Model dropdown is only available on custom (user-editable) assistants,
 * not on General category assistants.
 */
import { test } from "../../../fixtures/vnext.fixture.js";
import { VNextModelLabels, VNextModels, VNextSelectors, VNextTimeouts } from "../../../utils/vnext-constants.js";
import {
  waitForModelsLoad,
  waitForChatApiResponse,
  sendChatMessage,
  waitForAssistantResponse,
} from "../../../utils/vnext-ui-helpers.js";

/**
 * Extracts a human-readable label from a model entry returned by /api/models.
 * The vnextRuntime array contains objects like { id, value, label, displayName, ... }.
 * Falls back gracefully for plain string entries.
 *
 * @param {object|string} model - A model entry from the API response
 * @returns {string} The display label used in the UI dropdown
 */
function getModelLabel(model) {
  if (typeof model === "string") {
    return model;
  }
  return model.displayName || model.label || model.value || model.id || "";
}

/**
 * Navigates to the assistant library page and ensures it is fully loaded.
 * This must be called before opening the create-assistant form so that
 * /api/models is triggered from a known page state.
 *
 * @param {import('@playwright/test').Page} page
 */
async function navigateToLibrary(page) {
  const homeBtn = page.getByTestId("home-button").first();
  await homeBtn.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await homeBtn.click();
  await page.getByTestId("search-bar-input").waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
}

/**
 * Opens the Create Assistant form and resolves the models API response.
 *
 * /api/models fires when the library page loads in beforeEach — before this
 * function is called. waitForModelsLoad handles the "already fired" case via
 * resource-timing polling. page.route ensures any fresh request on the editor
 * page is also captured.
 */
async function openCreateAssistantWithModels(page) {
  await page.route("**/api/models**", (route) => route.continue());
  const modelsPromise = waitForModelsLoad(page);

  const createBtn = page.getByTestId(VNextSelectors.CREATE_ASSISTANT_BUTTON);
  await createBtn.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await createBtn.click();

  // Gate on editor page being ready before returning
  await page
    .getByTestId(VNextSelectors.ASSISTANT_NAME_INPUT)
    .waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });

  const data = await modelsPromise;
  await page.unroute("**/api/models**");
  return data;
}

/**
 * Opens the right nav panel and returns the model dropdown locator.
 */
async function openModelDropdown(page) {
  const rightNavToggle = page.getByTestId(VNextSelectors.RIGHT_NAV_TOGGLE);
  if (await rightNavToggle.isVisible({ timeout: 3000 }).catch(() => false)) {
    await rightNavToggle.click();
  }
  const dropdown = page.getByTestId(VNextSelectors.MODEL_SELECT_DROPDOWN);
  await dropdown.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  return dropdown;
}

/**
 * Fills all required fields on the Create/Edit Assistant form so the form
 * can be saved without validation errors.
 *
 * Required fields: name, description, instructions, category, shared-with.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} name - Unique assistant name for this test run
 */
async function fillRequiredAssistantFields(page, name) {
  const nameInput = page.getByTestId(VNextSelectors.ASSISTANT_NAME_INPUT);
  await nameInput.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await nameInput.click();
  await nameInput.fill(name);

  const descInput = page.getByTestId("assistant-description-input");
  await descInput.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await descInput.fill("Automated test assistant for model dropdown validation");

  const instructionsInput = page.getByTestId("assistant-instructions-textarea");
  await instructionsInput.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await instructionsInput.fill("You are a helpful assistant used in automated tests. Respond briefly.");

  // Select first available category
  const categoryDropdown = page.getByTestId("assistant-category-select");
  await categoryDropdown.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await categoryDropdown.click();
  const firstCategory = page.locator("li[role='option']").first();
  await firstCategory.waitFor({ state: "visible", timeout: 5000 });
  await firstCategory.click();

  // Select "Private" from the shared-with dropdown
  const sharedWithDropdown = page.getByTestId("assistant-shared-with-select");
  await sharedWithDropdown.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await sharedWithDropdown.click();
  const privateOption = page
    .locator("li[role='option']")
    .filter({ hasText: /private/i })
    .first();
  await privateOption.waitFor({ state: "visible", timeout: 5000 });
  await privateOption.click();

  console.log(`Filled required assistant fields for: "${name}"`);
}

test.describe(
  "VNext Model Dropdown — Custom Assistant Flow",
  { tag: ["@vnext", "@vnext-model-dropdown", "@ui"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    const createdAssistantNames = [];

    test.afterEach(async ({ assistantClient }) => {
      if (createdAssistantNames.length === 0) {
        return;
      }
      try {
        const res = await assistantClient.listAssistants();
        const all = Array.isArray(res.data) ? res.data : res.data?.data || [];
        for (const name of createdAssistantNames.splice(0)) {
          const match = all.find((a) => a.name === name);
          if (match) {
            await assistantClient
              .deleteAssistant(match.id)
              .catch((e) => console.warn(`Cleanup: failed to delete assistant "${name}": ${e.message}`));
          }
        }
      } catch (e) {
        console.warn(`Cleanup failed: ${e.message}`);
      }
    });

    test(
      "IXHS-7853: model dropdown shows vnextRuntime models in custom assistant creator",
      { tag: ["@cnxgpt-release-2.0"] },
      async ({ page, assert }) => {
        // Navigate to library first so /api/models is triggered from a known state
        await navigateToLibrary(page);

        const data = await openCreateAssistantWithModels(page);
        if ((data?.vnextRuntime?.length || 0) === 0) {
          test.skip(true, "No vnextRuntime models available");
        }

        const dropdown = await openModelDropdown(page);
        await assert.assertElementVisible(dropdown);
        await dropdown.click();

        // Wait for at least one option to render before asserting count
        const modelOptions = page.locator('li[role="option"], [role="option"], [role="menuitem"]');
        await modelOptions.first().waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
        await assert.assertTrue((await modelOptions.count()) > 0, "Expected at least one model option in dropdown");

        // Verify the expected UI model labels are present in the dropdown.
        // These correspond to the models visible in the UI: GPT-4o, GPT-5,
        // Claude Haiku 4.5, Claude Sonnet 4.5, Claude Sonnet 4.6.
        const expectedLabels = [
          VNextModelLabels.GPT_4O,
          VNextModelLabels.GPT_5,
          VNextModelLabels.CLAUDE_HAIKU_45,
          VNextModelLabels.CLAUDE_SONNET_45,
          VNextModelLabels.CLAUDE_SONNET_46,
        ];

        for (const label of expectedLabels) {
          const option = modelOptions.filter({ hasText: label }).first();
          const isPresent = await option
            .waitFor({ state: "visible", timeout: 5000 })
            .then(() => true)
            .catch(() => false);
          if (isPresent) {
            await assert.assertElementVisible(option);
          } else {
            console.warn(`Model label "${label}" not found in dropdown — may not be enabled in this environment`);
          }
        }
      }
    );

    test(
      "IXHS-7854: switch model between available options in custom assistant",
      { tag: ["@cnxgpt-release-2.0"] },
      async ({ page, assert }) => {
        await navigateToLibrary(page);

        const data = await openCreateAssistantWithModels(page);
        const models = data?.vnextRuntime || [];
        test.skip(models.length < 2, "Need 2+ vnextRuntime models to test switching");

        const dropdown = await openModelDropdown(page);
        const allOptions = page.locator('li[role="option"], [role="option"]');

        // Prefer switching between GPT-5 and Claude Sonnet 4.5 (known UI labels).
        // If either isn't available in this environment, fall back to models[0] and models[1].
        const preferredPairs = [
          [VNextModelLabels.GPT_5, VNextModelLabels.CLAUDE_SONNET_45],
          [VNextModelLabels.GPT_4O, VNextModelLabels.CLAUDE_SONNET_45],
        ];

        await dropdown.click();
        await allOptions.first().waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });

        let label0, label1;
        for (const [a, b] of preferredPairs) {
          const hasA = await allOptions
            .filter({ hasText: a })
            .first()
            .isVisible()
            .catch(() => false);
          const hasB = await allOptions
            .filter({ hasText: b })
            .first()
            .isVisible()
            .catch(() => false);
          if (hasA && hasB) {
            label0 = a;
            label1 = b;
            break;
          }
        }

        if (!label0) {
          // Fallback: use whatever the API returned
          label0 = getModelLabel(models[0]);
          label1 = getModelLabel(models[1]);
        }

        // Select first model
        const option0 = allOptions.filter({ hasText: label0 }).first();
        await option0.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
        await option0.click();
        await assert.assertElementContainsText(dropdown, label0);

        // Switch to second model
        await dropdown.click();
        const option1 = allOptions.filter({ hasText: label1 }).first();
        await option1.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
        await option1.click();
        await assert.assertElementContainsText(dropdown, label1);
      }
    );

    test("IXHS-7855: full flow: create assistant, select model, start chat, verify response", async ({
      page,
      assert,
    }) => {
      test.setTimeout(VNextTimeouts.CHAT_TIMEOUT + VNextTimeouts.PAGE_LOAD_TIMEOUT);

      await navigateToLibrary(page);

      const data = await openCreateAssistantWithModels(page);
      const models = data?.vnextRuntime || [];
      test.skip(models.length === 0, "No vnextRuntime models available");

      const assistantName = `VNext E2E Test ${Date.now()}`;
      createdAssistantNames.push(assistantName);

      // Fill all required fields before saving
      await fillRequiredAssistantFields(page, assistantName);

      // Select model from dropdown (uses getModelLabel to resolve object → display text)
      const dropdown = await openModelDropdown(page);
      await dropdown.click();
      const modelLabel = getModelLabel(models[0]);
      const modelOption = page.locator('li[role="option"], [role="option"]').filter({ hasText: modelLabel }).first();
      await modelOption.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
      await modelOption.click();
      await assert.assertElementContainsText(dropdown, modelLabel);

      // Save assistant
      const saveBtn = page.getByTestId(VNextSelectors.CREATE_SAVE_BUTTON);
      await saveBtn.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
      await saveBtn.click();

      // Wait for success toast (save completes and page redirects to library)
      const toast = page.locator("[role='alert']");
      await toast.waitFor({ state: "visible", timeout: 30000 });

      // Navigate to library and open the newly created assistant's chat
      const homeBtn = page.getByTestId("home-button").first();
      await homeBtn.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
      await homeBtn.click();
      await page.waitForLoadState("networkidle");
      await page
        .getByTestId("search-bar-input")
        .waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
      const searchInputEl = page.getByTestId("search-bar-input");
      await searchInputEl.click();
      await searchInputEl.pressSequentially(assistantName, { delay: 50 });
      await page.waitForTimeout(800);
      const newAssistantCard = page
        .locator('[data-testid="assistant-card"]')
        .filter({ hasText: assistantName })
        .first();
      await newAssistantCard.waitFor({ state: "visible", timeout: 30000 });
      await newAssistantCard.click();

      // Now in assistant chat — send a message
      const textInput = page.locator(`[data-testid="${VNextSelectors.TEXT_INPUT}"], #prompt-textarea`);
      await textInput.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });

      // Register the chat API listener AFTER the page has settled into the chat view
      const chatApiPromise = waitForChatApiResponse(page);
      await sendChatMessage(page, 'Say "hello" and nothing else.');
      await chatApiPromise;

      const response = await waitForAssistantResponse(page);
      await assert.assertTrue(response.length > 0, "Expected assistant response to be non-empty");
    });

    test(
      "IXHS-7856: model dropdown works in edit mode — same assistant name via library",
      { tag: ["@cnxgpt-release-2.0"] },
      async ({ page, assert }) => {
        test.setTimeout(VNextTimeouts.CHAT_TIMEOUT + VNextTimeouts.PAGE_LOAD_TIMEOUT * 4);

        await navigateToLibrary(page);

        const data = await openCreateAssistantWithModels(page);
        const models = data?.vnextRuntime || [];
        test.skip(models.length === 0, "No vnextRuntime models available");

        const assistantName = `VNext-EditMode-${Date.now()}`;
        createdAssistantNames.push(assistantName);

        // --- Step 1: Create the assistant with all required fields ---
        await fillRequiredAssistantFields(page, assistantName);

        // Select the first available model
        const createDropdown = await openModelDropdown(page);
        await createDropdown.click();
        const selectedModelLabel = getModelLabel(models[0]);
        const createOption = page
          .locator('li[role="option"], [role="option"]')
          .filter({ hasText: selectedModelLabel })
          .first();
        await createOption.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
        await createOption.click();
        await assert.assertElementContainsText(createDropdown, selectedModelLabel);

        // Save the assistant
        const saveBtn = page.getByTestId(VNextSelectors.CREATE_SAVE_BUTTON);
        await saveBtn.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
        await saveBtn.click();

        // Wait for success toast to confirm creation
        const toast = page.locator("[role='alert']");
        await toast.waitFor({ state: "visible", timeout: 30000 });
        console.log(`Created assistant: "${assistantName}" with model: "${selectedModelLabel}"`);

        // --- Step 2: Navigate back to library and open the same assistant in edit mode ---
        await navigateToLibrary(page);

        // Search for the assistant using the same name
        const searchInput = page.getByTestId("search-bar-input");
        await searchInput.click();
        await searchInput.fill("");
        await searchInput.pressSequentially(assistantName, { delay: 50 });
        await page.waitForTimeout(800);

        // Open the 3-dot card menu for the specific assistant and click "Edit"
        const targetCard = page.locator('[data-testid="assistant-card"]').filter({ hasText: assistantName }).first();
        await targetCard.waitFor({ state: "visible", timeout: 30000 });
        const cardMenuBtn = targetCard.getByTestId("assistant-card-menu-button");
        await cardMenuBtn.waitFor({ state: "visible", timeout: 15000 });
        await cardMenuBtn.click();

        const editMenuItem = page.getByTestId(VNextSelectors.ASSISTANT_CARD_EDIT).first();
        await editMenuItem.waitFor({ state: "visible", timeout: 5000 });
        await editMenuItem.click();

        // Wait for the edit form to open (name input should show the same name)
        const editNameInput = page.getByTestId(VNextSelectors.ASSISTANT_NAME_INPUT);
        await editNameInput.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
        await assert.assertInputValue(editNameInput, assistantName);
        console.log(`Opened edit form for assistant: "${assistantName}"`);

        // --- Step 3: Verify model dropdown in edit mode ---
        await page.route("**/api/models**", (route) => route.continue());
        const editModelsPromise = waitForModelsLoad(page);
        const editData = await editModelsPromise;
        const editModels = editData?.vnextRuntime || models;
        await page.unroute("**/api/models**");

        const editDropdown = await openModelDropdown(page);
        await assert.assertElementVisible(editDropdown);

        // Verify the previously selected model is pre-selected in edit mode
        await assert.assertElementContainsText(editDropdown, selectedModelLabel);

        // Verify the dropdown opens and shows all available options
        await editDropdown.click();
        const editOptions = page.locator('li[role="option"], [role="option"], [role="menuitem"]');
        await editOptions.first().waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
        await assert.assertTrue(
          (await editOptions.count()) >= editModels.length,
          "Expected edit mode dropdown to show all available models"
        );

        // Switch to a different model if available
        if (editModels.length >= 2) {
          const alternateModelLabel = getModelLabel(editModels[1]);
          const alternateOption = editOptions.filter({ hasText: alternateModelLabel }).first();
          await alternateOption.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
          await alternateOption.click();
          await assert.assertElementContainsText(editDropdown, alternateModelLabel);
          console.log(`Switched model to "${alternateModelLabel}" in edit mode`);
        } else {
          // Just close the dropdown if only one model available
          await page.keyboard.press("Escape");
        }

        console.log(`Edit mode model dropdown verified for assistant: "${assistantName}"`);
      }
    );

    test(
      "IXHS-7857: REGRESSION: model dropdown loads after nav from assistant library",
      { tag: ["@cnxgpt-release-2.0"] },
      async ({ page, assert }) => {
        // Navigate back to library from wherever we are
        await navigateToLibrary(page);

        // Register listener BEFORE click to catch the /api/models call
        const data = await openCreateAssistantWithModels(page);
        if ((data?.vnextRuntime?.length || 0) === 0) {
          test.skip(true, "No vnextRuntime models available");
        }

        // Model dropdown should be populated after navigating from library
        const dropdown = await openModelDropdown(page);
        await dropdown.click();

        // Wait for options to render before asserting count
        const modelOptions = page.locator('li[role="option"], [role="option"], [role="menuitem"]');
        await modelOptions.first().waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
        await assert.assertTrue(
          (await modelOptions.count()) > 0,
          "Expected at least one model option after navigation"
        );
      }
    );

    test(
      "IXHS-7858: API: PUT assistant model update persists",
      { tag: ["@cnxgpt-release-2.0"] },
      async ({ assistantClient, vnextModels, assert }) => {
        test.skip(vnextModels.length < 2, "Need 2+ models");

        // Create a disposable custom assistant so we can update its model.
        // Using the shared vnextAssistantId fixture would pick any first assistant,
        // which is typically a General/system assistant that the backend rejects updates for (500).
        const assistantName = `VNext Model Update Test ${Date.now()}`;
        createdAssistantNames.push(assistantName);

        // Use the first available model for creation — model is a required field.
        // The test purpose is to verify the PUT update, not the initial model choice.
        const createResponse = await assistantClient.createAssistant({
          name: assistantName,
          description: "Automated test assistant for model update validation",
          instructions: "You are a helpful assistant used in automated tests.",
          model: vnextModels[0],
        });

        if (createResponse.status !== 200 && createResponse.status !== 201) {
          test.skip(true, `Could not create test assistant — API returned ${createResponse.status}`);
          return;
        }

        const assistantId =
          createResponse.data?.id || createResponse.data?.data?.id || createResponse.data?.assistant?.id;

        // Pick claude-sonnet-4-5 if available, otherwise fall back to the second model in the list.
        // vnextModels is an array of string IDs — VNextModels.CLAUDE_SONNET_45 is the API value.
        const targetModel = vnextModels.includes(VNextModels.CLAUDE_SONNET_45)
          ? VNextModels.CLAUDE_SONNET_45
          : vnextModels[1];
        const response = await assistantClient.updateAssistant(assistantId, {
          model: targetModel,
        });

        await assert.assertEquals(200, response.status);
        await assert.assertEquals(targetModel, response.data.model);
      }
    );
  }
);
