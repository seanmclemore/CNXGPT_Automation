/**
 * VNext Claude Sonnet 4-5 — Browser UI E2E Tests (Layer 4)
 *
 * Validates Claude-specific behaviour through the full browser stack:
 *   - Model selection persists from the dropdown
 *   - Sending a message with Claude selected returns a response in the UI
 *   - Streaming renders progressively (stop button appears before completion)
 *
 * Helpers are intentionally shared with vnext-model-dropdown.test.js — the same
 * openCreateAssistantWithModels / openModelDropdown pattern is used here so that
 * the logic is consistent and any future refactoring updates both files.
 *
 * Requirement coverage: Req 1, 2, 3
 */
import { test } from "../../../fixtures/vnext.fixture.js";
import { VNextModels, VNextModelLabels, VNextSelectors, VNextTimeouts } from "../../../utils/vnext-constants.js";
import {
  waitForModelsLoad,
  waitForChatApiResponse,
  sendChatMessage,
  waitForAssistantResponse,
} from "../../../utils/vnext-ui-helpers.js";

/**
 * Opens the Create Assistant form and resolves the models API response.
 * Mirrors openCreateAssistantWithModels from vnext-model-dropdown.test.js.
 */
async function openCreateAssistantWithModels(page) {
  await page.route("**/api/models**", (route) => route.continue());
  const modelsPromise = waitForModelsLoad(page);

  const createBtn = page.getByTestId(VNextSelectors.CREATE_ASSISTANT_BUTTON);
  await createBtn.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await createBtn.click();

  await page
    .getByTestId(VNextSelectors.ASSISTANT_NAME_INPUT)
    .waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });

  const data = await modelsPromise;
  await page.unroute("**/api/models**");
  return data;
}

/**
 * Opens the right nav panel and returns the model dropdown locator.
 * Mirrors openModelDropdown from vnext-model-dropdown.test.js.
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
 * Clicks the save button, waits for the POST /api/assistants response, then
 * navigates to the assistant library, searches for the assistant by name (with
 * retry), and opens its chat. The text input must be visible before returning.
 * @param {import('@playwright/test').Page} page
 * @param {string} name - The assistant name to search for and open
 */
async function navigateToAssistantChat(page, name) {
  // Set up the save response interceptor HERE — before filling any fields — so
  // we cannot miss the POST even if the form auto-submits after the last dropdown
  // is selected (which would fire the POST before the old late-setup could catch it).
  // 60 s timeout since this promise is created well before the save button is clicked.
  const saveResponsePromise = page.waitForResponse(
    (res) => res.url().includes("/api/assistants") && !res.url().includes("/chat") && res.request().method() === "POST",
    { timeout: 60000 }
  );

  // Fill all required fields before saving
  const descInput = page.getByTestId("assistant-description-input");
  await descInput.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await descInput.fill("Automated test assistant");

  const instructionsInput = page.getByTestId("assistant-instructions-textarea");
  await instructionsInput.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await instructionsInput.fill("You are a helpful assistant for automated testing.");

  const categoryDropdown = page.getByTestId("assistant-category-select");
  await categoryDropdown.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await categoryDropdown.click();
  const firstCategory = page.locator("li[role='option']").first();
  await firstCategory.waitFor({ state: "visible", timeout: 5000 });
  await firstCategory.click();

  const sharedWithDropdown = page.getByTestId("assistant-shared-with-select");
  await sharedWithDropdown.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await sharedWithDropdown.click();
  const privateOption = page
    .locator("li[role='option']")
    .filter({ hasText: /private/i })
    .first();
  await privateOption.waitFor({ state: "visible", timeout: 5000 });
  await privateOption.click();

  // Click save only if the form is still open — it may have auto-submitted after
  // the last dropdown selection, navigating away before we reach this point.
  const saveBtn = page.getByTestId(VNextSelectors.CREATE_SAVE_BUTTON);
  const isSaveBtnVisible = await saveBtn.isVisible({ timeout: 3000 }).catch(() => false);
  if (isSaveBtnVisible) {
    await saveBtn.click();
  }

  const saveResponse = await saveResponsePromise;
  if (saveResponse.status() !== 200 && saveResponse.status() !== 201) {
    throw new Error(`Assistant save failed — API returned ${saveResponse.status()}`);
  }
  // Brief pause to allow the UI to fully update after the response
  await page.waitForTimeout(500);

  // Navigate back to the library
  const homeBtn = page.getByTestId("home-button").first();
  await homeBtn.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await homeBtn.click();
  await page.waitForLoadState("networkidle");
  await page.getByTestId("search-bar-input").waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });

  // Retry search up to 5 times — the library may serve a cached list
  const assistantCard = page.locator('[data-testid="assistant-card"]').filter({ hasText: name }).first();
  let cardFound = false;

  for (let attempt = 0; attempt < 5; attempt++) {
    const searchInput = page.getByTestId("search-bar-input");
    await searchInput.click();
    await searchInput.fill("");
    await searchInput.pressSequentially(name, { delay: 50 });
    await page.waitForTimeout(2000);
    cardFound = await assistantCard.isVisible({ timeout: 5000 }).catch(() => false);
    if (cardFound) {
      break;
    }
    if (attempt < 4) {
      await page.reload();
      await page.waitForLoadState("networkidle");
      const retryHomeBtn = page.getByTestId("home-button").first();
      await retryHomeBtn.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
      await retryHomeBtn.click();
      await page
        .getByTestId("search-bar-input")
        .waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
    }
  }

  if (!cardFound) {
    throw new Error(`Assistant card for "${name}" not found in library after 5 retries.`);
  }

  await assistantCard.click();
  const textInput = page.locator(`[data-testid="${VNextSelectors.TEXT_INPUT}"], #prompt-textarea`);
  await textInput.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
}

test.describe("VNext Claude Sonnet 4-5 — Browser UI", { tag: ["@vnext", "@vnext-claude", "@ui"] }, () => {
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

  // ──────────────────────────────────────────────────────────────────────────
  // Req 1 — select claude-sonnet-4-5 from dropdown → verify selection persists
  // ──────────────────────────────────────────────────────────────────────────
  test(
    "IXHS-7850: select claude-sonnet-4-5 from model dropdown → selection persists",
    { tag: ["@cnxgpt-release-2.0"] },
    async ({ page, assert }) => {
      const data = await openCreateAssistantWithModels(page);
      const models = data?.vnextRuntime || [];
      // vnextRuntime may contain model objects or string IDs — check both value and id fields
      const hasClaudeSonnet45 = models.some((m) =>
        typeof m === "string"
          ? m === VNextModels.CLAUDE_SONNET_45
          : (m.value || m.id || "") === VNextModels.CLAUDE_SONNET_45
      );
      test.skip(!hasClaudeSonnet45, "claude-sonnet-4-5 not available in vnextRuntime models");

      const dropdown = await openModelDropdown(page);
      await dropdown.click();

      // Select Claude Sonnet 4.5 from the options list using its UI display name
      await page.getByText(VNextModelLabels.CLAUDE_SONNET_45).first().click();

      // Dropdown label should reflect the selected model's display name
      await assert.assertElementContainsText(dropdown, VNextModelLabels.CLAUDE_SONNET_45);
    }
  );

  // ──────────────────────────────────────────────────────────────────────────
  // Req 2 — send message with Claude selected → receive response in UI
  // ──────────────────────────────────────────────────────────────────────────
  test(
    "IXHS-7851: send message with claude-sonnet-4-5 selected → response renders in UI",
    { tag: ["@cnxgpt-release-2.0"] },
    async ({ page, assert }) => {
      test.setTimeout(VNextTimeouts.CHAT_TIMEOUT + VNextTimeouts.PAGE_LOAD_TIMEOUT);

      const data = await openCreateAssistantWithModels(page);
      const models = data?.vnextRuntime || [];
      // vnextRuntime may contain model objects or string IDs — check both value and id fields
      const hasClaudeSonnet45 = models.some((m) =>
        typeof m === "string"
          ? m === VNextModels.CLAUDE_SONNET_45
          : (m.value || m.id || "") === VNextModels.CLAUDE_SONNET_45
      );
      test.skip(!hasClaudeSonnet45, "claude-sonnet-4-5 not available in vnextRuntime models");

      // Fill assistant name
      const nameInput = page.getByTestId(VNextSelectors.ASSISTANT_NAME_INPUT);
      const claudeE2EName = `Claude E2E Test ${Date.now()}`;
      createdAssistantNames.push(claudeE2EName);
      await nameInput.fill(claudeE2EName);

      // Select Claude Sonnet 4.5 from dropdown using its UI display name
      const dropdown = await openModelDropdown(page);
      await dropdown.click();
      await page.getByText(VNextModelLabels.CLAUDE_SONNET_45).first().click();
      await assert.assertElementContainsText(dropdown, VNextModelLabels.CLAUDE_SONNET_45);

      // Save the assistant and navigate to its chat via the library
      await navigateToAssistantChat(page, claudeE2EName);

      // Send message and verify both the HTTP 200 and the rendered response
      const chatPromise = waitForChatApiResponse(page);
      await sendChatMessage(page, 'Say exactly: "Claude UI OK"');
      await chatPromise;

      await waitForAssistantResponse(page, VNextTimeouts.CHAT_TIMEOUT);
      const assistantMsg = page.getByTestId(VNextSelectors.ASSISTANT_MESSAGE).last();
      await assert.assertElementVisible(assistantMsg);
      const text = await assistantMsg.textContent();
      await assert.assertTrue(text?.trim().length > 0, "Expected Claude response text to be non-empty");
    }
  );

  // ──────────────────────────────────────────────────────────────────────────
  // Req 3 — streaming renders progressively with Claude model
  // ──────────────────────────────────────────────────────────────────────────
  test(
    "IXHS-7852: Claude streaming: stop button appears before response completes",
    { tag: ["@cnxgpt-release-2.0"] },
    async ({ page, assert }) => {
      test.setTimeout(VNextTimeouts.CHAT_TIMEOUT + VNextTimeouts.PAGE_LOAD_TIMEOUT);

      const data = await openCreateAssistantWithModels(page);
      const models = data?.vnextRuntime || [];
      // vnextRuntime may contain model objects or string IDs — check both value and id fields
      const hasClaudeSonnet45 = models.some((m) =>
        typeof m === "string"
          ? m === VNextModels.CLAUDE_SONNET_45
          : (m.value || m.id || "") === VNextModels.CLAUDE_SONNET_45
      );
      test.skip(!hasClaudeSonnet45, "claude-sonnet-4-5 not available in vnextRuntime models");

      // Fill assistant name and select Claude model
      const nameInput = page.getByTestId(VNextSelectors.ASSISTANT_NAME_INPUT);
      const claudeStreamName = `Claude Stream Test ${Date.now()}`;
      createdAssistantNames.push(claudeStreamName);
      await nameInput.fill(claudeStreamName);

      const dropdown = await openModelDropdown(page);
      await dropdown.click();
      await page.getByText(VNextModelLabels.CLAUDE_SONNET_45).first().click();

      // Save the assistant and navigate to its chat via the library
      await navigateToAssistantChat(page, claudeStreamName);

      // Send a long-form prompt to ensure streaming takes measurable time
      await sendChatMessage(page, "Write a detailed 10-sentence paragraph about the history of computer science.");

      // Stop button becomes visible = streaming has started (progressive rendering confirmed)
      const stopBtn = page.getByTestId(VNextSelectors.STOP_BUTTON);
      await stopBtn.waitFor({ state: "visible", timeout: 15_000 });

      // Wait for streaming to complete (stop button disappears)
      await stopBtn.waitFor({ state: "detached", timeout: VNextTimeouts.CHAT_TIMEOUT });

      // Final response must be present and non-empty
      const assistantMsg = page.getByTestId(VNextSelectors.ASSISTANT_MESSAGE).last();
      await assert.assertElementVisible(assistantMsg);
      const text = await assistantMsg.textContent();
      await assert.assertTrue(text?.trim().length > 0, "Expected Claude streaming response text to be non-empty");
    }
  );
});
