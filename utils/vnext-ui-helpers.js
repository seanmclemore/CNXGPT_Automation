/**
 * Browser UI helper utilities for VNext E2E tests.
 * Provides common page interactions for chat, model selection, and response collection.
 */
import { VNextSelectors, VNextTimeouts } from "./vnext-constants.js";

/**
 * Wait for an assistant response to appear and streaming to complete.
 * @param {import('@playwright/test').Page} page
 * @param {number} [timeoutMs] - Maximum wait time
 * @returns {Promise<string>} The assistant's response text
 */
export async function waitForAssistantResponse(page, timeoutMs = VNextTimeouts.RESPONSE_WAIT_TIMEOUT) {
  const locator = page.locator(`[data-testid="${VNextSelectors.ASSISTANT_MESSAGE}"]`).last();
  await locator.waitFor({ state: "visible", timeout: timeoutMs });

  // Wait for stop button to disappear (streaming finished).
  // The stop button has aria-label="Stop generating" and no data-testid.
  await page
    .locator('[aria-label="Stop generating"]')
    .waitFor({ state: "detached", timeout: timeoutMs })
    .catch(() => {});

  // Poll until the text content stabilises (avoids a fixed-delay waitForTimeout)
  let lastText = "";
  for (let i = 0; i < 10; i++) {
    const current = (await locator.textContent()) || "";
    if (current.length > 0 && current === lastText) {
      break;
    }
    lastText = current;
    await page.waitForTimeout(100);
  }
  return lastText;
}

/**
 * Send a chat message via the UI text input.
 * @param {import('@playwright/test').Page} page
 * @param {string} text - Message to send
 */
export async function sendChatMessage(page, text) {
  const input = page.locator(`[data-testid="${VNextSelectors.TEXT_INPUT}"]`);
  await input.click();
  // Use pressSequentially to fire keyboard events so React Hook Form state updates,
  // enabling the send button before pressing Enter.
  await input.pressSequentially(text, { delay: 20 });
  await input.press("Enter");
}

/**
 * Wait for the chat API response to complete.
 * @param {import('@playwright/test').Page} page
 * @param {number} [timeoutMs]
 * @returns {Promise<import('@playwright/test').Response>}
 */
export async function waitForChatApiResponse(page, timeoutMs = VNextTimeouts.CHAT_TIMEOUT) {
  return page.waitForResponse((res) => res.url().includes("/chat") && res.status() === 200, { timeout: timeoutMs });
}

/**
 * Resolves the /api/models response body regardless of whether the request
 * already completed before this function was called.
 *
 * page.waitForResponse only catches FUTURE responses. When beforeEach navigates
 * to the library page, the app fires /api/models immediately — that response is
 * gone by the time any test body runs. This function handles both cases:
 *
 *   1. Already completed: detected via performance.getEntriesByType('resource')
 *      inside the page; the URL is re-fetched from inside the browser to obtain
 *      the body (session cookies preserved, so auth works).
 *
 *   2. Not yet fired: page.waitForResponse catches it normally.
 *
 * Resolves with null on timeout so callers can test.skip() instead of crashing.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number} [timeoutMs]
 * @returns {Promise<any>} Parsed models JSON, or null if unavailable
 */
export async function waitForModelsLoad(page, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;

  // Path 1: poll resource timing for an already-completed /api/models call
  const alreadyCompletedCheck = (async () => {
    while (Date.now() < deadline) {
      try {
        const result = await page.evaluate(async () => {
          const entry = performance
            .getEntriesByType("resource")
            .find((e) => e.name.includes("/api/models") && e.responseEnd > 0);
          if (!entry) {
            return null;
          }
          try {
            const res = await fetch(entry.name, { credentials: "include" });
            if (res.ok) {
              return await res.json();
            }
          } catch {
            // fetch failed inside browser — fall through
          }
          return null;
        });
        if (result !== null) {
          return result;
        }
      } catch {
        // page may be mid-navigation; keep retrying
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    return null;
  })();

  // Path 2: listen for a future /api/models response
  const futureResponseCheck = page
    .waitForResponse((res) => res.url().includes("/api/models") && res.status() === 200, {
      timeout: Math.max(deadline - Date.now(), 1),
    })
    .then((res) => res.json())
    .catch(() => null);

  return new Promise((resolve) => {
    let settled = false;
    // Only settle on a non-null value — prevents Path 1 null from cutting off Path 2
    const settle = (value) => {
      if (!settled && value !== null) {
        settled = true;
        resolve(value);
      }
    };
    alreadyCompletedCheck.then(settle);
    futureResponseCheck.then(settle);
    // Hard deadline: resolve null only if nothing else settled
    setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, timeoutMs);
  });
}
