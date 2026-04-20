/**
 * Logs in a user without requiring 2FA.
 *
 * @author Sean McLemore
 * @param {import('@playwright/test').Page} page - The Playwright page instance.
 * @param {string} email - The user's email address.
 * @param {string} password - The user's password.
 * @param orgName - The organization name to select after login (default: "Concentrix").
 * @returns {Promise<void>} - A promise that resolves once the login process is complete.
 */
export async function loginWithout2fa(page, email, password, orgName = "Concentrix") {
  console.log("Validate credentials before proceeding");
  if (!email || !password) {
    throw new Error("Email or password is not defined in the environment variables.");
  }
  try {
    console.log("Performing login without 2fa...");
    await page.locator("#signInName").fill(email);
    await page.locator("#continue").click();

    // Wait for whichever password field appears first — B2C or Microsoft federated
    const microsoftField = page.locator("#i0118");
    const b2cField = page.locator("#password");
    const which = await Promise.race([
      microsoftField.waitFor({ state: "visible", timeout: 20000 }).then(() => "microsoft"),
      b2cField.waitFor({ state: "visible", timeout: 20000 }).then(() => "b2c"),
    ]);

    if (which === "microsoft") {
      // Federated corporate account: B2C redirected to Microsoft for password
      console.log("Federated redirect to Microsoft detected, entering password...");
      await microsoftField.fill(password);
      await page.locator("#idSIButton9").click();
      // Handle "Stay signed in?" prompt if it appears
      try {
        await page.locator("#idBtn_Back").waitFor({ state: "visible", timeout: 5000 });
        await page.locator("#idBtn_Back").click();
      } catch {
        console.log("No 'Stay signed in' prompt detected, continuing.");
      }
    } else {
      // Standard B2C password page
      await b2cField.fill(password);
      await page.locator("#next").click();
    }

    // Select organization — wait for the org option to appear after B2C redirect
    const orgOption = page.getByRole("option", { name: orgName, exact: true });
    try {
      await orgOption.waitFor({ state: "visible", timeout: 30000 });
      console.log(`Organization selection page detected, selecting ${orgName}...`);
      await orgOption.click();
      await page.getByRole("button", { name: "Next" }).click();
      console.log("Organization selected and confirmed.");
    } catch {
      console.log("No organization selection page detected, skipping.");
    }
    console.log("completed process without 2fa...");
  } catch (error) {
    console.error("Error during login without 2fa:", error);
    throw error;
  }
  console.log("Completed b2c login steps ");
}
