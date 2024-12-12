export class Actions {
  constructor(page) {
    this.page = page;
  }

  /**
   * Scrolls down the page by one viewport height.
   */
  async scrolldown() {
    await this.page.evaluate(() => {
      window.scrollBy(0, window.innerHeight);
    });
  }

  /**
   * This method will download the file under test-results folder
   * @param {object} download object
   * @param {string} fileName provide filename
   */
  async downloadFile(download, fileName) {
    await download.saveAs("test-results/" + fileName);
  }
}
/**
 * Verifies if a web element is present and visible on the page.
 * Waits for the element to become visible within the specified timeout.
 *
 * @async
 * @param {Locator} element - The Playwright Locator for the web element to verify.
 * @param {number} timeout - Maximum wait time in milliseconds (default: 10000).
 * @returns {Promise<boolean>} `true` if the element is visible, otherwise `false`.
 *
 * @throws {Error} If an error occurs while waiting for the element.
 */
export async function verifyElementPresence(element, timeout = 10000) {
  try {
    await element.waitFor({ state: "visible", timeout }); // Wait for visibility
    return true;
  } catch (error) {
    console.warn(`Element not visible within ${timeout}ms:`, error.message);
    return false;
  }
}
