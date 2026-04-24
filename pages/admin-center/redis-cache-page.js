import { waitForLoader } from "../../utils/admin-center-helper";

/**
 * @module RedisCache
 *
 * Page object for the Admin Center "Redis Cache Management" page.
 * Supports search-by-key and delete-by-row flows used by the automated
 * test cases in tests/admin-app/Database Cache/.
 */
export class RedisCachePage {
  constructor(page, adminURL = null) {
    this.setPage(page, adminURL);
  }

  setPage(page, adminURL = null) {
    this.page = page;
    this.adminURL = adminURL;
    // Page heading is rendered as <div class="pageTitle">Redis Cache Management (...)</div>
    // in RedisCacheManagement.razor, not an <h3>.
    this.pageTitle = page.locator("div.pageTitle", { hasText: "Redis Cache Management" });
    this.searchBox = page.locator('input[placeholder*="Search cache keys"]');
    this.resultRows = page.locator("table tbody tr");
    this.noRecordsMessage = page.getByText("No cache keys found.", { exact: false });
  }

  /**
   * Navigates directly to /RedisCacheManagement. Used when the left-panel
   * NavLink is not rendered (see IXHS-9018) or when tests want to exercise
   * the page in isolation.
   *
   * Waits for the OIDC login flow to finish redirecting back to admincenter
   * before firing goto — otherwise the in-flight signin-oidc callback
   * cancels our navigation with ERR_ABORTED. Uses the injected adminURL as
   * the canonical origin when available, with a fallback to whatever
   * admincenter host the page lands on.
   */
  async navigateByUrl() {
    // Wait for the post-login redirect chain to land back on an admincenter
    // origin before we attempt to navigate — otherwise our goto races with
    // the in-flight /signin-oidc callback.
    await this.page.waitForURL(/admincenter/i, { timeout: 30000 }).catch(() => {});
    await this.page.waitForLoadState("domcontentloaded").catch(() => {});

    const origin = this.adminURL ? new URL(this.adminURL).origin : new URL(this.page.url()).origin;
    await this.page.goto(`${origin}/RedisCacheManagement`);
    await waitForLoader(this.page);
  }

  /**
   * Resolves to true when the Redis Cache Management page title is visible,
   * false otherwise. Used by tests to guard against role- or
   * environment-driven navigation failures.
   *
   * @param {{ timeout?: number }} [opts]
   * @returns {Promise<boolean>}
   */
  async isPageReached({ timeout = 10000 } = {}) {
    return await this.pageTitle
      .waitFor({ state: "visible", timeout })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Types a search pattern into the search input. The page filters as the
   * user types (oninput), so no submit is required; we wait for the loader
   * to clear and then allow the DOM to settle.
   *
   * @param {string} keyPattern
   */
  async searchForKey(keyPattern) {
    await this.searchBox.waitFor({ state: "visible" });
    await this.searchBox.fill(keyPattern);
    await waitForLoader(this.page);
  }

  /**
   * Returns the count of rendered result rows after a search. Waits
   * briefly for the first row to appear, but does not fail if none do —
   * an empty result set is a valid outcome.
   *
   * @returns {Promise<number>}
   */
  async getResultRowCount() {
    await this.resultRows
      .first()
      .waitFor({ state: "visible", timeout: 5000 })
      .catch(() => {});
    return await this.resultRows.count();
  }

  /**
   * Deletes the first row in the current result list and captures the
   * first-cell text as the deleted key's identifier. Confirms via the
   * ModalConfirmation dialog — Redis delete uses a string-confirmation
   * modal that renders a "Continue" button (data-testid
   * "modal-confirmation-continue-button"); if the modal ever switches to
   * the Cancel/Confirm variant, we fall back to the Confirm button.
   *
   * @returns {Promise<string|null>} the deleted key, or null if no row existed
   */
  async deleteFirstResult() {
    const firstRow = this.resultRows.first();
    const rowVisible = await firstRow
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    if (!rowVisible) {
      return null;
    }

    const keyText = ((await firstRow.locator("td").first().textContent()) ?? "").trim();

    await firstRow
      .getByRole("button", { name: /^delete$/i })
      .first()
      .click();

    const continueBtn = this.page.getByTestId("modal-confirmation-continue-button");
    const confirmBtn = this.page.locator('[data-test-id="modal-confirmation-confirm-button"]');

    const continueVisible = await continueBtn
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    if (continueVisible) {
      await continueBtn.click();
    } else {
      await confirmBtn.waitFor({ state: "visible", timeout: 5000 });
      await confirmBtn.click();
    }

    // DeleteCacheKeyAsync re-runs FullRedisCacheKeyLoad which can take a few
    // seconds; wait for the modal to close AND the page loader to clear.
    await continueBtn.waitFor({ state: "hidden", timeout: 10000 }).catch(() => {});
    await waitForLoader(this.page);
    return keyText;
  }
}
