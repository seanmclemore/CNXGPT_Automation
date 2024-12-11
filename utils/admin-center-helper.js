/*
 * This method is to click admin center from profile menu
 * @param {page} page The Playwright page object representing the web page being tested.
 * @returns adminCenterTab - Returns the new tab page of admin center
 * @author Ricci
 */
export async function clickAdminCenterFromProfile(page) {
  try {
    await page.getByTestId("nav-user").click();
    await page.locator('div[role="menuitem"]:has(a:text("Admin Center"))').click();
    const adminCenterTab = await page.context().waitForEvent("page");
    await adminCenterTab.waitForLoadState();
    console.log("Admin Center tab URL:", await adminCenterTab.url());
    return adminCenterTab;
  } catch (error) {
    console.error("Error clicking on Admin Center from profile menu:", error);
  }
}

/**
 * Waits for a loader to appear and then disappear.
 * @param {Object} page - The page object from the testing framework.
 * @param {number} timeout - The maximum time to wait for the loader (in milliseconds).
 * @author Ricci
 */
export async function waitForLoader(page, timeout = 3000) {
  try {
    console.log("Wait for loader...");
    const loader = page.locator(".loader-container");
    await loader.waitFor({ timeout });
    await loader.waitFor({ state: "hidden" });
  } catch {
    console.log("Loader did not appear within the specified time, continuing...");
  }
}
