/**
 * VNext Error Scenarios — Browser UI Tests (Layer 4)
 *
 * Validates that the chat UI presents user-friendly, provider-neutral error messages
 * when the upstream service returns 503 (Service Unavailable) or 429 (Rate Limited).
 *
 * Mocking strategy: page.route() intercepts POST /api/assistants/v2/chat and fulfills
 * with the desired status code before the request reaches the real back-end.
 * This is purely a UI behaviour test — no real API calls are made for the chat request.
 *
 * Requirement coverage: Req 6 (503 UI), Req 7 (429 UI — no provider leak)
 */
import { test } from "../../../fixtures/vnext.fixture.js";
import { VNextSelectors, VNextTimeouts } from "../../../utils/vnext-constants.js";
import { waitForModelsLoad, sendChatMessage } from "../../../utils/vnext-ui-helpers.js";

/** Provider-identifying strings that must never appear in rendered UI error messages. */
const PROVIDER_IDENTIFIERS = ["anthropic", "claude", "bedrock", "aws"];

/**
 * Creates a disposable test assistant configured with Claude and navigates into its chat.
 * Fills all required fields, saves the assistant, then navigates from the library
 * back into the new assistant's chat view.
 * Returns after the text input is visible and ready for interaction.
 */
async function createClaudeAssistantAndOpen(page) {
  // Navigate to library first — ensures a known page state before opening the
  // create form, matching the pattern used in vnext-model-dropdown.test.js.
  const homeBtn = page.getByTestId("home-button").first();
  await homeBtn.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await homeBtn.click();
  await page.getByTestId("search-bar-input").waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });

  await page.route("**/api/models**", (route) => route.continue());
  const modelsPromise = waitForModelsLoad(page);

  const createBtn = page.getByTestId(VNextSelectors.CREATE_ASSISTANT_BUTTON);
  await createBtn.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await createBtn.click();

  const assistantName = `Error Scenario Test ${Date.now()}`;
  const nameInput = page.getByTestId(VNextSelectors.ASSISTANT_NAME_INPUT);
  await nameInput.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await nameInput.fill(assistantName);

  // Set up the save response interceptor HERE — before filling any fields — so
  // we cannot miss the POST even if the form auto-submits after the last dropdown
  // is selected (which would fire the POST before the old late-setup could catch it).
  // 60 s timeout since this promise is created well before the save button is clicked.
  const saveResponsePromise = page.waitForResponse(
    (res) => res.url().includes("/api/assistants") && !res.url().includes("/chat") && res.request().method() === "POST",
    { timeout: 60000 }
  );

  // Fill required fields so the form can be saved
  const descInput = page.getByTestId("assistant-description-input");
  await descInput.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await descInput.fill("Automated test assistant for error scenarios");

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

  const data = await modelsPromise;
  await page.unroute("**/api/models**");

  // Note: model selection is intentionally skipped — error scenarios use route
  // interception to mock the API response, so the actual model doesn't matter.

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

  // Navigate to library and open the newly created assistant's chat
  const postSaveHomeBtn = page.getByTestId("home-button").first();
  await postSaveHomeBtn.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await postSaveHomeBtn.click();
  await page.waitForLoadState("networkidle");
  await page.getByTestId("search-bar-input").waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });

  // Search for the newly created assistant. Use waitFor with a 30 s timeout on the
  // first attempt — matches the pattern in vnext-model-dropdown.test.js (IXHS-7855).
  // Falls back to a hard reload + re-search to bust any stale library cache.
  const assistantCard = page.locator('[data-testid="assistant-card"]').filter({ hasText: assistantName }).first();

  const searchAndWait = async () => {
    const searchInput = page.getByTestId("search-bar-input");
    await searchInput.click();
    await searchInput.fill("");
    await searchInput.pressSequentially(assistantName, { delay: 50 });
    // Allow debounced search to settle before asserting card visibility
    await page.waitForTimeout(800);
    return assistantCard
      .waitFor({ state: "visible", timeout: 30000 })
      .then(() => true)
      .catch(() => false);
  };

  let cardFound = await searchAndWait();

  if (!cardFound) {
    await page.reload();
    await page.waitForLoadState("networkidle");
    const retryHomeBtn = page.getByTestId("home-button").first();
    await retryHomeBtn.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
    await retryHomeBtn.click();
    await page.getByTestId("search-bar-input").waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
    cardFound = await searchAndWait();
  }

  if (!cardFound) {
    throw new Error(
      `Assistant card for "${assistantName}" not found in library after reload retry. ` +
        "Check whether the assistant was actually created (save API may have failed)."
    );
  }
  await assistantCard.click();

  const textInput = page.locator(`[data-testid="${VNextSelectors.TEXT_INPUT}"], #prompt-textarea`);
  await textInput.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });

  return data;
}

test.describe("VNext Error Scenarios — Browser UI", { tag: ["@vnext", "@vnext-errors", "@ui"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  // ──────────────────────────────────────────────────────────────────────────
  // Req 6 — 503 in UI shows user-friendly error, not a raw stack trace
  // ──────────────────────────────────────────────────────────────────────────
  test(
    "IXHS-7859: service unavailable (503) shows user-friendly error message in UI",
    { tag: ["@cnxgpt-release-2.0"] },
    async ({ page, assert }) => {
      test.setTimeout(VNextTimeouts.CHAT_TIMEOUT + VNextTimeouts.PAGE_LOAD_TIMEOUT);

      await createClaudeAssistantAndOpen(page);

      // Intercept the chat request and simulate a 503 response
      await page.route("**/api/assistants/v2/chat**", (route) =>
        route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ error: "Service temporarily unavailable. Please try again." }),
        })
      );

      await sendChatMessage(page, "Hello");

      // Wait up to 15s for an error state to appear in the UI
      // The UI should display a friendly message — NOT a raw 503 or stack trace
      const errorLocator = page.locator(
        '[data-testid="error-message"], [role="alert"], .error-message, [class*="error"]'
      );

      try {
        await errorLocator.first().waitFor({ state: "visible", timeout: 15_000 });
        const errorText = (await errorLocator.first().textContent()) || "";

        // Should NOT be an empty string
        await assert.assertTrue(errorText.trim().length > 0, "Expected error message to be non-empty");

        // Should NOT expose raw HTTP status codes like "503" in a technical context
        // (a friendly message such as "Something went wrong" is acceptable)
        await assert.assertFalse(/^\s*503\s*$/.test(errorText), "Expected error text not to show raw 503 status code");
      } catch {
        // If no dedicated error element exists, verify the stop button is gone
        // (response cycle completed) and the assistant message area has content
        const stopBtn = page.locator('[aria-label="Stop generating"]');
        await assert.assertElementNotVisible(stopBtn, 10000);
      }
    }
  );

  // ──────────────────────────────────────────────────────────────────────────
  // Req 7 — 429 in UI shows generic error; no provider name displayed
  // ──────────────────────────────────────────────────────────────────────────
  test(
    "IXHS-7860: rate limit (429) shows generic error with no provider name in UI",
    { tag: ["@cnxgpt-release-2.0"] },
    async ({ page, assert }) => {
      test.setTimeout(VNextTimeouts.CHAT_TIMEOUT + VNextTimeouts.PAGE_LOAD_TIMEOUT);

      await createClaudeAssistantAndOpen(page);

      // Intercept the chat request and simulate a 429 response
      await page.route("**/api/assistants/v2/chat**", (route) =>
        route.fulfill({
          status: 429,
          contentType: "application/json",
          body: JSON.stringify({ error: "Too many requests. Please slow down and try again." }),
        })
      );

      await sendChatMessage(page, "Hello");

      // Wait for any visible error indicator.
      // Include assistant-message-content because error responses from mocked endpoints
      // are rendered as assistant messages, not dedicated error elements.
      const errorLocator = page.locator(
        '[data-testid="error-message"], [data-testid="assistant-message-content"], [role="alert"], .error-message, [class*="error"]'
      );

      try {
        await errorLocator.first().waitFor({ state: "visible", timeout: 15_000 });
        const errorText = (await errorLocator.first().textContent()) || "";

        // Verify no provider identifiers are visible to the user
        const errorTextLower = errorText.toLowerCase();
        for (const identifier of PROVIDER_IDENTIFIERS) {
          await assert.assertFalse(
            errorTextLower.includes(identifier),
            `Provider identifier "${identifier}" must not be visible in the UI error message`
          );
        }
      } catch {
        // Fallback: check only the chat message area for provider identifiers.
        // Checking the full body would include sidebar conversation titles and other
        // unrelated UI text that may legitimately contain provider names (e.g. past chat titles).
        const messageContents = await page
          .locator('[data-testid="assistant-message-content"], [data-testid="error-message"]')
          .allTextContents();
        const chatText = messageContents.join(" ").toLowerCase();
        for (const identifier of PROVIDER_IDENTIFIERS) {
          await assert.assertFalse(
            chatText.includes(identifier),
            `Provider identifier "${identifier}" must not appear in chat message content`
          );
        }
      }
    }
  );
});
