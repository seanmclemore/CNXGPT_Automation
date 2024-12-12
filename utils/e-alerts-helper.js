/**
 * Validates the visibility of an alert message on the cnxchat page.
 *
 * This method waits for an alert message to appear on the page that matches the expected message.
 * It checks if the alert message becomes visible and then waits for it to disappear. If the
 * alert message is not visible within the expected time frame, an error is logged.
 *
 * @param {page} page The Playwright page object representing the web page being tested.
 * @param {string} expectedMessage The expected text of the alert message.
 * @returns {Promise<boolean>} A promise that resolves to {@code true} if the alert message was displayed and then hidden successfully,
 *                              or {@code false} if the message was not displayed.
 * @throws {Error} If there is an issue with locating the alert message or performing the wait operations.
 * @author Sean McLemore
 */
export async function validateAlertMessage(page, expectedMessage) {
  const alertMessage = page.locator("role=alert", { hasText: expectedMessage });
  await alertMessage.waitFor({ state: "visible" });

  const isDisplayed = await alertMessage.isVisible();
  if (!isDisplayed) {
    console.error(`Confirmation message '${expectedMessage}' was not displayed.`);
    return false;
  } else {
    await alertMessage.waitFor({ state: "hidden" });
    return true;
  }
}

/**
 * Validates the visibility of a toast alert message on the admin center page.
 *
 * This method waits for a toast alert message to appear on the page that matches the expected message.
 * It checks if the toast message becomes visible and then waits for it to disappear. If the
 * toast message is not visible within the expected time frame, an error is logged.
 *
 * @param {page} page The Playwright page object representing the web page being tested.
 * @param {string} expectedMessage The expected text of the toast alert message.
 * @returns {Promise<boolean>} A promise that resolves to {@code true} if the toast message was displayed and then hidden successfully,
 *                              or {@code false} if the message was not displayed.
 * @throws {Error} If there is an issue with locating the toast message or performing the wait operations.
 * @author Sean McLemore
 */
export async function validateToastAlertMessage(page, expectedMessage) {
  const toastMessage = page.locator(".toast-body", { hasText: expectedMessage });
  await toastMessage.waitFor({ state: "visible" });

  const isDisplayed = await toastMessage.isVisible();
  if (!isDisplayed) {
    console.error(`Confirmation message '${expectedMessage}' was not displayed.`);
    return false;
  } else {
    await toastMessage.waitFor({ state: "hidden" });
    return true;
  }
}

/**
 * Handles dialog events on the page.
 * Logs the dialog message and accepts it.
 *
 * @param {Page} page - The Playwright page instance.
 * @author Sean McLemore
 */
export async function handleDialog(page) {
  page.on("dialog", async (dialog) => {
    console.log(`Dialog message: ${dialog.message()}`);
    await dialog.accept();
  });
}
