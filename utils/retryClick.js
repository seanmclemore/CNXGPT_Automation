/**
 * Clicks an element and waits for another element to become visible, with retry logic.
 * @param {clickableElement} clickableElement - The element to click.
 * @param {targetElement} targetElement - The element to wait for visibility.
 * @param {number} maxRetries - Maximum number of retries (default: 3).
 * @param {number} timeout - Timeout for waiting for visibility in ms (default: 10000).
 * @author Sean Mclemore
 */
export async function retryClickAndWait(clickableElement, targetElement, maxRetries = 3, timeout = 10000) {
  let isTargetVisible = false;

  for (let attempts = 0; attempts < maxRetries; attempts++) {
    try {
      console.log(`Attempt ${attempts + 1}: Clicking on` + clickableElement + `and waiting for the target element.:`);
      await clickableElement.click();
      await targetElement.waitFor({ state: "visible", timeout });

      console.log("Target element: " + targetElement + " is visible.");
      isTargetVisible = true;
      break;
    } catch (error) {
      console.warn(`Attempt ${attempts + 1} failed: ` + clickableElement + ` not visible. Retrying...`);
      if (attempts === maxRetries - 1) {
        console.error("Failed to load " + targetElement + " after multiple attempts.");
        throw error;
      }
    }
  }
  return isTargetVisible;
}
