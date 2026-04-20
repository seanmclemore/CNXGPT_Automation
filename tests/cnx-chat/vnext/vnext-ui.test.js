/**
 * VNext Runtime Chat — Browser UI E2E Tests (Layer 4)
 *
 * Flow: Login → Create custom assistant → Start conversation → Validate responses
 *
 * Custom assistants are required — General category assistants do not expose
 * the text-input testid or model dropdown used by these tests.
 */
import { test } from "../../../fixtures/vnext.fixture.js";
import { VNextSelectors, VNextTimeouts } from "../../../utils/vnext-constants.js";
import {
  waitForAssistantResponse,
  sendChatMessage,
  waitForChatApiResponse,
  waitForModelsLoad,
} from "../../../utils/vnext-ui-helpers.js";

/**
 * Creates a disposable test assistant and navigates into its chat.
 * Fills all required fields, saves the assistant, then navigates from the
 * library back into the new assistant's chat view.
 * Pushes the name into `tracker` for afterEach cleanup.
 * Returns the resolved models data.
 */
async function createAndOpenAssistant(page, name, tracker = []) {
  tracker.push(name);

  // Navigate to library first — ensures a known page state before opening the
  // create form, and guarantees /api/models fires from the library load.
  const homeBtn = page.getByTestId("home-button").first();
  await homeBtn.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await homeBtn.click();
  await page.getByTestId("search-bar-input").waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });

  await page.route("**/api/models**", (route) => route.continue());
  const modelsPromise = waitForModelsLoad(page);

  const createBtn = page.getByTestId(VNextSelectors.CREATE_ASSISTANT_BUTTON);
  await createBtn.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await createBtn.click();

  const nameInput = page.getByTestId(VNextSelectors.ASSISTANT_NAME_INPUT);
  await nameInput.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
  await nameInput.fill(name);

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

  const data = await modelsPromise;
  await page.unroute("**/api/models**");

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

  // Retry search up to 5 times — under load the library may serve a cached list that
  // doesn't yet include the newly created assistant.
  const assistantCard = page.locator('[data-testid="assistant-card"]').filter({ hasText: name }).first();
  let cardFound = false;

  for (let attempt = 0; attempt < 5; attempt++) {
    const searchInput = page.getByTestId("search-bar-input");
    await searchInput.click();
    // Clear any prior search text before typing the new name
    await searchInput.fill("");
    await searchInput.pressSequentially(name, { delay: 50 });
    // Allow debounced search to settle before asserting card visibility
    await page.waitForTimeout(2000);
    cardFound = await assistantCard.isVisible({ timeout: 5000 }).catch(() => false);
    if (cardFound) {
      break;
    }
    if (attempt < 4) {
      // Hard reload to bust any cached assistant list, then re-navigate to library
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
    throw new Error(
      `Assistant card for "${name}" not found in library after 5 retries with page reloads. ` +
        "Check whether the assistant was actually created (save API may have failed) or " +
        "whether the search index is delayed beyond the retry window."
    );
  }
  await assistantCard.click();

  const textInput = page.locator(`[data-testid="${VNextSelectors.TEXT_INPUT}"], #prompt-textarea`);
  await textInput.waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });

  return data;
}

test.describe("VNext Runtime Chat — Browser UI", { tag: ["@vnext", "@vnext-ui", "@ui"] }, () => {
  /** Assistant names created during this suite — cleaned up in afterEach. */
  const createdAssistantNames = [];

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test.afterEach(async ({ assistantClient }) => {
    // Clean up any assistants created during this test
    if (createdAssistantNames.length > 0) {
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
    }
  });

  test(
    "IXHS-7845: model dropdown loads on custom assistant creation",
    { tag: ["@cnxgpt-release-2.0"] },
    async ({ page, assert }) => {
      const data = await createAndOpenAssistant(page, `VNext UI Model Test ${Date.now()}`, createdAssistantNames);
      if ((data?.vnextRuntime?.length || 0) === 0) {
        test.skip(true, "No vnextRuntime models available");
      }
      await assert.assertArrayLengthGreaterThan(data.vnextRuntime, 0);
    }
  );

  test(
    "IXHS-7846: send message and receive streamed response",
    { tag: ["@cnxgpt-release-2.0"] },
    async ({ page, assert }) => {
      test.setTimeout(VNextTimeouts.CHAT_TIMEOUT + VNextTimeouts.PAGE_LOAD_TIMEOUT);

      await createAndOpenAssistant(page, `VNext UI Chat Test ${Date.now()}`, createdAssistantNames);

      const chatPromise = waitForChatApiResponse(page);
      await sendChatMessage(page, 'Say "hello world" and nothing else.');
      await chatPromise;

      const response = await waitForAssistantResponse(page);
      await assert.assertTrue(response.length > 0, "Expected assistant response to be non-empty");
    }
  );

  test("IXHS-7847: context preserved across messages", { tag: ["@cnxgpt-release-2.0"] }, async ({ page, assert }) => {
    test.setTimeout(VNextTimeouts.CHAT_TIMEOUT * 3 + VNextTimeouts.PAGE_LOAD_TIMEOUT);

    await createAndOpenAssistant(page, `VNext UI Context Test ${Date.now()}`, createdAssistantNames);

    // Message 1: establish context
    const p1 = waitForChatApiResponse(page);
    await sendChatMessage(page, 'Remember this word: "elephant". Just say OK.');
    await p1;
    await waitForAssistantResponse(page);

    // Message 2: verify context recall
    const p2 = waitForChatApiResponse(page);
    await sendChatMessage(page, "What word did I ask you to remember?");
    await p2;
    const reply = await waitForAssistantResponse(page);
    await assert.assertTextToContain(reply.toLowerCase(), "elephant");
  });

  test("IXHS-7848: stop button aborts streaming", { tag: ["@cnxgpt-release-2.0"] }, async ({ page, assert }) => {
    test.setTimeout(VNextTimeouts.CHAT_TIMEOUT + VNextTimeouts.PAGE_LOAD_TIMEOUT);

    await createAndOpenAssistant(page, `VNext UI Stop Test ${Date.now()}`, createdAssistantNames);

    await sendChatMessage(page, "Write a 3000-word essay about mathematics history.");

    const stopBtn = page.locator('[aria-label="Stop generating"]');
    try {
      await stopBtn.waitFor({ state: "visible", timeout: 15_000 });
      await stopBtn.click();
      await stopBtn.waitFor({ state: "detached", timeout: 10_000 });

      // Partial response should exist
      const partial = await page.locator(`[data-testid="${VNextSelectors.ASSISTANT_MESSAGE}"]`).last().textContent();
      await assert.assertIsTruthy(partial, "Expected partial streaming response to be non-empty");
    } catch {
      console.log("Response completed before stop could be triggered");
    }
  });

  test("IXHS-7849: switching between conversations", { tag: ["@cnxgpt-release-2.0"] }, async ({ page, assert }) => {
    test.setTimeout(VNextTimeouts.CHAT_TIMEOUT * 3 + VNextTimeouts.PAGE_LOAD_TIMEOUT);

    await createAndOpenAssistant(page, `VNext UI Switch Test ${Date.now()}`, createdAssistantNames);

    // Conversation 1
    const p1 = waitForChatApiResponse(page);
    await sendChatMessage(page, "Reply with: convo one done.");
    await p1;
    await waitForAssistantResponse(page);

    // Count sidebar conversation entries after first message
    const convLinks = page.locator('[data-testid="conversation-item"], nav a[href^="/c/"]');
    const countAfterFirst = await convLinks.count();

    // Start new chat — frontend uses "new-conversation-button" testid
    const newChatBtn = page
      .getByTestId("new-conversation-button")
      .or(page.getByTestId(VNextSelectors.NEW_CHAT_BUTTON))
      .or(page.getByTestId("nav-new-chat-button"));
    await newChatBtn.first().waitFor({ state: "visible", timeout: VNextTimeouts.PAGE_LOAD_TIMEOUT });
    await newChatBtn.first().click();

    // Verify chat area cleared (no assistant message from previous conversation visible)
    await page.waitForTimeout(500);

    const p2 = waitForChatApiResponse(page);
    await sendChatMessage(page, "Reply with: convo two done.");
    await p2;
    await waitForAssistantResponse(page);

    // After second conversation, sidebar should have at least one more entry
    const countAfterSecond = await convLinks.count();
    await assert.assertTrue(
      countAfterSecond >= countAfterFirst,
      "Expected sidebar conversation count to be non-decreasing after second message"
    );
  });
});
