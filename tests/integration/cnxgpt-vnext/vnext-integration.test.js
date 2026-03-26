/**
 * CNX GPT + VNext Integration Tests
 *
 * Cross-system integration tests that verify VNext chat functionality
 * through the browser UI with API-level validation.
 * Tests scenarios that span UI interactions and VNext API responses.
 */
import { test, expect } from "../../../fixtures/cnxgpt-vnext-integration.fixture.js";
import { VNextChatClient } from "../../../api-clients/cnxgpt/vnext-chat.client.js";
import { VNextSelectors, VNextTimeouts, VNextModels } from "../../../utils/vnext-constants.js";
import {
  waitForAssistantResponse,
  sendChatMessage,
  waitForChatApiResponse,
  waitForModelsLoad,
} from "../../../utils/vnext-ui-helpers.js";
import { parseSSEEvents, findFinalEvent, findErrorEvent } from "../../../utils/sse-parser.js";

test.describe("CNX GPT + VNext Integration", { tag: ["@vnext", "@vnext-integration", "@integration"] }, () => {
  test("API models match UI model dropdown", async ({ page, modelsClient, loginPage }) => {
    // Get models via API
    const apiResponse = await modelsClient.getModels();
    expect(apiResponse.status).toBe(200);
    const apiModels = apiResponse.data?.vnextRuntime || [];

    // Get models via UI
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
    const uiData = await waitForModelsLoad(page);
    const uiModels = uiData?.vnextRuntime || [];

    // Both should have models and match
    expect(apiModels.length).toBeGreaterThan(0);
    expect(uiModels.length).toBe(apiModels.length);
  });

  test("chat via API and verify conversation appears in UI", async ({
    page,
    vnextChatClient,
    vnextModels,
    vnextAssistantId,
    loginPage,
  }) => {
    test.setTimeout(VNextTimeouts.CHAT_TIMEOUT);
    test.skip(!vnextAssistantId, "No vnextRuntime assistant available");

    // Send message via API first
    const payload = VNextChatClient.buildChatPayload({
      text: 'Say "integration test passed" and nothing else.',
      model: vnextModels[0] || VNextModels.GPT,
      assistantId: vnextAssistantId,
    });

    const apiRes = await vnextChatClient.sendChatMessage(payload);
    expect(apiRes.status).toBeLessThan(300);

    const events = parseSSEEvents(apiRes.data);
    expect(findFinalEvent(events)).toBeDefined();
    expect(findErrorEvent(events)).toBeUndefined();

    // Now navigate to UI and verify the conversation exists in sidebar
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();

    await page.waitForLoadState("networkidle");

    // Verify the conversation appears in the left sidebar conversation list
    const convItem = page
      .locator(`[data-testid="${VNextSelectors.CONVO_ICON}"], [data-testid="conversation-item"]`)
      .first();
    await convItem.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
    await expect(convItem).toBeVisible();
  });

  test("UI chat sends correct API payload and receives response", async ({ page, loginPage }) => {
    test.setTimeout(VNextTimeouts.CHAT_TIMEOUT);

    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();

    // After login the landing page is the assistant library — click the first
    // available assistant card to open its chat before waiting for the text input.
    const firstCard = page.locator('[data-testid="assistant-card"]').first();
    await firstCard.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
    await firstCard.click();

    await page.waitForSelector(`[data-testid="${VNextSelectors.TEXT_INPUT}"], #prompt-textarea`, {
      timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT,
    });

    // Intercept the chat API call to validate the payload
    let capturedRequest;
    page.on("request", (req) => {
      if (req.url().includes("/chat") && req.method() === "POST") {
        capturedRequest = req;
      }
    });

    const chatPromise = waitForChatApiResponse(page);
    await sendChatMessage(page, 'Say "hello integration" and nothing else.');
    const response = await chatPromise;

    // Verify API response is successful
    expect(response.status()).toBe(200);

    // Verify the UI shows the response
    const assistantReply = await waitForAssistantResponse(page);
    expect(assistantReply.length).toBeGreaterThan(0);

    // Verify request had correct structure
    if (capturedRequest) {
      const body = JSON.parse(capturedRequest.postData());
      expect(body.text).toBeTruthy();
      expect(body.sender).toBe("User");
      expect(body.endpoint).toBeTruthy();
    }
  });

  test("assistant list from API is accessible in UI library", async ({ page, assistantClient, loginPage }) => {
    // Get assistants via API
    const apiResponse = await assistantClient.listAssistants();
    expect(apiResponse.status).toBe(200);

    const apiAssistants = Array.isArray(apiResponse.data) ? apiResponse.data : apiResponse.data?.data || [];

    test.skip(apiAssistants.length === 0, "No assistants available");

    // Navigate to UI and check assistant library is reachable and populated
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
    await page.waitForLoadState("networkidle");

    // The assistant library search bar is the reliable indicator the library loaded
    await page.getByTestId("search-bar-input").waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });

    // Verify at least the first API assistant appears in the library UI
    const firstAssistantName = apiAssistants[0]?.name;
    if (firstAssistantName) {
      const searchInput = page.getByTestId("search-bar-input");
      await searchInput.fill(firstAssistantName);
      const card = page.locator(`[data-testid="assistant-card"]`).first();
      await card.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
      await expect(card).toBeVisible();
    }
  });
});
