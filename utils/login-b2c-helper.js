/**
 * Logs in a user without requiring 2FA.
 *
 * @author Sean McLemore
 * @param {import('@playwright/test').Page} page - The Playwright page instance.
 * @param {string} email - The user's email address.
 * @param {string} password - The user's password.
 * @returns {Promise<void>} - A promise that resolves once the login process is complete.
 */
export async function loginWithout2fa(page, email, password) {
  console.log("Validate credentials before proceeding");
  if (!email || !password) {
    throw new Error("Email or password is not defined in the environment variables.");
  }
  try {
    const currentUrl = page.url();
    if (!currentUrl.includes("homunculicious")) {
      console.log("Current URL does not indicate a homunculicious environment. Skipping loginWithout2fa.");
      return;
    }
    console.log("Performing login without 2fa...");
    await page.locator("#signInName").fill(email);
    await page.locator("#continue").click();
    await page.locator("#password").fill(password);
    await page.locator("#next").click();
    console.log("completed process without 2fa...");
  } catch (error) {
    console.error("Error during login without 2fa:", error);
  }
  console.log("Completed b2c login steps ");
}
