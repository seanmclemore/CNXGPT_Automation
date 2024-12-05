/**
 * Waits for a loader to appear and then disappear.
 * @param {Object} page - The page object from the testing framework.
 * @param {number} timeout - The maximum time to wait for the loader (in milliseconds).
 * @author Ricci
 */
async function waitForLoader(page, timeout = 3000) {
  try {
    console.log("Wait for loader...");
    const loader = page.locator(".loader-container");
    await loader.waitFor({ timeout });
    await loader.waitFor({ state: "hidden" });
  } catch {
    console.log("Loader did not appear within the specified time, continuing...");
  }
}

export { waitForLoader };
