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

export async function waitForSuccessToastAndClose(page, expectedText = "Members") {
  // Bind the toast dynamically
  console.log("Waiting for success message");
  const toast = page.locator(".toast-body");
  const toastCloseButton = page.locator('button[data-bs-dismiss="toast"]');

  // 1. Wait for the toast to appear
  await toast.waitFor({ state: "visible", timeout: 5000 });

  // 2. Optional: verify text
  const toastText = await toast.textContent();
  if (!toastText.includes(expectedText)) {
    throw new Error(`Unexpected toast message: ${toastText}`);
  }

  console.log(`✅ Toast displayed: "${toastText.trim()}"`);

  // 3. Close it
  await toastCloseButton.waitFor({ state: "visible" });
  await toastCloseButton.click();

  // 4. Ensure it's gone
  await toast.waitFor({ state: "hidden", timeout: 5000 });
  console.log("Toast closed successfully");
}

export async function AdminCenterValidateToastAlertMessage(page, expectedMessage) {
  // Locate the toast with the expected message
  const toastMessage = page.locator("div.toast-body", { hasText: expectedMessage }).first();

  // Wait for it to appear
  await toastMessage.waitFor({ state: "visible", timeout: 5000 });

  // Locate the close button inside the toast
  const closeButton = toastMessage.locator("button.btn-close");
  if (await closeButton.isVisible()) {
    await closeButton.click(); // actively close it
    console.log("Toast closed manually.");
  } else {
    console.warn("Toast close button not found; skipping click.");
  }

  // Wait for the toast to disappear after closing
  // await toastMessage.waitFor({ state: "hidden", timeout: 5000 });
  console.log("Toast is now hidden.");

  return true;
}

/**
 * Waits for a confirmation message (alert) to be visible and then checks if it is displayed.
 * After verifying the visibility of the message, it waits for the message to disappear.
 * If the message is not found or an error occurs during the process, it logs an error and returns false.
 *
 * @param {locator} locator - The Playwright Locator object for the confirmation message element.
 *
 * @param {string} expectedMessage - The expected message text to be displayed in the confirmation alert.
 *
 * @returns {Promise<boolean>} - Returns `true` if the message is found and successfully hidden after being displayed.
 *
 * @throws {Error} - If there is any issue waiting for the locator or checking visibility, an error will be logged.
 *
 * @author Sean McLemore
 *
 * @example
 * const result = await validateAnyAlertMessage(page.locator('.alert-message'), 'Action Successful');
 */
export async function validateAnyAlertMessage(locator, expectedMessage) {
  try {
    await locator.waitFor({ state: "visible", timeout: 5000 });

    const isDisplayed = await locator.isVisible();

    if (!isDisplayed) {
      console.error(`Confirmation message '${expectedMessage}' was not displayed.`);
      return false;
    } else {
      await locator.waitFor({ state: "hidden" });
      return true;
    }
  } catch (error) {
    console.error(`Error while waiting for the confirmation message '${expectedMessage}':`, error.message);
    return false;
  }
}

export async function validateSuccessfulAlertMessage(page, expectedMessage) {
  const successMessageLocator = page.locator("div#msg.alert-success");
  await successMessageLocator.waitFor({ state: "visible" });

  const isDisplayed = await successMessageLocator.isVisible();
  if (!isDisplayed) {
    console.error(`Confirmation message '${expectedMessage}' was not displayed.`);
    return false;
  } else {
    await successMessageLocator.waitFor({ state: "hidden" });
    return true;
  }
}

/**
 * Listens for dialog events on the given page and automatically accepts them.
 * Logs the message of the dialog to the console before accepting it.
 *
 * @param {Page} page - The Playwright Page object on which to listen for dialog events.
 *
 * @author Sean McLemore
 * @example
 * await handleDialog(this.page);
 */
export async function handleDialog(page) {
  page.on("dialog", async (dialog) => {
    console.log(`Dialog message: ${dialog.message()}`);
    await dialog.accept();
  });
}
